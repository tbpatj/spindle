/** Catalog search: songs and artists (no podcasts or albums for now). */
import { api } from './client';
import * as n from './normalize';
import { report, reportHandled } from '#lib/utils/report.ts';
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
	let raw: { artists?: { items?: unknown[] } } | null;
	try {
		raw = await api('/search', { query: { q, type: 'artist', limit: SEARCH_PAGE, offset } });
	} catch (e) {
		reportHandled('search artists', e);
		throw e;
	}
	const result = n.page(raw?.artists, (a) => (a?.id ? n.artist(a) : null));
	if (!result.items.length && offset === 0) {
		// Diagnostics: an empty first page is unexpected for most queries.
		report({
			kind: 'diagnostic',
			where: 'search artists empty',
			keys: Object.keys(raw ?? {}),
			rawItems: raw?.artists?.items?.length ?? null,
			sample: JSON.stringify(raw?.artists?.items?.[0] ?? null).slice(0, 300)
		});
	}
	return result;
}
