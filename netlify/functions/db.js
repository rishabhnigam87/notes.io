// Backend database: stores your whole JSON database (notes, uploads, pdfs, settings) in Netlify Blobs.
// Protected by the SYNC_PASSWORD environment variable.
import { getStore } from '@netlify/blobs';
export default async (req) => {
  const pass = process.env.SYNC_PASSWORD;
  if (!pass) return Response.json({ error: 'Set SYNC_PASSWORD on Netlify' }, { status: 503 });
  if (req.headers.get('x-pass') !== pass) return Response.json({ error: 'Wrong password' }, { status: 401 });
  const store = getStore('notesio');
  if (req.method === 'GET') return Response.json((await store.get('db.json', { type: 'json' })) || {});
  if (req.method === 'PUT') { await store.setJSON('db.json', await req.json()); return Response.json({ ok: true }); }
  return new Response('Method not allowed', { status: 405 });
};
export const config = { path: '/api/db' };
