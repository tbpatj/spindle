/**
 * Account data saved on the device: a typed list that is downloaded once,
 * then served from IndexedDB until the user pulls to refresh.
 *
 *   const playlists = new SavedCollection<PlaylistSummary>({
 *     key: 'playlists',
 *     fetchAll: () => allPages((offset) => getMyPlaylists(offset)),
 *   });
 *   await playlists.load();   // memory → device → network (first time only)
 *   await playlists.refresh(); // pull to refresh
 *
 * Only data that belongs to the account goes here (its playlists, liked
 * songs, followed artists and podcasts). Anything else (another artist's
 * albums, a podcast's episodes) is fetched when opened and never saved.
 */
import type { Page } from '#lib/spotify/types.ts';
import { idbDelete, idbGet, idbKeys, idbSet } from '#lib/utils/idb.ts';

/** A complete download: the items and Spotify's total. */
export interface Fetched<T> {
	items: T[];
	total: number;
}

export interface CollectionOptions<T> {
	/** Storage key (prefixed with "c:"). */
	key: string;
	/** Bump to drop copies saved in an older shape. */
	version?: number;
	/** Download everything, however the endpoint paginates (see allPages). */
	fetchAll: () => Promise<Fetched<T>>;
	/** Cheaper refresh when a copy exists (e.g. only new liked songs). */
	update?: (current: Fetched<T>) => Promise<Fetched<T>>;
	/** Copy saved by an older build under another key, to adopt once. */
	migrate?: () => Promise<Fetched<T> | undefined>;
	/** Called whenever the items change (e.g. to derive other state). */
	onChange?: (items: T[]) => void;
}

interface Saved<T> extends Fetched<T> {
	v: number;
	at: number;
}

/** What views and logout need from any collection, whatever its item type. */
export interface CollectionState {
	readonly loaded: boolean;
	readonly loading: boolean;
	readonly error: string | null;
	load(): Promise<unknown>;
	refresh(): Promise<void>;
	clear(): Promise<void>;
}

const PREFIX = 'c:';
const all = new Set<CollectionState>();

export class SavedCollection<T> implements CollectionState {
	items = $state.raw<T[]>([]);
	total = $state(0);
	/** True once `items` holds a complete list (from the device or the network). */
	loaded = $state(false);
	/** Downloading for the first time (no copy yet). */
	loading = $state(false);
	refreshing = $state(false);
	error = $state<string | null>(null);

	#opts: CollectionOptions<T>;
	#key: string;
	#version: number;
	#loading: Promise<T[]> | null = null;
	#reading: Promise<boolean> | null = null;
	#refreshing: Promise<void> | null = null;

	constructor(opts: CollectionOptions<T>) {
		this.#opts = opts;
		this.#key = PREFIX + opts.key;
		this.#version = opts.version ?? 1;
		all.add(this);
	}

	/** The list from memory or the device; downloads it only if never saved. */
	load(): Promise<T[]> {
		if (this.loaded) return Promise.resolve(this.items);
		this.#loading ??= this.#loadOnce().finally(() => (this.#loading = null));
		return this.#loading;
	}

	/** The saved copy only: resolves false (and fetches nothing) when there is none. */
	loadSaved(): Promise<boolean> {
		if (this.loaded) return Promise.resolve(true);
		this.#reading ??= this.#read().finally(() => (this.#reading = null));
		return this.#reading;
	}

	/** Pull to refresh: fetch again from Spotify and save. */
	refresh(): Promise<void> {
		this.#refreshing ??= this.#refresh().finally(() => (this.#refreshing = null));
		return this.#refreshing;
	}

	/** Replace the list after a change made in the app (no request). */
	set(items: T[], total = items.length) {
		this.#apply(items, total);
		void this.#save();
	}

