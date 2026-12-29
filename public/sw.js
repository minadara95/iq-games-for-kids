// Serves the saved copy of the games when there is no internet.
// assets/js/offline.js fills the cache; this file only reads from it.
const CACHE = 'iq-offline';
const SLOW_MS = 4000; // plane and hotel Wi-Fi can hang instead of failing
const REST_MS = 30000; // after a hang, use the saved copy for a while without waiting again
let restUntil = 0;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function saved(request, anyVersion) {
  const cache = await caches.open(CACHE);
  return cache.match(request, { ignoreSearch: anyVersion, ignoreVary: true });
}

// Pages and the game list: the newest one if the server answers in time
async function newest(request) {
  const copy = await saved(request, true);
  if (!copy) return fetch(request);
  if (Date.now() < restUntil) return copy;
  let timer;
  try {
    const answer = await Promise.race([
      fetch(request),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          restUntil = Date.now() + REST_MS;
          reject(new Error('slow'));
        }, SLOW_MS);
      }),
    ]);
    return answer.ok ? answer : copy;
  } catch (_) {
    return copy;
  } finally {
    clearTimeout(timer);
  }
}

// Everything else has its version in the address, so an exact match is always right
async function exact(request) {
  const plain = !new URL(request.url).search;
  const copy = await saved(request, plain);
  if (copy) return copy;
  const older = await saved(request, true);
  try {
    const answer = await fetch(request);
    return answer.ok || !older ? answer : older;
  } catch (error) {
    if (older) return older;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Saving must always read from the server, never from an older copy
  if (request.headers.has('X-Offline-Copy') || url.pathname === '/api/offline') return;
  const page = request.mode === 'navigate' || url.pathname === '/api/games';
  event.respondWith(page ? newest(request) : exact(request));
});
