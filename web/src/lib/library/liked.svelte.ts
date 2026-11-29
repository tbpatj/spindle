/**
 * Liked-song state shared by every track row. Rows call `track(uri)` and
 * lookups are batched into GET /me/library/contains requests.
 */
import { SvelteMap } from 'svelte/reactivity';
import { checkSaved, save, unsave } from '#lib/spotify/library.ts';
import type { Track } from '#lib/spotify/types.ts';

type Listener = (uri: string, liked: boolean, track?: Track) => void;

class LikedStore {
	#state = new SvelteMap<string, boolean>();
	#pending = new Set<string>();
	#timer: ReturnType<typeof setTimeout> | null = null;
	#listeners = new Set<Listener>();

	/** Liked status, or undefined while unknown. Queues a lookup if needed. */
	get(uri: string): boolean | undefined {
		const v = this.#state.get(uri);
		if (v === undefined) this.#queue(uri);
		return v;
	}

	/** Liked status if known, without queueing a lookup. */
	peek(uri: string): boolean | undefined {
		return this.#state.get(uri);
	}

	/** Seed known values (e.g. every track on the Liked Songs page is liked). */
	seed(uris: string[], liked: boolean, { overwrite = true } = {}) {
		for (const uri of uris) {
			if (overwrite || !this.#state.has(uri)) this.#state.set(uri, liked);
		}
	}

	/** Called after each successful like/unlike made in the app. */
	onChange(fn: Listener) {
		this.#listeners.add(fn);
	}

	/** Pass `track` when known, so lists that cache whole tracks can add it. */
	async toggle(uri: string, track?: Track) {
		const next = !this.#state.get(uri);
		this.#state.set(uri, next);
		try {
			await (next ? save([uri]) : unsave([uri]));
		} catch (e) {
			this.#state.set(uri, !next);
			throw e;
		}
		for (const fn of this.#listeners) fn(uri, next, track);
	}

	#queue(uri: string) {
		if (this.#pending.has(uri)) return;
		this.#pending.add(uri);
		this.#timer ??= setTimeout(() => this.#flush(), 50);
	}

	async #flush() {
		const uris = [...this.#pending];
		this.#pending.clear();
		this.#timer = null;
		try {
			const result = await checkSaved(uris);
			uris.forEach((uri, i) => this.#state.set(uri, result[i] ?? false));
		} catch {
			/* leave unknown; rows simply show no heart */
		}
	}
}

export const liked = new LikedStore();
