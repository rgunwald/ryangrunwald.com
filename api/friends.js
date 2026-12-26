// The friends page's Wall and Poke button.
//
// Data lives in the private Vercel Blob store "friends-wall" (env var BLOB_READ_WRITE_TOKEN):
//   wall/<time>-<id>.json   one file per Wall post: { name, text, at }
//   pokes/<time>-<id>       one empty file per poke (the count is the number of files)
// To remove a Wall post, delete its file in the Vercel dashboard (Storage > friends-wall).
//
// Only signed-in friends can use it: the request must carry the same friends_ok cookie
// the gate in middleware.js sets.

import { put, list, get } from '@vercel/blob';

const COOKIE = 'friends_ok';
const MAX_NAME = 40;
const MAX_TEXT = 500;
const SHOW = 40; // newest posts returned

const norm = (s) =>
  String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^the /, '');

async function signedIn(request) {
  // Same rule as middleware.js: questions split by ";", alternatives by "|".
  const groups = (process.env.FRIENDS_ANSWERS || '').split(';')
    .map((g) => g.split('|').map(norm).filter(Boolean)).filter((g) => g.length);
  if (!groups.length) return false;
  const data = new TextEncoder().encode('friends-v1:' + groups.map((g) => g.join('|')).join(';'));
  const buf = await crypto.subtle.digest('SHA-256', data);
  const good = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const all = request.headers.get('cookie') || '';
  return all.split(';').some((p) => p.trim() === `${COOKIE}=${good}`);
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

async function listAll(prefix) {
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    out.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

async function readWall() {
  const blobs = (await listAll('wall/')).sort((a, b) => (a.pathname < b.pathname ? 1 : -1)).slice(0, SHOW);
  const posts = await Promise.all(blobs.map(async (b) => {
    try {
      const r = await get(b.pathname, { access: 'private', useCache: false });
      if (!r) return null;
      return JSON.parse(await new Response(r.stream).text());
    } catch { return null; }
  }));
  return posts.filter(Boolean);
}

const stamp = () => `${String(Date.now()).padStart(15, '0')}-${crypto.randomUUID().slice(0, 8)}`;
const clean = (s, n) => String(s || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n);

export async function GET(request) {
  if (!(await signedIn(request))) return json({ error: 'not signed in' }, 401);
  const [posts, pokes] = await Promise.all([readWall(), listAll('pokes/').then((b) => b.length)]);
  return json({ posts, pokes });
}

export async function POST(request) {
  if (!(await signedIn(request))) return json({ error: 'not signed in' }, 401);
  let body = {};
  try { body = await request.json(); } catch {}
  if (body.op === 'poke') {
    await put(`pokes/${stamp()}`, '1', { access: 'private', addRandomSuffix: false, contentType: 'text/plain' });
    return json({ pokes: (await listAll('pokes/')).length });
  }
  if (body.op === 'post') {
    const name = clean(body.name, MAX_NAME);
    const text = clean(body.text, MAX_TEXT);
    if (!name || !text) return json({ error: 'Add your name and a message.' }, 400);
    const post = { name, text, at: new Date().toISOString() };
    await put(`wall/${stamp()}.json`, JSON.stringify(post), { access: 'private', addRandomSuffix: false, contentType: 'application/json' });
    return json({ post });
  }
  return json({ error: 'unknown op' }, 400);
}
