/** Catalog search: songs and artists (no podcasts or albums for now). */
import { api } from './client';
import * as n from './normalize';
import type { Artist, Page, Track } from './types';

/** Development-mode apps are capped at 10 results per search request (Feb 2026). */
export const SEARCH_PAGE = 10;

export async function searchTracks(q: string, offset = 0): Promise<Page<Track>> {
	const raw = await api<{ tracks: unknown }>('/search', {
		query: { q, type: 'track', limit: SEARCH_PAGE, offset }
	});
	return n.page(raw?.tracks, n.track);
}

export async function searchArtists(q: string, offset = 0): Promise<Page<Artist>> {
	const raw = await api<{ artists: unknown }>('/search', {
		query: { q, type: 'artist', limit: SEARCH_PAGE, offset }
	});
	return n.page(raw?.artists, (a) => (a?.id ? n.artist(a) : null));
}
