import { createHmac, timingSafeEqual } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const COOKIE = 'bluie_admin_session';
const SESSION_SECONDS = 60 * 60 * 8;

function sign(value: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('ADMIN_SESSION_SECRET must contain at least 32 characters');
  return createHmac('sha256', secret).update(value).digest('base64url');
}

export function safeEqual(left: string, right: string) {
  const a = createHmac('sha256', 'bluie-compare').update(left).digest();
  const b = createHmac('sha256', 'bluie-compare').update(right).digest();
  return timingSafeEqual(a, b);
}

export function sessionCookie(value: string, maxAge: number) {
  return `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}`;
}

export function createSession() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: expires })).toString('base64url');
  return { token: `${payload}.${sign(payload)}`, maxAge: SESSION_SECONDS };
}

export function isAdmin(req: VercelRequest) {
  try {
    const cookie = req.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
    const token = cookie?.slice(COOKIE.length + 1);
    if (!token) return false;
    const [payload, signature] = token.split('.');
    if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.role === 'admin' && Number(data.exp) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function requireAdmin(req: VercelRequest, res: VercelResponse) {
  if (isAdmin(req)) return true;
  res.status(401).json({ error: 'Admin authentication required' });
  return false;
}

export function sameOrigin(req: VercelRequest) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  return typeof origin === 'string' && typeof host === 'string' && new URL(origin).host === host;
}
