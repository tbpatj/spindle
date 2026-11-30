import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
import { getLikedTracks } from '#lib/spotify/library.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	// Saved on the device after the first full load; pull to refresh for changes.
	if (await likedSongs.fromDevice()) return { first: null };
	return { first: await getLikedTracks() };
};
