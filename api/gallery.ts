import type { VercelRequest, VercelResponse } from '@vercel/node';
import { list } from '@vercel/blob';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const result = await list({ prefix: 'artwork/', token: process.env.BLOB_READ_WRITE_TOKEN });
    const items = result.blobs.map((blob) => {
      const parts = blob.pathname.split('/');
      const collectionIndex = Number(parts[1]);
      const name = decodeURIComponent(parts.slice(2).join('/')).replace(/\.[^.]+$/, '');
      return {
        collectionIndex,
        name,
        imageUrl: blob.url,
        pathname: blob.pathname,
        date: new Date(blob.uploadedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      };
    }).filter((item) => Number.isInteger(item.collectionIndex) && item.collectionIndex >= 0 && item.collectionIndex <= 6);
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(200).json({ items });
  } catch (error) {
    console.error('Gallery listing failed:', error);
    return res.status(500).json({ error: 'Gallery is temporarily unavailable' });
  }
}
