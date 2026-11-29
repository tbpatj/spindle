/**
 * Spindle service worker.
 *
 *  - App shell (200.html) + hashed build assets + static files are precached
 *    per version, so the app opens instantly and works offline.
 *  - Navigations fetch the page from the network first and fall back to the
 *    cached shell only when offline (or the network stalls). A cached shell
 *    from an older build points at files the server no longer has; serving it
 *    after a deploy made every load 404 and reload in a loop.
 *  - /api/* and Spotify requests always go to the network.
 */
import { self } from '$app/service-worker';
import { assets, immutable } from '$app/manifest';
import { version } from '$app/env';

const CACHE = `spindle-${version}`;
const SHELL = '/200.html';
/** How long a navigation waits for the network before using the cached shell. */
const NAV_TIMEOUT_MS = 4000;
const PRECACHE = [SHELL, ...immutable.map((f) => `/${f.path}`), ...assets.map((f) => `/${f.path}`)];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

	if (request.mode === 'navigate') {
		event.respondWith(networkFirst(request));
		return;
	}
	event.respondWith(cacheFirst(request));
});

/** The current page from the server; the cached shell only when offline. */
async function networkFirst(request: Request): Promise<Response> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), NAV_TIMEOUT_MS);
	try {
		const response = await fetch(request, { signal: controller.signal });
		if (response.ok) return response;
		return (await caches.match(SHELL, { cacheName: CACHE })) ?? response;
	} catch {
		const cached = await caches.match(SHELL, { cacheName: CACHE });
		return cached ?? Response.error();
	} finally {
		clearTimeout(timer);
	}
}

async function cacheFirst(request: Request): Promise<Response> {
	const cached = await caches.match(request);
	if (cached) return cached;
	const response = await fetch(request);
	// Never cache HTML under an asset URL: if a deploy removed the file, a
	// cached page in its place would break every load until the next deploy.
	const isHtml = response.headers.get('content-type')?.includes('text/html');
	if (response.ok && response.type === 'basic' && !isHtml) {
		const cache = await caches.open(CACHE);
		void cache.put(request, response.clone());
	}
	return response;
}
