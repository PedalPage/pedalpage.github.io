// Keeps a complete copy of the app, so it starts and works without internet.
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

const PREFIX = 'pedalpage-';
const CACHE = PREFIX + version;
/** Every address of the app gets the same page; the app finds its way from the address. */
const SHELL = '404.html';

const urlOf = (path: string) => new URL(path.replace(/^\//, ''), self.registration.scope).href;

const SITE = ['', 'guide'].map(urlOf);

// Every browser that can run the app reads .woff2.
const FILES = [...immutable, ...assets]
  .map(({ path }) => path)
  .filter((path) => !path.endsWith('.woff') && !path.endsWith('service-worker.js'));

const STORED = new Set(FILES.map(urlOf));

const VERSION_FILE = urlOf('_app/version.json');

/** The pages about the app come from the host while there is internet, so they are never old. */
async function pageFor(request: Request): Promise<Response | undefined> {
  const address = request.url.replace(/[?#].*/, '');
  // A file opened by its address, like sitemap.xml, is not a page of the app.
  if (STORED.has(address)) return fileFor(request);
  if (SITE.includes(address)) {
    const page = await fetch(request).catch(() => undefined);
    if (page?.ok) return page;
  }
  return (await caches.open(CACHE)).match(urlOf(SHELL));
}

/** This version first: files like icons keep their address. Older ones are for tabs still running them. */
async function fileFor(request: Request): Promise<Response | undefined> {
  return (await (await caches.open(CACHE)).match(request)) ?? caches.match(request);
}

async function install(): Promise<void> {
  const cache = await caches.open(CACHE);
  await cache.addAll([...STORED]);
  // Stored as a plain page, whatever status the host sends it with.
  const shell = await fetch(urlOf(SHELL), { cache: 'reload' });
  const body = await shell.text();
  if (!body.includes('id="app"')) throw new Error('the page of the app is missing');
  await cache.put(urlOf(SHELL), new Response(body, { headers: { 'content-type': 'text/html' } }));
}

/** The previous version stays: another tab may still run it, even in a ride. */
async function removeOld(): Promise<void> {
  const names = (await caches.keys()).filter((name) => name.startsWith(PREFIX));
  await Promise.all(names.slice(0, -2).map((name) => caches.delete(name)));
}

self.addEventListener('install', (event) => event.waitUntil(install()));

self.addEventListener('activate', (event) =>
  event.waitUntil(removeOld().then(() => self.clients.claim())),
);

// A new version waits until the rider asks for it, or until every tab is closed.
self.addEventListener('message', (event) => {
  if (event.data === 'activate') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  // The host may have a newer version already: told so, SvelteKit reloads an unknown address forever.
  if (request.url === VERSION_FILE) return event.respondWith(Response.json({ version }));
  const stored = request.mode === 'navigate' ? pageFor(request) : fileFor(request);
  event.respondWith(stored.then((response) => response ?? fetch(request)));
});
