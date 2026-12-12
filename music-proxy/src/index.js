/* framp3-music: song search for Framp3, using the Spotify Web API.
   The Spotify app's Client ID and Secret are Worker secrets (SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET),
   never in the web page. Only the search words come in; nothing about photos. */

const ALLOWED = ['https://chiehmp3.github.io', 'http://localhost:5181', 'http://127.0.0.1:5181'];
const LIMIT = 6;

const cors = origin => (ALLOWED.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : { Vary: 'Origin' });
const json = (data, status, origin, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin), ...extra } });

/* app token (client credentials), reused until shortly before it expires */
let token = null, tokenUntil = 0;
async function getToken(env) {
  if (token && Date.now() < tokenUntil) return token;
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + btoa(env.SPOTIFY_CLIENT_ID + ':' + env.SPOTIFY_CLIENT_SECRET),
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  if (!r.ok) throw new Error('token ' + r.status);
  const j = await r.json();
  token = j.access_token; tokenUntil = Date.now() + (j.expires_in - 60) * 1000;
  return token;
}

async function search(q, env) {
  const url = 'https://api.spotify.com/v1/search?type=track&market=TW&limit=' + LIMIT + '&q=' + encodeURIComponent(q);
  let r = await fetch(url, { headers: { Authorization: 'Bearer ' + await getToken(env), 'Accept-Language': 'zh-TW' } });
  if (r.status === 401) { token = null; r = await fetch(url, { headers: { Authorization: 'Bearer ' + await getToken(env), 'Accept-Language': 'zh-TW' } }); }
  /* 403 "Active premium subscription required for the owner of the app" = the app owner has no Premium */
  if (!r.ok) throw new Error('search ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const items = ((await r.json()).tracks || {}).items || [];
  return items.map(t => {
    const imgs = (t.album && t.album.images) || [];
    return {
      name: t.name || '',
      artist: (t.artists || []).map(a => a.name).join(', '),
      ms: t.duration_ms || 0,
      art: (imgs[imgs.length - 1] || imgs[0] || {}).url || '',
      link: (t.external_urls || {}).spotify || ''
    };
  });
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors(origin), 'Access-Control-Allow-Methods': 'GET' } });
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.pathname !== '/search') return json({ error: 'not found' }, 404, origin);
    if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET) return json({ error: 'not configured' }, 503, origin);

    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (!q) return json({ results: [] }, 200, origin);

    /* the same search within a day comes from Cloudflare's cache */
    const cache = caches.default;
    const key = new Request('https://framp3-music.cache/spotify?q=' + encodeURIComponent(q.toLowerCase()));
    const hit = await cache.match(key);
    if (hit) return json(await hit.json(), 200, origin, { 'Cache-Control': 'max-age=3600' });
    try {
      const data = { results: await search(q, env) };
      if (data.results.length) ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), { headers: { 'Cache-Control': 'max-age=86400' } })));
      return json(data, 200, origin, { 'Cache-Control': 'max-age=3600' });
    } catch (e) {
      return json({ error: 'upstream', detail: String(e.message || e) }, 502, origin);
    }
  }
};
