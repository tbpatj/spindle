/** Catalog search. Songs only for now (no podcasts, albums or artists). */
import { api } from './client';
import * as n from './normalize';
import type { Page, Track } from './types';

/** Development-mode apps are capped at 10 results per search request (Feb 2026). */
export const SEARCH_PAGE = 10;

export async function searchTracks(q: string, offset = 0): Promise<Page<Track>> {
	const raw = await api<{ tracks: unknown }>('/search', {
		query: { q, type: 'track', limit: SEARCH_PAGE, offset }
	});
	return n.page(raw?.tracks, n.track);
}
