import { clearSavedPlaylists } from '#lib/library/playlist-cache.ts';
import { OWNER_GUESS_KEY } from '#lib/library/owner.ts';
import { clearSavedCollections } from '#lib/library/saved-collection.svelte.ts';

/**
 * Access tokens come from the Go server (/api/auth/token), which keeps the
 * refresh token in an HttpOnly cookie. We cache the token in memory and
 * de-duplicate concurrent requests.
 */

export class AuthError extends Error {
	constructor(message = 'Not logged in') {
		super(message);
		this.name = 'AuthError';
	}
}

const EARLY_REFRESH_MS = 60_000;

let cached: { token: string; expiresAt: number } | null = null;
let inflight: Promise<string> | null = null;

export function getToken(force = false): Promise<string> {
	if (!force && cached && cached.expiresAt - Date.now() > EARLY_REFRESH_MS) {
		return Promise.resolve(cached.token);
	}
	inflight ??= fetchToken().finally(() => (inflight = null));
	return inflight;
}

async function fetchToken(): Promise<string> {
	const res = await fetch('/api/auth/token', { credentials: 'same-origin' });
	if (res.status === 401) {
		cached = null;
		throw new AuthError();
	}
	if (!res.ok) throw new Error(`token: ${res.status}`);
	const body: { access_token: string; expires_at: number } = await res.json();
	cached = { token: body.access_token, expiresAt: body.expires_at };
	return body.access_token;
}

export async function logout(): Promise<void> {
	cached = null;
	// Per-account data saved on the device: profile, saved collections, playlist tracks.
	try {
		localStorage.removeItem('spindle:me');
		localStorage.removeItem(OWNER_GUESS_KEY);
	} catch {
		// No storage.
	}
	await Promise.all([clearSavedCollections(), clearSavedPlaylists()]);
	await fetch('/api/auth/logout', { method: 'POST' });
}
