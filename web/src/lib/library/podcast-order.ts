/**
 * Orders for the followed-podcasts grid. All read saved data only, so
 * switching between them never makes a request.
 */
import type { Show } from '#lib/spotify/types.ts';
import { latestEpisodes } from './latest-episodes.svelte';
import { podcastPlays } from './podcast-plays.svelte';

export type PodcastOrder = 'recent' | 'played' | 'name';

export const PODCAST_ORDERS: { id: PodcastOrder; label: string }[] = [
	{ id: 'recent', label: 'Recent' },
	{ id: 'played', label: 'Recently played' },
	{ id: 'name', label: 'A–Z' }
];

const byName = (a: Show, b: Show) => a.name.localeCompare(b.name);

/** Newest episode first; shows with no known date last. */
const byRecent = (a: Show, b: Show) =>
	latestEpisodes.releaseDate(b.id).localeCompare(latestEpisodes.releaseDate(a.id)) || byName(a, b);

/**
 * Last played in Spindle first. Then shows whose latest episode Spotify says
 * was started or finished (played elsewhere, time unknown), then by Recent.
 */
const byPlayed = (a: Show, b: Show) =>
	podcastPlays.lastPlayed(b.id) - podcastPlays.lastPlayed(a.id) ||
	Number(latestEpisodes.heard(b.id)) - Number(latestEpisodes.heard(a.id)) ||
	byRecent(a, b);

export function sortShows(shows: Show[], order: PodcastOrder): Show[] {
	const compare = order === 'name' ? byName : order === 'played' ? byPlayed : byRecent;
	return [...shows].sort(compare);
}

const KEY = 'spindle:podcast-order';

/** The order chosen last on this device; Recent by default. */
export function savedPodcastOrder(): PodcastOrder {
	try {
		const saved = localStorage.getItem(KEY);
		return PODCAST_ORDERS.some((o) => o.id === saved) ? (saved as PodcastOrder) : 'recent';
	} catch {
		return 'recent';
	}
}

export function savePodcastOrder(order: PodcastOrder) {
	try {
		localStorage.setItem(KEY, order);
	} catch {
		// Not remembered: Recent next time.
	}
}