	async clear() {
		await idbDelete(this.#key);
		this.items = [];
		this.total = 0;
		this.loaded = false;
		this.error = null;
	}

	async #loadOnce(): Promise<T[]> {
		if (await this.loadSaved()) return this.items;
		this.loading = true;
		this.error = null;
		try {
			const fetched = await this.#opts.fetchAll();
			this.set(fetched.items, fetched.total);
			return this.items;
		} catch (e) {
			this.error = (e as Error).message;
			throw e;
		} finally {
			this.loading = false;
		}
	}

	async #read(): Promise<boolean> {
		const saved = await idbGet<Saved<T>>(this.#key);
		if (saved?.v === this.#version && Array.isArray(saved.items)) {
			if (!this.loaded) this.#apply(saved.items, saved.total);
			return true;
		}
		const old = await this.#opts.migrate?.();
		if (old) {
			if (!this.loaded) this.set(old.items, old.total);
			return true;
		}
		return false;
	}

	async #refresh() {
		this.refreshing = true;
		this.error = null;
		try {
			const { update, fetchAll } = this.#opts;
			const fetched =
				this.loaded && update
					? await update({ items: this.items, total: this.total })
					: await fetchAll();
			this.set(fetched.items, fetched.total);
		} catch (e) {
			this.error = (e as Error).message;
			throw e;
		} finally {
			this.refreshing = false;
		}
	}

	#apply(items: T[], total: number) {
		this.items = items;
		this.total = total;
		this.loaded = true;
		this.#opts.onChange?.(items);
	}

	#save() {
		const value: Saved<T> = {
			v: this.#version,
			at: Date.now(),
			items: $state.snapshot(this.items) as T[],
			total: this.total
		};
		return idbSet(this.#key, value);
	}
}

/** Download every page of an offset-paginated endpoint. */
export async function allPages<T>(
	fetchPage: (offset: number) => Promise<Page<T>>
): Promise<Fetched<T>> {
	const items: T[] = [];
	let total = 0;
	for (let offset = 0; ;) {
		const page = await fetchPage(offset);
		items.push(...page.items);
		total = page.total;
		offset = page.offset + page.fetched;
		if (!page.next || page.fetched === 0) break;
	}
	return { items, total };
}

/**
 * A cheap `update` for lists whose changes show up at the top: fetch pages
 * from the start, merging fresh items over saved ones, and stop at the first
 * page where every item is already saved and unchanged. The rest is taken
 * from the saved copy. If the result doesn't match Spotify's total (items
 * removed further down), download everything instead.
 *
 * Usually one request. Liked Songs uses its own stricter version (stop at
 * the first known song), since liked songs never change in place.
 */
export function refreshFromTop<T>(opts: {
	fetchPage: (offset: number) => Promise<Page<T>>;
	id: (item: T) => string;
	/** Whether a saved item is still current (default: same ID). */
	same?: (saved: T, fresh: T) => boolean;
}): (current: Fetched<T>) => Promise<Fetched<T>> {
	const { fetchPage, id, same = () => true } = opts;
	return async (current) => {
		const saved = new Map(current.items.map((item) => [id(item), item]));
		const top: T[] = [];
		let total = current.total;
		let complete = false;
		for (let offset = 0; ;) {
			const page = await fetchPage(offset);
			total = page.total;
			top.push(...page.items);
			const unchanged = page.items.every((item) => {
				const old = saved.get(id(item));
				return old !== undefined && same(old, item);
			});
			offset = page.offset + page.fetched;
			if (!page.next || page.fetched === 0) {
				complete = true;
				break;
			}
			if (unchanged) break;
		}
		const seen = new Set(top.map(id));
		const items = complete ? top : [...top, ...current.items.filter((i) => !seen.has(id(i)))];
		if (items.length !== total) return allPages(fetchPage);
		return { items, total };
	};
}

/** Forget every saved collection (logout), including ones not loaded yet. */
export async function clearSavedCollections() {
	const keys = (await idbKeys()).filter((k) => k.startsWith(PREFIX));
	await Promise.all(keys.map(idbDelete));
	await Promise.all([...all].map((c) => c.clear()));
}
