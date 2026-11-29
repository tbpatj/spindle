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
}

/**
 * Typed fetch against the Spotify Web API. Handles auth, one token refresh on
 * 401, Retry-After on 429, and empty (204) responses, which resolve to null.
 */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
	const url = path.startsWith('http') ? path : BASE + path + toQuery(opts.query);
	return send<T>(url, opts, false);
}

async function send<T>(url: string, opts: RequestOptions, retried: boolean): Promise<T> {
	const token = await getToken(retried);
	const res = await fetch(url, {
		method: opts.method ?? 'GET',
		headers: {
			Authorization: `Bearer ${token}`,
			...(opts.body !== undefined && { 'Content-Type': 'application/json' })
		},
		body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
	});

	if (res.status === 401 && !retried) return send<T>(url, opts, true);
	if (res.status === 401) throw new AuthError('Spotify rejected the session');
	if (res.status === 429 && !retried) {
		const wait = Number(res.headers.get('Retry-After') ?? 1);
		await new Promise((r) => setTimeout(r, Math.min(wait, 10) * 1000));
		return send<T>(url, opts, true);
	}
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
