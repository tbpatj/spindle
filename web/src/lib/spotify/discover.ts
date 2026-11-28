/**
 * "Explore" content built only from endpoints still open to development-mode
 * apps after the February 2026 changes: followed artists and their releases.
 * Artist albums may be restricted for newer apps, so failures degrade to an
 * empty list and the home page falls back to showing the artists themselves.
 */
import { api } from './client';
import * as n from './normalize';
import type { Artist, Image } from './types';

export interface Release {
	id: string;
	uri: string;
	name: string;
	artistName: string;
	images: Image[];
	releaseDate: string;
}

export async function getLatestReleases(artists: Artist[], perArtist = 2): Promise<Release[]> {
	const lists = await Promise.all(
		artists.slice(0, 8).map((a) => artistReleases(a.id, perArtist).catch(() => []))
	);
	return lists.flat().sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
}

async function artistReleases(artistId: string, limit: number): Promise<Release[]> {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const raw = await api<any>(`/artists/${artistId}/albums`, {
		query: { include_groups: 'album,single', limit }
	});
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	return (raw?.items ?? []).map((al: any) => ({
		id: al.id,
		uri: al.uri,
		name: al.name,
		artistName: al.artists?.[0]?.name ?? '',
		images: n.images(al.images),
		releaseDate: al.release_date ?? ''
	}));
}
