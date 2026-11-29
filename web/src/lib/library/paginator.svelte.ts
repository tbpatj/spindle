import type { Page } from '#lib/spotify/types.ts';

/** Accumulates pages of a list; `more()` is safe to call repeatedly. */
export class Paginator<T> {
	items = $state<T[]>([]);
	total = $state(0);
	loading = $state(false);
	error = $state<string | null>(null);
	done = $state(false);
	#offset = 0;
	#inflight: Promise<void> | null = null;
	#fetchPage: (offset: number) => Promise<Page<T>>;

	constructor(fetchPage: (offset: number) => Promise<Page<T>>, first?: Page<T>) {
		this.#fetchPage = fetchPage;
		if (first) this.#append(first);
	}

	more(): Promise<void> {
		if (this.done) return Promise.resolve();
		this.#inflight ??= this.#load().finally(() => (this.#inflight = null));
		return this.#inflight;
	}

	/** Fetch every remaining page (stops on error). */
	async loadAll() {
		while (!this.done && !this.error) await this.more();
	}

	async #load() {
		this.loading = true;
		try {
			this.#append(await this.#fetchPage(this.#offset));
		} catch (e) {
			this.error = (e as Error).message;
		} finally {
			this.loading = false;
		}
	}

	#append(page: Page<T>) {
		this.items = [...this.items, ...page.items];
		this.#offset = page.offset + page.fetched;
		this.total = page.total;
		this.done = !page.next || page.fetched === 0;
	}
}
