import { error } from '@sveltejs/kit';
import { followedShows } from '#lib/library/followed-shows.svelte.ts';
import { getShowEpisodes } from '#lib/spotify/podcasts.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	// Only podcasts the user follows open here.
	const show = await followedShows.get(params.id);
	if (!show) error(404, "You don't follow this podcast.");
	return { show, firstEpisodes: await getShowEpisodes(show) };
};
