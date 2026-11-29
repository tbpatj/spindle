import { getLatestReleases } from '#lib/spotify/discover.ts';
import { getFollowedArtists, getMyPlaylists, getRecentlyPlayed } from '#lib/spotify/library.ts';
import { RateLimitError } from '#lib/spotify/rate-limit.svelte.ts';
import { rememberOwner } from '#lib/library/owner.ts';
import type { PlaylistSummary } from '#lib/spotify/types.ts';
import type { PageLoad } from './$types';

/** Home costs ~11 requests (8 for new releases); reuse it for a while. */
const FRESH_MS = 5 * 60_000;
let cached: { at: number; data: Awaited<ReturnType<typeof fetchHome>> } | null = null;

export const load: PageLoad = async () => {
	if (cached && Date.now() - cached.at < FRESH_MS) return cached.data;
	const data = await fetchHome();
	cached = { at: Date.now(), data };
	return data;
};

async function fetchHome() {
	let playlists: PlaylistSummary[] = [];
	try {
		playlists = (await getMyPlaylists(0, 50)).items;
		rememberOwner(playlists);
	} catch (e) {
		// Rate limited: render what we can (the banner explains why it's empty).
		if (!(e instanceof RateLimitError)) throw e;
	}
	return {
		playlists,
		// Not awaited: these stream in after the page renders.
		recent: getRecentlyPlayed().catch(() => []),
		following: loadFollowing()
	};
}

async function loadFollowing() {
	const artists = await getFollowedArtists().catch(() => []);
	const releases = await getLatestReleases(artists).catch(() => []);
	return { artists, releases };
}
