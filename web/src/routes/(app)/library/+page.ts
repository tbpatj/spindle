import { getMyPlaylists } from '#lib/spotify/library.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({ first: await getMyPlaylists(0, 50) });
