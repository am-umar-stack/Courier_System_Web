import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { db } from "./db";

const SCRYPT: ScryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const SESSION_MS = 8 * 60 * 60 * 1000;
const PRODUCTION = process.env.NODE_ENV !== "development";
// The __Host- prefix makes browsers refuse the cookie unless it is Secure and bound to this exact host.
const COOKIE = PRODUCTION ? "__Host-session" : "session";
const COOKIE_OPTIONS = { httpOnly: true, secure: PRODUCTION, sameSite: "strict", path: "/" } as const;

export const MIN_PASSWORD = 12;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 32, SCRYPT, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "base64"));
  return timingSafeEqual(await derive(password, salt), key);
}

// Checked when the email is unknown, so response time does not reveal which emails exist.
const decoyHash = hashPassword(randomBytes(16).toString("hex"));

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function readToken(req: Request): string | undefined {
  const pair = req.headers.cookie?.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  return pair?.slice(COOKIE.length + 1);
}

export async function signIn(email: string, password: string, res: Response): Promise<boolean> {
  const admin = await db.admin.findUnique({ where: { email } });
  const matches = await verifyPassword(password, admin?.passwordHash ?? (await decoyHash));
  if (!admin || !matches) return false;

  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const token = randomBytes(32).toString("base64url");
  await db.session.create({
    data: { tokenHash: hashToken(token), adminId: admin.id, expiresAt: new Date(Date.now() + SESSION_MS) },
  });
  res.cookie(COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_MS });
  return true;
}

export async function signOut(req: Request, res: Response): Promise<void> {
  const token = readToken(req);
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  res.clearCookie(COOKIE, COOKIE_OPTIONS);
}

export async function currentAdmin(req: Request): Promise<{ email: string } | null> {
  const token = readToken(req);
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { admin: { select: { email: true } } },
  });
  return session && session.expiresAt > new Date() ? session.admin : null;
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (await currentAdmin(req)) next();
  else res.status(401).json({ error: "Sign in to continue." });
}

/** Second CSRF layer behind the SameSite cookie: refuse writes that a browser says came from another site. */
export function sameOriginWrites(req: Request, res: Response, next: NextFunction): void {
  const site = req.headers["sec-fetch-site"];
  const safe = req.method === "GET" || req.method === "HEAD";
  if (safe || site === undefined || site === "same-origin") next();
  else res.status(403).json({ error: "This request came from another site." });
}

// No 0/O, 1/I/L or U, so codes can be read out over the phone. 30^10 codes cannot be guessed in practice.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export function newTrackingNo(): string {
  const block = () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `AMU-${block()}-${block()}`;
}
