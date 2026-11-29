import { likedSongs } from '#lib/library/liked-songs.svelte.ts';
import { getLikedTracks } from '#lib/spotify/library.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	// Saved on the device after the first full load; synced in the background.
	if (await likedSongs.fromDevice({ sync: true })) return { first: null };
	return { first: await getLikedTracks() };
};
