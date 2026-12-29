// Saves the home page and every game on this device, so they open without internet.
// sw.js serves the copy. Later visits fetch only what has changed.
(() => {
  const CACHE = 'iq-offline';
  const RECORD = '/__offline-record'; // which revision of each address is saved
  const AT_ONCE = 6;
  const available = 'serviceWorker' in navigator && 'caches' in window;
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  let running = null;

  async function readRecord() {
    if (!available || !(await caches.has(CACHE))) return null;
    const answer = await (await caches.open(CACHE)).match(RECORD);
    return answer ? answer.json() : null;
  }

  async function isSaved() {
    if (!(await readRecord())) return false;
    return Boolean((await navigator.serviceWorker.getRegistration('/'))?.active);
  }

  async function run(onProgress) {
    const res = await fetch('/api/offline');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { worker, files } = await res.json();
    const before = (await readRecord()) || {};
    const cache = await caches.open(CACHE);
    const kept = new Set((await cache.keys()).map((request) => request.url));
    const at = (url) => new URL(url, location.href).href;
    const todo = files.filter(({ url, rev }) => before[url] !== rev || !kept.has(at(url)));

    let done = files.length - todo.length;
    onProgress?.(done / files.length);
    const queue = [...todo];
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (queue.length) {
        const { url } = queue.shift();
        const answer = await fetch(url, { headers: { 'X-Offline-Copy': '1' } });
        if (!answer.ok) throw new Error(`HTTP ${answer.status} for ${url}`);
        await cache.put(url, answer);
        done += 1;
        onProgress?.(done / files.length);
      }
    }));

    // Without the worker nothing would open offline, so this must succeed before "saved"
    await navigator.serviceWorker.register(worker, { scope: '/' });
    await navigator.serviceWorker.ready;

    // Old copies go only once every new one is in place
    const record = Object.fromEntries(files.map(({ url, rev }) => [url, rev]));
    await cache.put(RECORD, new Response(JSON.stringify(record)));
    const wanted = new Set([RECORD, ...files.map(({ url }) => url)].map(at));
    await Promise.all((await cache.keys()).filter((request) => !wanted.has(request.url)).map((request) => cache.delete(request)));

    // Ask the browser not to clear the games when it needs space
    await navigator.storage?.persist?.().catch(() => false);
  }

  // One save at a time; a second caller waits for the same one
  function save(onProgress) {
    running = running || run(onProgress).finally(() => { running = null; });
    return running;
  }

  IQ.offline = { available, installed, save, isSaved };
})();
