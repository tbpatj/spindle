/**
 * Artist pages, built from what development-mode apps can still reach after
 * the February 2026 changes: GET /artists/{id} (no followers or popularity),
 * GET /artists/{id}/albums, and search. Top tracks were removed, so "Popular"
 * comes from a track search for the artist, which Spotify ranks by popularity.
 */
import { api } from './client';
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

/** Spotify's documented maximum page size for artist albums (2026). */
const ALBUMS_PAGE = 10;
/** Releases fetched at most, so prolific artists don't cost dozens of requests. */
const MAX_ALBUMS = 100;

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
	const fetchPage = (offset: number) =>
		api<any>(`/artists/${encodeURIComponent(id)}/albums`, {
			query: { include_groups: 'album,single', limit: ALBUMS_PAGE, offset }
		});
	// The first page says how many there are; fetch the rest in parallel.
	const first = await fetchPage(0);
	const total = Math.min(first?.total ?? 0, MAX_ALBUMS);
	const offsets: number[] = [];
	for (let o = ALBUMS_PAGE; o < total; o += ALBUMS_PAGE) offsets.push(o);
	const rest = await Promise.all(offsets.map(fetchPage));
	const seen = new Set<string>();
	return [first, ...rest]
		.flatMap((page) => (page?.items ?? []) as any[])
		.filter((a) => a?.id && !seen.has(a.id) && seen.add(a.id))
		.map(album)
		.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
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
