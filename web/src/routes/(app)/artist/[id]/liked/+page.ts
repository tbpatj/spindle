import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
import { getArtist } from '#lib/spotify/artists.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	// Saved liked songs only; this page never scans Spotify itself.
	const [artist] = await Promise.all([getArtist(params.id), likedSongs.fromDevice()]);
	return { artist };
};
