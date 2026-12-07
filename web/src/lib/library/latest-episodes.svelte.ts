/**
 * The newest episode of each followed podcast and how far the user got in
 * it, saved on the device. Podcast cards use it to mark shows with a new
 * episode (dot) or one in progress (ring around the mic).
 *
 * Kept cheap on purpose:
 * - Reading never fetches; the cards show what's saved.
 * - The first time (nothing saved yet) every show is checked once:
 *   one 1-episode request per show.
 * - After that, only a refresh checks, and only shows that need it: the
 *   refreshed list of followed shows (already fetched) carries each show's
 *   episode count, so a show is re-checked only when that count changed or
 *   its saved latest episode wasn't finished yet (the only state that can
 *   still change). Finished, unchanged shows cost nothing.
 * - Opening a podcast updates its entry from the episodes the page loads
 *   anyway (`record`), with no extra request.
 * - Entries saved before the release date was kept get it once, on the next
 *   visit (`ensure`); after that, sorting by "Recent" costs nothing.
 *
 * Progress needs the user-read-playback-position scope. Sessions from before
 * it was added get no resume data, so nothing is marked until a new sign-in.
 */
import { getLatestEpisode } from '#lib/spotify/podcasts.ts';
import { RateLimitError } from '#lib/spotify/rate-limit.svelte.ts';
import type { Episode, Resume, Show } from '#lib/spotify/types.ts';
import { idbGet, idbSet } from '#lib/utils/idb.ts';

/** "c:" so deleting saved data on logout clears it with the other collections. */
const KEY = 'c:latest-episodes';
const VERSION = 1;
/** Requests in flight at once during a check, to stay clear of rate limits. */
const CONCURRENCY = 4;

export interface LatestEpisode {
	/** The show's episode count when this was saved. */
	total: number;
	episodeId: string | null;
	/** The latest episode's release date ("2026-11-30"); sorts Podcasts by Recent. */
	releaseDate?: string;
	durationMs: number;
	/** Undefined when Spotify sent no resume point (missing scope). */
	resume?: Resume;
}

export type ShowProgress =
	{ state: 'new' } | { state: 'started'; fraction: number } | { state: 'finished' } | null;

interface Saved {
	v: number;
	shows: Record<string, LatestEpisode>;
}

class LatestEpisodes {
	byShow = $state.raw<Record<string, LatestEpisode>>({});
	checking = $state(false);
	#read: Promise<boolean> | null = null;

	/** Saved entries only (no requests). Resolves whether anything was saved. */
	loadSaved(): Promise<boolean> {
		this.#read ??= idbGet<Saved>(KEY).then((saved) => {
			// Saved entries first; anything recorded meanwhile is newer and wins.
			if (saved?.v !== VERSION || !saved.shows) return false;
			this.byShow = { ...saved.shows, ...this.byShow };
			return true;
		});
		return this.#read;
	}

	/**
	 * Opening Podcasts: check only shows with nothing saved yet (the first
	 * visit, or entries from before release dates were kept). Usually nothing.
	 */
	async ensure(shows: Show[]) {
		await this.loadSaved();
		const missing = shows.filter((s) => this.byShow[s.id]?.releaseDate === undefined);
		if (missing.length) await this.check(missing, true);
	}

	/** The saved latest release date of a show, or '' when unknown. */
	releaseDate(showId: string): string {
		return this.byShow[showId]?.releaseDate ?? '';
	}

	/** Whether the user has started or finished the show's latest episode. */
	heard(showId: string): boolean {
		const r = this.byShow[showId]?.resume;
		return !!r && (r.fullyPlayed || r.positionMs > 0);
	}

	/**
	 * Re-check the shows that may have changed (see the file comment), or
	 * every show with `all`. Stops early on a rate limit, keeping what it got.
	 */
	async check(shows: Show[], all = false) {
		await this.loadSaved();
		const due = all ? shows : shows.filter((s) => this.#due(s));
		if (!due.length) return;
		this.checking = true;
		const found: Record<string, LatestEpisode> = {};
		try {
			await pool(due, CONCURRENCY, async (show) => {
				try {
					found[show.id] = entry(show, await getLatestEpisode(show));
				} catch (e) {
					// One unavailable show shouldn't stop the rest; a rate limit should.
					if (e instanceof RateLimitError) throw e;
				}
			});
		} catch (e) {
			if (!(e instanceof RateLimitError)) throw e;
		} finally {
			this.checking = false;
			await this.#merge(found);
		}
	}

	/** A podcast page loaded its newest episodes: update for free. */
	record(show: Show, newest: Episode | undefined) {
		void this.#merge({ [show.id]: entry(show, newest ?? null) });
	}

	/** What a show's card should mark. */
	progress(showId: string): ShowProgress {
		const e = this.byShow[showId];
		if (!e?.episodeId || !e.resume) return null;
		if (e.resume.fullyPlayed) return { state: 'finished' };
		if (e.resume.positionMs <= 0) return { state: 'new' };
		return {
			state: 'started',
			fraction: e.durationMs ? Math.min(1, e.resume.positionMs / e.durationMs) : 0
		};
	}

	#due(show: Show): boolean {
		const e = this.byShow[show.id];
		if (!e) return true;
		if (e.total !== show.totalEpisodes) return true;
		// Unknown progress (old sign-in) or not finished yet: may have changed.
		return !e.resume?.fullyPlayed;
	}

	/** Waits for the saved copy first, so a merge never overwrites it with less. */
	async #merge(found: Record<string, LatestEpisode>) {
		if (!Object.keys(found).length) return;
		await this.loadSaved();
		this.byShow = { ...this.byShow, ...found };
		void idbSet(KEY, { v: VERSION, shows: this.byShow } satisfies Saved);
	}
}

function entry(show: Show, latest: Episode | null): LatestEpisode {
	return {
		total: show.totalEpisodes,
		episodeId: latest?.id ?? null,
		releaseDate: latest?.releaseDate ?? '',
		durationMs: latest?.durationMs ?? 0,
		resume: latest?.resume
	};
}

/** Run `fn` over `items`, at most `limit` at a time; rejects on the first failure. */
async function pool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
	let next = 0;
	let failed = false;
	const worker = async () => {
		while (!failed && next < items.length) {
			const item = items[next++];
			try {
				await fn(item);
			} catch (e) {
				failed = true;
				throw e;
			}
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

export const latestEpisodes = new LatestEpisodes();
