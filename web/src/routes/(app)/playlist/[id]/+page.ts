import { playlists, updateSavedPlaylist } from '#lib/library/account.ts';
import { isMine } from '#lib/library/owner.ts';
import { savedTracks } from '#lib/library/playlist-cache.ts';
import { getPlaylist, getPlaylistTracks } from '#lib/spotify/playlists.ts';
import type { PageLoad } from './$types';

/**
 * The user's own (and collaborative) playlists come from the device: the
 * saved playlist list says which version (snapshot) we have, and its tracks
 * are saved per version, so reopening one costs no requests. Pull to refresh
 * checks Spotify for a newer version. Other playlists are always fetched.
 */
export const load: PageLoad = async ({ params, parent }) => {
	const { me } = await parent();
	const list = await playlists.load().catch(() => []);
	let playlist = list.find((p) => p.id === params.id);

	if (playlist && isMine(playlist, me.id)) {
		if (!playlist.snapshotId) {
			// Changed in the app since it was saved (e.g. a song added): get its version.
			playlist = await getPlaylist(params.id);
			updateSavedPlaylist(playlist);
		}
		const saved = await savedTracks(playlist);
		if (saved) {
			const { tracks, total } = saved;
			const first = { items: tracks, total, offset: 0, fetched: total, next: null };
			return { playlist, first, mine: true, fromDevice: true };
		}
		return { playlist, first: await getPlaylistTracks(params.id), mine: true, fromDevice: false };
	}

	playlist = await getPlaylist(params.id);
	const mine = isMine(playlist, me.id);
	return { playlist, first: await getPlaylistTracks(params.id), mine, fromDevice: false };
};
