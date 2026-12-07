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
 * - Shows with no saved release date yet (first visit, new follows, entries
 *   from before dates were kept) are fetched when Podcasts opens (`ensure`).
 *   That backfill is paced, and if Spotify's rate limit stops it, it resumes
 *   on its own when the cooldown ends (`backfill` says how many are left).
 *   Until then those shows sort last under "Recent".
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
const CONCURRENCY = 2;
/** Pause after each request in a check, per worker (so ~4 requests a second). */
const GAP_MS = 250;
/** Extra wait after a rate-limit cooldown before resuming the backfill. */
const RESUME_SLACK_MS = 1500;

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
	/** Shows still waiting for a release date; `resumeAt` is set while rate limited. */
	backfill = $state<{ left: number; resumeAt: number } | null>(null);
	#read: Promise<boolean> | null = null;
	#resume: ReturnType<typeof setTimeout> | null = null;
	#backfilling: Promise<void> | null = null;
	/** Set when the Podcasts view closes, so a later rate limit doesn't schedule a resume. */
	#stopped = false;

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
	ensure(shows: Show[]): Promise<void> {
		// One backfill at a time (opening the view and refreshing can overlap).
		this.#backfilling ??= this.#backfill(shows).finally(() => (this.#backfilling = null));
		return this.#backfilling;
	}

	async #backfill(shows: Show[]) {
		this.stopBackfill();
		this.#stopped = false;
		await this.loadSaved();
		const missing = shows.filter((s) => this.#unknown(s));
		if (!missing.length) return void (this.backfill = null);
		this.backfill = { left: missing.length, resumeAt: 0 };
		const limited = await this.check(missing, true);
		const left = shows.filter((s) => this.#unknown(s)).length;
		if (!limited || !left || this.#stopped) return void (this.backfill = null);
		// Rate limited part-way: pick up where it stopped once the cooldown ends.
		this.backfill = { left, resumeAt: limited.until };
		this.#resume = setTimeout(
			() => void this.ensure(shows),
			Math.max(0, limited.until - Date.now()) + RESUME_SLACK_MS
		);
	}

	/** Stop a scheduled backfill resume (the Podcasts view closed). */
	stopBackfill() {
		this.#stopped = true;
		if (this.#resume) clearTimeout(this.#resume);
		this.#resume = null;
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
	 * every show with `all`. Each result shows up as soon as it arrives; the
	 * device copy is written once at the end. Stops early on a rate limit,
	 * keeping what it got, and returns that error (null otherwise).
	 */
	async check(shows: Show[], all = false): Promise<RateLimitError | null> {
		await this.loadSaved();
		const due = all ? shows : shows.filter((s) => this.#due(s));
		if (!due.length) return null;
		this.checking = true;
		let got = 0;
		try {
			await pool(due, CONCURRENCY, async (show) => {
				try {
					const wasUnknown = this.#unknown(show);
					const latest = await getLatestEpisode(show);
					this.byShow = { ...this.byShow, [show.id]: entry(show, latest) };
					got++;
					if (wasUnknown && this.backfill?.left)
						this.backfill = { ...this.backfill, left: this.backfill.left - 1 };
				} catch (e) {
					// One unavailable show shouldn't stop the rest; a rate limit should.
					if (e instanceof RateLimitError) throw e;
				}
				await new Promise((r) => setTimeout(r, GAP_MS));
			});
			return null;
		} catch (e) {
			if (e instanceof RateLimitError) {
				console.warn(
					`[spindle] latest episodes: rate limited after ${got} of ${due.length}; resumes in ${Math.ceil((e.until - Date.now()) / 1000)}s`
				);
				return e;
			}
			throw e;
		} finally {
			this.checking = false;
			if (got) this.#save();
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

	/** No release date saved yet: the backfill fetches it. */
	#unknown(show: Show): boolean {
		return this.byShow[show.id]?.releaseDate === undefined;
	}

	/** Waits for the saved copy first, so a merge never overwrites it with less. */
	async #merge(found: Record<string, LatestEpisode>) {
		if (!Object.keys(found).length) return;
		await this.loadSaved();
		this.byShow = { ...this.byShow, ...found };
		this.#save();
	}

	/** Callers have awaited loadSaved, so byShow already holds the device copy. */
	#save() {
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
