/**
 * Which playlists belong to the user (owned or collaborative). Uses the
 * profile's ID when known; while GET /me is rate limited the profile is blank,
 * so fall back to whoever owns most of the user's playlists, remembered from
 * the last time they were listed.
 */
import type { PlaylistSummary } from '#lib/spotify/types.ts';

export const OWNER_GUESS_KEY = 'spindle:owner-guess';

export function isMine(p: PlaylistSummary, meId: string): boolean {
	if (p.collaborative) return true;
	const id = meId || readGuess();
	return !!id && p.ownerId === id;
}

/**
 * Made by Spotify (mixes like Daily Mix or Workout Mix, editorial lists).
 * The Web API won't list their songs for this app (404), but they still
 * play, so taps on them start playback instead of opening the playlist.
 */
export function isSpotifyOwned(p: PlaylistSummary): boolean {
	return p.ownerId === 'spotify';
}

/** Without the profile, assume the user is whoever owns most of their library. */
export function likelyOwner(playlists: PlaylistSummary[]): string {
	const counts = new Map<string, number>();
	for (const p of playlists) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1);
	return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

/** Call with the user's playlist list whenever it is fetched. */
export function rememberOwner(playlists: PlaylistSummary[]) {
	const id = likelyOwner(playlists);
	if (!id) return;
	try {
		localStorage.setItem(OWNER_GUESS_KEY, id);
	} catch {
		// Best-effort.
	}
}

function readGuess(): string {
	try {
		return localStorage.getItem(OWNER_GUESS_KEY) ?? '';
	} catch {
		return '';
	}
}
