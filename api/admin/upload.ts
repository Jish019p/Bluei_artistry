import type { VercelRequest, VercelResponse } from '@vercel/node';
import { put } from '@vercel/blob';
import { requireAdmin, sameOrigin } from '../../lib/adminAuth';

export const config = { api: { bodyParser: false } };
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Invalid request origin' });
  if (!requireAdmin(req, res)) return;
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!ALLOWED_TYPES.has(contentType)) return res.status(415).json({ error: 'Use a JPG, PNG, WebP, or GIF image' });
  const length = Number(req.headers['content-length'] || 0);
  if (length > MAX_FILE_SIZE) return res.status(413).json({ error: 'Maximum image size is 8 MB' });
  const collection = Number(req.query.collection);
  const rawName = typeof req.query.name === 'string' ? req.query.name : 'artwork';
  if (!Number.isInteger(collection) || collection < 0 || collection > 6) return res.status(400).json({ error: 'Invalid collection' });
  const name = rawName.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 60) || 'artwork';
  const extension = contentType === 'image/jpeg' ? 'jpg' : contentType.split('/')[1];
  try {
    const blob = await put(`artwork/${collection}/${name}.${extension}`, req, {
      access: 'public',
      token: process.env.BLOB_READ_WRITE_TOKEN,
      addRandomSuffix: true,
      contentType,
      maximumSizeInBytes: MAX_FILE_SIZE,
    });
    return res.status(201).json({ url: blob.url, pathname: blob.pathname });
  } catch (error) {
    console.error('Artwork upload failed:', error);
    return res.status(500).json({ error: 'Artwork upload failed' });
  }
}
