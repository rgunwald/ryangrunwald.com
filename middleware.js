// Friends-only page: friendsof.ryangrunwald.com
//
// Everything on the friendsof. host (and anything under /friends/ on any host)
// sits behind a trivia question. The question is written in friends/gate.html.
// Accepted answers live in the FRIENDS_ANSWERS environment variable on Vercel,
// separated by "|", e.g. "oshkosh|oshkosh wi". Answers are compared ignoring
// case, punctuation, extra spaces and a leading "the".
// Changing FRIENDS_ANSWERS signs everyone out, since the cookie is derived from it.

export const config = {
  // Skip the public site's assets so the main pages are not slowed down.
  matcher: ['/((?!static/|img/|writing/|_vercel/|\\.well-known/|points|assets/).*)'],
};

const COOKIE = 'friends_ok';
const FRIENDS_HOST = 'friendsof.ryangrunwald.com';
const MAX_AGE = 60 * 60 * 24 * 180; // stay signed in for 180 days

function rewrite(url) {
  return new Response(null, { headers: { 'x-middleware-rewrite': String(url) } });
}

function redirect(url, cookie) {
  const headers = new Headers({ Location: String(url), 'Cache-Control': 'no-store' });
  if (cookie) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '');

async function token(answers) {
  const data = new TextEncoder().encode('friends-v1:' + answers);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readCookie(request, name) {
  const all = request.headers.get('cookie') || '';
  for (const part of all.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return '';
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const host = (request.headers.get('host') || url.host).toLowerCase();
  const onFriendsHost = host.startsWith('friendsof.');
  let path = url.pathname;

  if (!onFriendsHost) {
    if (!path.startsWith('/friends')) return; // the public site: carry on as usual
    if (host.endsWith('ryangrunwald.com')) {
      // Keep one address for friends.
      return redirect(`https://${FRIENDS_HOST}${path.replace(/^\/friends/, '') || '/'}`);
    }
    // Preview deployments (*.vercel.app) serve the page under /friends/ for testing.
    if (path === '/friends') return redirect(new URL('/friends/' + url.search, url));
    path = path.replace(/^\/friends/, '') || '/';
  }
  const base = onFriendsHost ? '' : '/friends';
  const home = new URL(base + '/', url);

  const answers = (process.env.FRIENDS_ANSWERS || '').split('|').map(norm).filter(Boolean);
  const good = answers.length ? await token(answers.join('|')) : null;
  const signedIn = good && readCookie(request, COOKIE) === good;
  const cookieBase = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax`;

  if (path.endsWith('/unlock') && request.method === 'POST') {
    let guess = '';
    let next = home;
    try {
      const form = await request.formData();
      guess = norm(form.get('answer'));
      const n = String(form.get('next') || '');
      if (/^\/[a-z0-9\/._-]*$/i.test(n) && !n.startsWith('//')) next = new URL(n, url);
    } catch {}
    if (good && answers.includes(guess)) {
      return redirect(next, `${COOKIE}=${good}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`);
    }
    const back = new URL(next);
    back.searchParams.set('try', 'again');
    return redirect(back);
  }

  // The Wall and Poke API (api/friends.js): friends only, served as is.
  if (url.pathname.startsWith('/api/')) {
    if (!signedIn) return new Response('{"error":"not signed in"}', { status: 401, headers: { 'Content-Type': 'application/json' } });
    return;
  }

  if (path === '/signout') {
    return redirect(home, cookieBase + '; Max-Age=0');
  }

  if (!signedIn) {
    return rewrite(new URL('/friends/gate.html' + url.search, url));
  }
  if (path === '/gate.html') return redirect(home);
  return rewrite(new URL('/friends' + (path.endsWith('/') ? path + 'index.html' : path), url));
}
