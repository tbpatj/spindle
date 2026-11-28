import { getLatestReleases } from '#lib/spotify/discover.ts';
import { getFollowedArtists, getMyPlaylists, getRecentlyPlayed } from '#lib/spotify/library.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const playlists = await getMyPlaylists(0, 50);
	return {
		playlists: playlists.items,
		// Not awaited: these stream in after the page renders.
		recent: getRecentlyPlayed().catch(() => []),
		following: loadFollowing()
	};
};

async function loadFollowing() {
	const artists = await getFollowedArtists().catch(() => []);
	const releases = await getLatestReleases(artists).catch(() => []);
	return { artists, releases };
}
