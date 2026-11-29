import { getArtist, getArtistAlbums } from '#lib/spotify/artists.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const [artist, albums] = await Promise.all([getArtist(params.id), getArtistAlbums(params.id)]);
	return { artist, albums };
};
