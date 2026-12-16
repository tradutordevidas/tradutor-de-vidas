import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "tdv_admin";
const MAX_AGE = 60 * 60 * 24 * 3; // 3 dias (sessão mais curta = menos risco se o cookie vazar)

// Versão da sessão: trocar SESSION_VERSION (ou o ADMIN_SECRET) na Vercel
// invalida todos os cookies já emitidos — é o "deslogar de todos os lugares".
function sessionVersion() {
  return process.env.SESSION_VERSION || "1";
}

// Segredo curto é adivinhável: abaixo de 32 caracteres, login não funciona.
export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD) && secret().length >= 32;
}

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
  if (!adminConfigured()) return false;
  if (typeof password !== "string" || password.length > 256) return false;
  return safeEqual(password, process.env.ADMIN_PASSWORD);
}

export function sessionCookieValue() {
  const expiry = String(Date.now() + MAX_AGE * 1000);
  const version = sessionVersion();
  return `${expiry}.${version}.${sign(`${expiry}.${version}`)}`;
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
  if (secret().length < 32) return false;
  const store = await cookies();
  const value = store.get(COOKIE)?.value || "";
  const [expiry, version, signature] = value.split(".");
  if (!expiry || !version || !signature) return false;
  if (version !== sessionVersion()) return false; // sessão revogada
  if (!/^\d+$/.test(expiry) || Number(expiry) < Date.now()) return false;
  return safeEqual(signature, sign(`${expiry}.${version}`));
}

export function hashVisitor(ip) {
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${ip}|${day}|${secret()}`)
    .digest("hex")
    .slice(0, 32);
}
