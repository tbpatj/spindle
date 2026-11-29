import { rememberOwner } from '#lib/library/owner.ts';
import { getMyPlaylists } from '#lib/spotify/library.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const first = await getMyPlaylists(0, 50);
	rememberOwner(first.items);
	return { first };
};
