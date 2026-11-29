import { getArtist, getArtistAlbums, getPopularTracks } from '#lib/spotify/artists.ts';
import { checkSaved } from '#lib/spotify/library.ts';
import { reportHandled } from '#lib/utils/report.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const artist = await getArtist(params.id);
	const [popular, albums, following] = await Promise.all([
		getPopularTracks(artist),
		getArtistAlbums(artist.id).then(
			(list) => ({ list, error: null }),
			(e) => ({ list: [], error: reportHandled('artist albums', e) })
		),
		checkSaved([artist.uri])
			.then((r) => !!r[0])
			.catch(() => false)
	]);
	return { artist, popular, albums: albums.list, albumsError: albums.error, following };
};
