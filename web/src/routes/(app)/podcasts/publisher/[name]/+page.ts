import { followedShows } from '#lib/library/followed-shows.svelte.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => ({
	name: params.name,
	shows: await followedShows.byPublisher(params.name)
});
