import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "tdv_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 dias

function secret() {
  return process.env.ADMIN_SECRET || "";
}

function sign(value) {
  return crypto.createHmac("sha256", secret()).update(value).digest("hex");
}

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkPassword(password) {
  if (!process.env.ADMIN_PASSWORD || !secret()) return false;
  return safeEqual(password || "", process.env.ADMIN_PASSWORD);
}

export function sessionCookieValue() {
  const expiry = String(Date.now() + MAX_AGE * 1000);
  return `${expiry}.${sign(expiry)}`;
}

export async function setSessionCookie() {
  const store = await cookies();
  store.set(COOKIE, sessionCookieValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function isAdmin() {
  if (!secret()) return false;
  const store = await cookies();
  const value = store.get(COOKIE)?.value || "";
  const [expiry, signature] = value.split(".");
  if (!expiry || !signature) return false;
  if (Number(expiry) < Date.now()) return false;
  return safeEqual(signature, sign(expiry));
}

export function hashVisitor(ip) {
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${ip}|${day}|${secret()}`)
    .digest("hex")
    .slice(0, 32);
}
