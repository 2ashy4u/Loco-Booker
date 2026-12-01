import "server-only";
import { cookies } from "next/headers";
import { backendName } from "./backend";

// Stateless session: signed cookie `<base64url payload>.<base64url HMAC-SHA256>`.

const COOKIE = "bl_account";
const SHORT_TTL = 60 * 60 * 24 * 2; // 2 days
const REMEMBER_TTL = 60 * 60 * 24 * 14; // "Remember me": 14 days (WooCommerce default)

type Session = { sub: string; exp: number };

function secret(): string | null {
  const s = process.env.ACCOUNT_SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // Demo data is public anyway; real backends must set a strong secret.
  return backendName() === "demo" ? "demo-mode-session-secret-not-for-real-data" : null;
}

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) => Buffer.from(buf as ArrayBuffer).toString("base64url");

async function sign(data: string, key: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSession(customerId: string, remember: boolean) {
  const key = secret();
  if (!key) throw new Error("ACCOUNT_SESSION_SECRET (32+ chars) is required for customer accounts.");
  const ttl = remember ? REMEMBER_TTL : SHORT_TTL;
  const payload = b64url(enc.encode(JSON.stringify({ sub: customerId, exp: Math.floor(Date.now() / 1000) + ttl } satisfies Session)));
  (await cookies()).set(COOKIE, `${payload}.${await sign(payload, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: remember ? ttl : undefined,
  });
}

export async function getSessionCustomerId(): Promise<string | null> {
  const key = secret();
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!key || !raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || !safeEqual(sig, await sign(payload, key))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    return s.exp > Date.now() / 1000 ? s.sub : null;
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
