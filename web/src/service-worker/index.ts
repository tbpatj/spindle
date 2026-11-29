/**
 * Spindle service worker.
 *
 *  - App shell (200.html) + hashed build assets + static files are precached
 *    per version, so the app opens instantly and works offline.
 *  - Navigations are served from the cached shell (client-side routing does
 *    the rest); /api/* and Spotify requests always go to the network.
 */
import { self } from '$app/service-worker';
import { assets, immutable } from '$app/manifest';
import { version } from '$app/env';

const CACHE = `spindle-${version}`;
const SHELL = '/200.html';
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
		event.respondWith(shellFirst(request));
		return;
	}
	event.respondWith(cacheFirst(request));
});

/** Serve the cached shell; fall back to the network if it is missing. */
async function shellFirst(request: Request): Promise<Response> {
	const cached = await caches.match(SHELL);
	if (cached) return cached;
	return fetch(request);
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
