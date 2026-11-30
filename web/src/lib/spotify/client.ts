import { rateLimit } from './rate-limit.svelte';
import { AuthError, getToken } from './token';

const BASE = 'https://api.spotify.com/v1';

export class ApiError extends Error {
	constructor(
		public status: number,
		message: string
	) {
		super(message);
		this.name = 'ApiError';
	}
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
	method?: 'GET' | 'PUT' | 'POST' | 'DELETE';
	query?: Query;
	body?: unknown;
	/**
	 * The endpoint has its own Spotify quota (GET /me does): a 429 throws an
	 * ApiError for the caller to handle instead of pausing every request.
	 */
	ownQuota?: boolean;
}

/**
 * Typed fetch against the Spotify Web API. Handles auth (one token refresh on
 * 401), the shared rate-limit cooldown (429), and empty (204) responses,
 * which resolve to null.
 */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
	const url = path.startsWith('http') ? path : BASE + path + toQuery(opts.query);
	return send<T>(url, opts, false, false);
}

/**
 * Playback requests (play, pause, skip, seek, queue, devices, state) are not
 * what trips Spotify's limits, and the app must stay playable while browsing
 * is paused. So they skip the shared pause, and a 429 on one only fails that
 * request instead of pausing everything. (Background polling of the player
 * state still pauses: see player.svelte.ts.)
 */
function isPlayback(url: string): boolean {
	const path = new URL(url).pathname;
	// recently-played is listening history (account data), not playback.
	return path.startsWith('/v1/me/player') && !path.endsWith('/recently-played');
}

/** Short Retry-After waits are retried once in place; longer ones fail fast. */
const MAX_INLINE_WAIT_MS = 5000;

async function send<T>(
	url: string,
	opts: RequestOptions,
	retried: boolean,
	freshToken: boolean
): Promise<T> {
	const playback = isPlayback(url);
	if (!playback) rateLimit.check();
	const token = await getToken(freshToken);
	const res = await fetch(url, {
		method: opts.method ?? 'GET',
		headers: {
			Authorization: `Bearer ${token}`,
			...(opts.body !== undefined && { 'Content-Type': 'application/json' })
		},
		body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
	});

	if (res.status === 401 && !retried) return send<T>(url, opts, true, true);
	if (res.status === 401) throw new AuthError('Spotify rejected the session');
	if (res.status === 429 && (opts.ownQuota || playback)) {
		void logRateLimit(url, res.clone());
		throw new ApiError(429, await errorMessage(res));
	}
	if (res.status === 429) {
		void logRateLimit(url, res.clone());
		const until = rateLimit.hit(res.headers.get('Retry-After'));
		const wait = until - Date.now();
		if (retried || wait > MAX_INLINE_WAIT_MS) rateLimit.check();
		await new Promise((r) => setTimeout(r, wait));
		return send<T>(url, opts, true, false);
	}
	if (!playback) rateLimit.ok();
	if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
	if (res.status === 204 || res.headers.get('content-length') === '0') return null as T;

	// Player commands (play, seek, …) can answer 200 with a plain-text body, such as
	// an opaque request id. Only JSON bodies carry data; anything else means "done".
	const text = await res.text();
	if (!text || !res.headers.get('content-type')?.includes('json')) return null as T;
	try {
		return JSON.parse(text) as T;
	} catch {
		return null as T;
	}
}

function toQuery(query?: Query): string {
	if (!query) return '';
	const params = new URLSearchParams();
	for (const [k, v] of Object.entries(query)) {
		if (v !== undefined && v !== null) params.set(k, String(v));
	}
	const s = params.toString();
	return s ? `?${s}` : '';
}

async function errorMessage(res: Response): Promise<string> {
	try {
		const body = await res.json();
		return body?.error?.message ?? body?.error ?? res.statusText;
	} catch {
		return res.statusText;
	}
}

/**
 * Record which request Spotify actually refused: the pause that follows
 * blocks requests inside the app, so they never show in the network tab.
 * Logged to the console and to the server (`fly logs`, "client error").
 */
async function logRateLimit(url: string, res: Response) {
	let reason: string | undefined;
	try {
		reason = (await res.json())?.error?.reason;
	} catch {
		// No JSON body.
	}
	const info = {
		kind: 'rate-limit',
		endpoint: new URL(url).pathname.replace(/^\/v1/, ''),
		reason: reason ?? null,
		retryAfter: res.headers.get('Retry-After'),
		page: location.pathname
	};
	console.warn('[spindle] Spotify 429', info);
	fetch('/api/client-error', {
		method: 'POST',
		body: JSON.stringify({ ...info, ua: navigator.userAgent }),
		keepalive: true
	}).catch(() => {});
}
