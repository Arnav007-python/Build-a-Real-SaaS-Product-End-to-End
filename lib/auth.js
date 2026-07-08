import crypto from "crypto";
import { cookies } from "next/headers";
import db from "@/lib/db";

const COOKIE_NAME = "invoiceflow_session";
const SESSION_DAYS = 14;

function secret() {
  return process.env.SESSION_SECRET || "dev-only-change-me";
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const attempted = hashPassword(password, salt).split(":")[1];
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(attempted));
}

function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}

function encodeToken(raw) {
  return `${raw}.${sign(raw)}`;
}

function decodeToken(signed) {
  if (!signed) return null;
  const [raw, sig] = signed.split(".");
  if (!raw || !sig || sig !== sign(raw)) return null;
  return raw;
}

export async function createSession(userId) {
  const raw = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(
    raw,
    userId,
    expires.toISOString()
  );

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, encodeToken(raw), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires,
    path: "/"
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = decodeToken(cookieStore.get(COOKIE_NAME)?.value);
  if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  cookieStore.delete(COOKIE_NAME);
}

export async function currentUser() {
  const cookieStore = await cookies();
  const token = decodeToken(cookieStore.get(COOKIE_NAME)?.value);
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT users.* FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token = ? AND sessions.expires_at > datetime('now')`
    )
    .get(token);

  return row || null;
}
