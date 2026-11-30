/** Library + profile endpoints. */
import { api } from './client';
import * as n from './normalize';
import type { Artist, Page, PlaylistSummary, Track, User } from './types';

const LIKED_PAGE = 50;
const CONTAINS_BATCH = 40;

export async function getMe(): Promise<User> {
	// /me has its own small quota; see (app)/+layout.ts for how a 429 is handled.
	return n.user(await api('/me', { ownQuota: true }));
}

export async function getLikedTracks(offset = 0, limit = LIKED_PAGE): Promise<Page<Track>> {
	return n.page(await api('/me/tracks', { query: { offset, limit } }), n.wrappedTrack);
}

export async function getMyPlaylists(offset = 0, limit = 50): Promise<Page<PlaylistSummary>> {
	return n.page(await api('/me/playlists', { query: { offset, limit } }), n.playlist);
}

export async function getFollowedArtists(limit = 20): Promise<Artist[]> {
	const raw = await api<{ artists: unknown }>('/me/following', {
		query: { type: 'artist', limit }
	});
	return n.page(raw?.artists, n.artist).items;
}

/** Every followed artist. This endpoint pages by cursor (`after`), not offset. */
export async function getAllFollowedArtists(): Promise<{ items: Artist[]; total: number }> {
	const items: Artist[] = [];
	let total = 0;
	let after: string | undefined;
	for (;;) {
		const raw = await api<{ artists?: { cursors?: { after?: string }; total?: number } }>(
			'/me/following',
			{ query: { type: 'artist', limit: 50, after } }
		);
		const page = n.page(raw?.artists, n.artist);
		items.push(...page.items);
		total = raw?.artists?.total ?? items.length;
		after = raw?.artists?.cursors?.after;
		if (!after || !page.fetched) break;
	}
	return { items, total };
}

export async function getRecentlyPlayed(limit = 30): Promise<Track[]> {
	const raw = await api('/me/player/recently-played', { query: { limit } });
	return dedupe(n.page(raw, n.wrappedTrack).items);
}

/** Which of `uris` are in the user's library. Uses the 2026 generic endpoint. */
export async function checkSaved(uris: string[]): Promise<boolean[]> {
	const out: boolean[] = [];
	for (let i = 0; i < uris.length; i += CONTAINS_BATCH) {
		const chunk = uris.slice(i, i + CONTAINS_BATCH);
		out.push(
			...(await api<boolean[]>('/me/library/contains', { query: { uris: chunk.join(',') } }))
		);
	}
	return out;
}

export function save(uris: string[]): Promise<void> {
	return api('/me/library', { method: 'PUT', query: { uris: uris.join(',') } });
}

export function unsave(uris: string[]): Promise<void> {
	return api('/me/library', { method: 'DELETE', query: { uris: uris.join(',') } });
}

function dedupe(tracks: Track[]): Track[] {
	const seen = new Set<string>();
	return tracks.filter((t) => !seen.has(t.id) && seen.add(t.id));
}
