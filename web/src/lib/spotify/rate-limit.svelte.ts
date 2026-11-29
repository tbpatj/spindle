/**
 * Spotify's rate limit, shared by every request. After a 429 nothing is sent
 * until the cooldown ends, so polling and page loads can't keep the limit
 * tripped. The cooldown survives reloads (localStorage).
 *
 * Spotify says how long to wait in `Retry-After` (seconds). When the browser
 * can't read that header, back off exponentially: 30s, 1m, 2m… up to 1h.
 */
const KEY = 'spindle:rate-limit';
const FALLBACK_S = 30;
const MAX_FALLBACK_S = 3600;

export class RateLimitError extends Error {
	constructor(public until: number) {
		super(`Spotify rate limit reached. Try again in ${waitText(until - Date.now())}.`);
		this.name = 'RateLimitError';
	}
}

interface Stored {
	until: number;
	strikes: number;
}

function load(): Stored {
	try {
		const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
		if (typeof s?.until === 'number') return { until: s.until, strikes: s.strikes ?? 0 };
	} catch {
		// No storage: the cooldown lasts for this page only.
	}
	return { until: 0, strikes: 0 };
}

class RateLimit {
	until = $state(0);
	#strikes = 0;

	constructor() {
		if (typeof localStorage === 'undefined') return;
		const s = load();
		this.until = s.until;
		this.#strikes = s.strikes;
	}

	get active(): boolean {
		return this.until > Date.now();
	}

	/** Throw instead of sending while cooling down. */
	check() {
		if (this.active) throw new RateLimitError(this.until);
	}

	/** Record a 429. Returns the cooldown end. */
	hit(retryAfter: string | null): number {
		const seconds = Number(retryAfter);
		const wait =
			Number.isFinite(seconds) && seconds > 0
				? seconds
				: Math.min(FALLBACK_S * 2 ** this.#strikes, MAX_FALLBACK_S);
		this.#strikes++;
		this.until = Math.max(this.until, Date.now() + wait * 1000);
		this.#save();
		return this.until;
	}

	/** A request went through: reset the fallback backoff. */
	ok() {
		if (!this.#strikes) return;
		this.#strikes = 0;
		this.#save();
	}

	#save() {
		try {
			localStorage.setItem(KEY, JSON.stringify({ until: this.until, strikes: this.#strikes }));
		} catch {
			// Best-effort.
		}
	}
}

export const rateLimit = new RateLimit();

/** 4_500_000 -> "1h 15m", 95_000 -> "2 min", 20_000 -> "20 sec" */
export function waitText(ms: number): string {
	const s = Math.max(1, Math.ceil(ms / 1000));
	if (s < 60) return `${s} sec`;
	const m = Math.ceil(s / 60);
	if (m < 60) return `${m} min`;
	return `${Math.floor(m / 60)}h ${m % 60}m`;
}
