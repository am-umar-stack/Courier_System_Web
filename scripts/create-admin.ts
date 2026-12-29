import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";
import { db } from "../server/db";
import { hashPassword, MIN_PASSWORD } from "../server/security";

// Reads ADMIN_EMAIL and ADMIN_PASSWORD, or asks for them. Typed passwords are not shown.
async function ask(question: string, hidden = false): Promise<string> {
  process.stdout.write(question);
  const output = hidden ? new Writable({ write: (_chunk, _encoding, done) => done() }) : process.stdout;
  const prompt = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const answer = await prompt.question("");
  prompt.close();
  if (hidden) process.stdout.write("\n");
  return answer;
}

const email = z.email().safeParse((process.env.ADMIN_EMAIL ?? (await ask("Admin email: "))).trim().toLowerCase());
const password = process.env.ADMIN_PASSWORD ?? (await ask(`Password (at least ${MIN_PASSWORD} characters): `, true));

if (!email.success) {
  console.error("That is not a valid email address.");
  process.exitCode = 1;
} else if (password.length < MIN_PASSWORD) {
  console.error(`The password needs at least ${MIN_PASSWORD} characters.`);
  process.exitCode = 1;
} else {
  const passwordHash = await hashPassword(password);
  const admin = await db.admin.upsert({
    where: { email: email.data },
    create: { email: email.data, passwordHash },
    update: { passwordHash },
  });
  // A new password signs out every device that used the old one.
  await db.session.deleteMany({ where: { adminId: admin.id } });
  console.log(`Saved the admin account for ${email.data}.`);
}
await db.$disconnect();
