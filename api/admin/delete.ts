import type { VercelRequest, VercelResponse } from '@vercel/node';
import { del } from '@vercel/blob';
import { requireAdmin, sameOrigin } from '../../lib/adminAuth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Invalid request origin' });
  if (!requireAdmin(req, res)) return;
  const pathname = typeof req.body?.pathname === 'string' ? req.body.pathname : '';
  if (!/^artwork\/[0-6]\/[a-zA-Z0-9_-]+-[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(pathname)) {
    return res.status(400).json({ error: 'Invalid artwork path' });
  }
  try {
    await del(pathname, { token: process.env.BLOB_READ_WRITE_TOKEN });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Artwork deletion failed:', error);
    return res.status(500).json({ error: 'Artwork deletion failed' });
  }
}
