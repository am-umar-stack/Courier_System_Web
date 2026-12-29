import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";

const dir = mkdtempSync(path.join(tmpdir(), "amu-test-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db").replaceAll("\\", "/")}`;
execSync("npx prisma migrate deploy", { stdio: "pipe", env: process.env });

const { createApp } = await import("../server/app");
const { db } = await import("../server/db");
const { hashPassword } = await import("../server/security");

const EMAIL = "desk@example.test";
const PASSWORD = "only-used-by-this-test";
const booking = {
  senderName: "Ayesha Khan", senderPhone: "03001234567",
  receiverName: "Bilal Raza", receiverPhone: "03337654321",
  fromCity: "Karachi", toCity: "Lahore", weightKg: 2,
};

let server: ReturnType<ReturnType<typeof createApp>["listen"]>;
let base = "";

async function call(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
}

async function signIn() {
  const res = await call("POST", "/session", { email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie")!;
  return { cookie: cookie.split(";")[0], attributes: cookie };
}

before(async () => {
  await db.admin.create({ data: { email: EMAIL, passwordHash: await hashPassword(PASSWORD) } });
});

// A new app per test gives each one fresh rate limits.
beforeEach(async () => {
  server?.close();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

after(async () => {
  server.close();
  await db.$disconnect();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});

test("a booking can be tracked, and tracking hides personal details", async () => {
  const made = await call("POST", "/shipments", booking);
  assert.equal(made.status, 201);
  assert.equal(made.body.price, 749);
  assert.match(made.body.trackingNo, /^AMU-[2-9A-HJKMNP-TV-Z]{5}-[2-9A-HJKMNP-TV-Z]{5}$/);

  const tracked = await call("GET", `/track/${made.body.trackingNo.toLowerCase()}`);
  assert.equal(tracked.status, 200);
  assert.equal(tracked.body.receiver, "Bilal R.");
  assert.equal(tracked.body.events.length, 1);
  assert.doesNotMatch(JSON.stringify(tracked.body), /0300|0333|Khan|Raza|"id"/);
});

test("a client cannot set its own price or status", async () => {
  assert.equal((await call("POST", "/shipments", { ...booking, price: 1 })).status, 400);
  assert.equal((await call("POST", "/shipments", { ...booking, status: "DELIVERED" })).status, 400);
});

test("every admin route refuses visitors and forged cookies", async () => {
  const routes = [
    ["GET", "/admin/shipments"], ["PATCH", "/admin/shipments/x"], ["DELETE", "/admin/shipments/x"],
    ["GET", "/admin/reviews"], ["POST", "/admin/reviews/x/approve"], ["DELETE", "/admin/reviews/x"],
  ];
  for (const [method, url] of routes) {
    assert.equal((await call(method, url)).status, 401, `${method} ${url}`);
    assert.equal((await call(method, url, undefined, { cookie: "__Host-session=forged" })).status, 401, `${method} ${url}`);
  }
});

test("the session cookie is locked down, and signing out ends the session on the server", async () => {
  const { cookie, attributes } = await signIn();
  assert.match(attributes, /^__Host-session=.*HttpOnly/);
  assert.match(attributes, /Secure/);
  assert.match(attributes, /SameSite=Strict/);
  assert.equal((await call("GET", "/admin/shipments", undefined, { cookie })).status, 200);

  const stored = await db.session.findMany();
  assert.ok(stored.every((s) => !cookie.includes(s.tokenHash)));

  await call("DELETE", "/session", undefined, { cookie });
  assert.equal((await call("GET", "/admin/shipments", undefined, { cookie })).status, 401);
});

test("an expired session is refused", async () => {
  const { cookie } = await signIn();
  await db.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await call("GET", "/admin/shipments", undefined, { cookie })).status, 401);
});

test("wrong emails and wrong passwords look the same, and guessing is stopped", async () => {
  const wrongPassword = await call("POST", "/session", { email: EMAIL, password: "wrong" });
  const wrongEmail = await call("POST", "/session", { email: "nobody@example.test", password: "wrong" });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongEmail.body, wrongPassword.body);
  for (let i = 0; i < 3; i++) await call("POST", "/session", { email: EMAIL, password: "wrong" });
  assert.equal((await call("POST", "/session", { email: EMAIL, password: PASSWORD })).status, 429);
});

test("an admin moves a parcel forward but not back", async () => {
  const { cookie } = await signIn();
  const { trackingNo } = (await call("POST", "/shipments", booking)).body;
  const { id } = await db.shipment.findUniqueOrThrow({ where: { trackingNo } });
  const move = (status: string) => call("PATCH", `/admin/shipments/${id}`, { status, location: "Multan" }, { cookie });

  assert.equal((await move("IN_TRANSIT")).status, 200);
  assert.equal((await move("BOOKED")).status, 409);
  const { body } = await call("GET", `/track/${trackingNo}`);
  assert.equal(body.status, "IN_TRANSIT");
  assert.equal(body.events.at(-1).location, "Multan");
});

test("a review stays private until an admin approves it", async () => {
  const comment = "Reached Lahore in two days.";
  assert.equal((await call("POST", "/reviews", { name: "Sana", rating: 5, comment })).status, 201);
  assert.equal((await call("GET", "/reviews")).body.length, 0);

  const { cookie } = await signIn();
  const [review] = (await call("GET", "/admin/reviews", undefined, { cookie })).body;
  assert.equal((await call("POST", `/admin/reviews/${review.id}/approve`, undefined, { cookie })).status, 200);
  assert.equal((await call("GET", "/reviews")).body[0].comment, comment);
});

test("writes from another site, broken JSON and huge bodies are refused", async () => {
  assert.equal((await call("POST", "/shipments", booking, { "sec-fetch-site": "cross-site" })).status, 403);
  const broken = await fetch(`${base}/shipments`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(broken.status, 400);
  assert.doesNotMatch(await broken.text(), /SyntaxError|node_modules/);
  assert.equal((await call("POST", "/reviews", { name: "Sana", rating: 5, comment: "x".repeat(20_000) })).status, 413);
});
