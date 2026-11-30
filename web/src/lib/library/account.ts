/**
 * The account's own data, saved on the device (see SavedCollection).
 * Every page reads these same collections, so Home, Library, the playlist
 * picker and the podcast pages share one copy and one download.
 */
import { getLatestReleases, type Release } from '#lib/spotify/discover.ts';
import { getAllFollowedArtists, getMyPlaylists, getRecentlyPlayed } from '#lib/spotify/library.ts';
import { getAllFollowedShows } from '#lib/spotify/podcasts.ts';
import type { Artist, PlaylistSummary, Show, Track } from '#lib/spotify/types.ts';
import { rememberOwner } from './owner';
import { allPages, refreshFromTop, SavedCollection } from './saved-collection.svelte';

export const playlists = new SavedCollection<PlaylistSummary>({
	key: 'playlists',
	fetchAll: () => allPages((offset) => getMyPlaylists(offset, 50)),
	// A renamed or edited playlist gets a new snapshot, so it counts as changed.
	update: refreshFromTop({
		fetchPage: (offset) => getMyPlaylists(offset, 50),
		id: (p) => p.id,
		same: (a, b) => a.snapshotId === b.snapshotId && a.name === b.name && a.total === b.total
	}),
	onChange: rememberOwner
});

/** Put a freshly fetched playlist into the saved list (no request). */
export function updateSavedPlaylist(fresh: PlaylistSummary) {
	if (!playlists.items.some((p) => p.id === fresh.id)) return;
	playlists.set(
		playlists.items.map((p) => (p.id === fresh.id ? fresh : p)),
		playlists.total
	);
}

export const followedArtists = new SavedCollection<Artist>({
	key: 'artists',
	fetchAll: getAllFollowedArtists
});

/** Latest releases from followed artists (derived, but costs ~8 requests). */
export const newReleases = new SavedCollection<Release>({
	key: 'releases',
	fetchAll: async () => {
		const items = await getLatestReleases(await followedArtists.load());
		return { items, total: items.length };
	}
});

export const recentlyPlayed = new SavedCollection<Track>({
	key: 'recent',
	fetchAll: async () => {
		const items = await getRecentlyPlayed();
		return { items, total: items.length };
	}
});

export const followedPodcasts = new SavedCollection<Show>({
	key: 'shows',
	fetchAll: async () => {
		const items = await getAllFollowedShows();
		return { items, total: items.length };
	}
});
