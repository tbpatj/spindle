/**
 * Podcasts ("shows") the user follows. Spindle only ever lists followed
 * shows: there is no podcast search or browse.
 */
import { api } from './client';
import * as n from './normalize';
import type { Episode, Page, Show } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Spotify's maximum page size for saved shows and show episodes. */
const PAGE = 50;

export async function getFollowedShows(offset = 0, limit = PAGE): Promise<Page<Show>> {
	return n.page(await api('/me/shows', { query: { offset, limit } }), n.wrappedShow);
}

/** Every followed show, A–Z. */
export async function getAllFollowedShows(): Promise<Show[]> {
	const all: Show[] = [];
	for (let offset = 0; ;) {
		const page = await getFollowedShows(offset);
		all.push(...page.items);
		offset = page.offset + page.fetched;
		if (!page.next || page.fetched === 0) break;
	}
	return all.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getShow(id: string): Promise<Show> {
	const raw = await api<any>(`/shows/${encodeURIComponent(id)}`);
	const show = n.show(raw);
	if (!show) throw new Error('Podcast not found');
	return show;
}

/** A show's newest episode (one request), or null if it has none. */
export async function getLatestEpisode(show: Show): Promise<Episode | null> {
	const page = await getShowEpisodes(show, 0, 1);
	if (page.items[0] || !page.total) return page.items[0] ?? null;
	// Spotify sends null for an episode unavailable here; look a little further.
	return (await getShowEpisodes(show, 0, 5)).items[0] ?? null;
}

/** Episodes, newest first, in the app's Track shape (see normalize.episode). */
export async function getShowEpisodes(
	show: Show,
	offset = 0,
	limit = PAGE
): Promise<Page<Episode>> {
	const raw = await api(`/shows/${encodeURIComponent(show.id)}/episodes`, {
		query: { offset, limit }
	});
	return n.page(raw, (e) => n.episode(e, show));
}
