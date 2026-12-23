import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createSession, safeEqual, sameOrigin, sessionCookie } from '../../lib/adminAuth.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Invalid request origin' });
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 16 || !process.env.ADMIN_SESSION_SECRET) {
    return res.status(503).json({ error: 'Admin login is not configured securely' });
  }
  const supplied = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!safeEqual(supplied, password)) return res.status(401).json({ error: 'Incorrect password' });
  try {
    const session = createSession();
    res.setHeader('Set-Cookie', sessionCookie(session.token, session.maxAge));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(503).json({ error: 'Admin login is not configured securely' });
  }
}
