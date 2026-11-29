import { isMine } from '#lib/library/owner.ts';
import { savedTracks } from '#lib/library/playlist-cache.ts';
import { getPlaylist, getPlaylistTracks } from '#lib/spotify/playlists.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const [playlist, { me }] = await Promise.all([getPlaylist(params.id), parent()]);
	const mine = isMine(playlist, me.id);
	// The user's own playlists are saved on the device until they change.
	const saved = mine ? await savedTracks(playlist) : null;
	if (saved) {
		const { tracks, total } = saved;
		const first = { items: tracks, total, offset: 0, fetched: total, next: null };
		return { playlist, first, mine, fromDevice: true };
	}
	return { playlist, first: await getPlaylistTracks(params.id), mine, fromDevice: false };
};
