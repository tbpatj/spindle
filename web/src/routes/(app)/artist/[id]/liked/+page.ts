import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
import { getArtist } from '#lib/spotify/artists.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	// Cached after the artist page's first scan, so this is usually instant.
	const [artist] = await Promise.all([getArtist(params.id), likedSongs.loadAll()]);
	return { artist };
};
