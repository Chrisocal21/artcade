// Serves Ourcade at ourcade.probablyfinestudios.com, and at the first address,
// artcade.probablyfinestudios.com, until all saves are moved off it.
// Vercel still hosts the app; this only passes requests through to it.
const ORIGIN = 'artcade-kappa.vercel.app';

export default {
  fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const url = new URL(request.url);
    url.protocol = 'https:';
    url.hostname = ORIGIN;
    url.port = '';
    return fetch(new Request(url, request), { redirect: 'manual' });
  }
};
