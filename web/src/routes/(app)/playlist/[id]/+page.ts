import { getPlaylist, getPlaylistTracks } from '#lib/spotify/playlists.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const [playlist, first] = await Promise.all([
		getPlaylist(params.id),
		getPlaylistTracks(params.id)
	]);
	return { playlist, first };
};
