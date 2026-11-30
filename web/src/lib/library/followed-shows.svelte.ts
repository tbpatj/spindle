/**
 * The podcasts the user follows: the only podcasts Spindle shows. Saved on
 * the device with the rest of the account (account.ts → followedPodcasts),
 * so moving between the podcast list, a podcast and a publisher costs no
 * requests; pulling to refresh on Podcasts fetches the list again.
 */
import type { Show } from '#lib/spotify/types.ts';
import { followedPodcasts } from './account';

class FollowedShows {
	get items(): Show[] {
		return followedPodcasts.items;
	}

	/** Followed shows, A–Z. */
	async load(): Promise<Show[]> {
		return sorted(await followedPodcasts.load());
	}

	/** A followed show by ID, if it's in the list. */
	async get(id: string): Promise<Show | undefined> {
		return (await this.load()).find((s) => s.id === id);
	}

	/** Followed shows from one publisher. */
	async byPublisher(publisher: string): Promise<Show[]> {
		const key = publisher.trim().toLowerCase();
		return (await this.load()).filter((s) => s.publisher.trim().toLowerCase() === key);
	}
}

function sorted(shows: Show[]): Show[] {
	return [...shows].sort((a, b) => a.name.localeCompare(b.name));
}

export const followedShows = new FollowedShows();
