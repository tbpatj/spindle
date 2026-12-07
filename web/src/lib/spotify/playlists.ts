/** Playlist endpoints (2026 paths: /playlists/{id}/items). */
import { api } from './client';
import * as n from './normalize';
import type { Page, PlaylistSummary, Track } from './types';

export const PLAYLIST_PAGE = 50;

export async function getPlaylist(id: string): Promise<PlaylistSummary> {
	return n.playlist(await api(`/playlists/${encodeURIComponent(id)}`));
}

export async function getPlaylistTracks(
	id: string,
	offset = 0,
	limit = PLAYLIST_PAGE
): Promise<Page<Track>> {
	const raw = await api(`/playlists/${encodeURIComponent(id)}/items`, {
		query: { offset, limit, additional_types: 'track' }
	});
	return n.page(raw, n.wrappedTrack);
}

export function addToPlaylist(id: string, uris: string[]): Promise<void> {
	return api(`/playlists/${encodeURIComponent(id)}/items`, { method: 'POST', body: { uris } });
}

/** A new, empty private playlist on the user's account (2026 path: POST /me/playlists). */
export async function createPlaylist(name: string): Promise<PlaylistSummary> {
	return n.playlist(await api('/me/playlists', { method: 'POST', body: { name, public: false } }));
}
