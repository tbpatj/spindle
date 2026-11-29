/**
 * Artist pages, built from what development-mode apps can still reach after
 * the February 2026 changes: GET /artists/{id} (no followers or popularity),
 * GET /artists/{id}/albums, and search. Top tracks were removed, so "Popular"
 * comes from a track search for the artist, which Spotify ranks by popularity.
 */
import { ApiError, api } from './client';
import * as n from './normalize';
import { SEARCH_PAGE } from './search';
import type { Artist, Image, Track } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ArtistDetail extends Artist {
	genres: string[];
}

export interface Album {
	id: string;
	uri: string;
	name: string;
	/** "album" | "single" | "compilation" */
	type: string;
	images: Image[];
	releaseDate: string;
	total: number;
}

/** Releases fetched at most, so prolific artists don't cost dozens of requests. */
const MAX_ALBUMS = 200;

export async function getArtist(id: string): Promise<ArtistDetail> {
	const raw = await api<any>(`/artists/${encodeURIComponent(id)}`);
	return { ...n.artist(raw), genres: Array.isArray(raw?.genres) ? raw.genres : [] };
}

/** The artist's most popular songs (up to `max`), one entry per song title. */
export async function getPopularTracks(artist: Artist, max = 10): Promise<Track[]> {
	const q = `artist:"${artist.name.replace(/"/g, '')}"`;
	const pages = await Promise.all(
		[0, SEARCH_PAGE].map((offset) =>
			api<any>('/search', { query: { q, type: 'track', limit: SEARCH_PAGE, offset } })
				.then((raw) => n.page(raw?.tracks, n.track).items)
				.catch(() => [] as Track[])
		)
	);
	const seen = new Set<string>();
	return pages
		.flat()
		.filter((t) => t.artists.some((a) => a.id === artist.id))
		.filter((t) => {
			const key = t.name.toLowerCase();
			return !seen.has(key) && !!seen.add(key);
		})
		.slice(0, max);
}

/** Albums and singles, newest first. */
export async function getArtistAlbums(id: string): Promise<Album[]> {
	const path = `/artists/${encodeURIComponent(id)}/albums`;
	let limit = 50;
	let offset = 0;
	const out: Album[] = [];
	while (out.length < MAX_ALBUMS) {
		let raw: any;
		try {
			raw = await api<any>(path, { query: { include_groups: 'album,single', limit, offset } });
		} catch (e) {
			// Some apps get a lower page-size cap; retry once with a smaller page.
			if (e instanceof ApiError && e.status === 400 && limit > 10) {
				limit = 10;
				continue;
			}
			throw e;
		}
		const items: any[] = raw?.items ?? [];
		out.push(...items.filter((a) => a?.id).map(album));
		offset += items.length;
		if (!raw?.next || !items.length) break;
	}
	return out.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
}

function album(raw: any): Album {
	return {
		id: raw.id,
		uri: raw.uri,
		name: raw.name ?? '',
		type: raw.album_type ?? raw.album_group ?? 'album',
		images: n.images(raw.images),
		releaseDate: raw.release_date ?? '',
		total: raw.total_tracks ?? 0
	};
}
