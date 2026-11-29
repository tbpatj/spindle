/**
 * Every liked song, kept on the device (IndexedDB) and synced incrementally.
 * Spotify can't filter Liked Songs by artist, so artist pages scan this list.
 *
 * - First run on a device: fetch every page (50 songs each) and save.
 * - Later runs: show the saved list at once, then fetch from the top (Spotify
 *   lists newest first) until reaching a song we already have, usually one
 *   request. If Spotify's total doesn't add up (songs unliked elsewhere),
 *   rescan in the background and swap the list in when done.
 * - Likes and unlikes made in Spindle update the saved list directly.
 */
import { getLikedTracks } from '#lib/spotify/library.ts';
import type { Track } from '#lib/spotify/types.ts';
import { idbDelete, idbGet, idbKeys, idbSet } from '#lib/utils/idb.ts';
import { liked } from './liked.svelte';

const VERSION = 1;
/**
 * Storage key. Not tied to the user ID, so it works before the profile is
 * known (GET /me can be rate limited); logout() deletes it instead.
 */
export const LIKED_KEY = 'liked';
/** Give up on an incremental sync after this many new songs and rescan instead. */
const MAX_INCREMENTAL = 500;

interface Saved {
	v: number;
	total: number;
	tracks: Track[];
}

class LikedSongs {
	items = $state.raw<Track[]>([]);
	/** True once `items` is the whole library (from the device or a full scan). */
	loaded = $state(false);

	#total = 0;
	#ready: Promise<void> | null = null;

	constructor() {
		liked.onChange((uri, isLiked, track) => this.changed(uri, isLiked, track));
	}

	/**
	 * Load the library once per session. Resolves as soon as a complete list
	 * is available; the network sync may still be running.
	 */
	ensure(): Promise<void> {
		this.#ready ??= this.#init().catch((e) => {
			this.#ready = null; // next call retries
			throw e;
		});
		return this.#ready;
	}

	/**
	 * Use the saved library if this device has one (then sync in the
	 * background). Resolves false when there is none, without scanning.
	 */
	async fromDevice(): Promise<boolean> {
		if (this.loaded) return true;
		const saved = await this.#load();
		if (saved?.v !== VERSION || !Array.isArray(saved.tracks)) return false;
		this.#ready ??= Promise.resolve().then(() => {
			this.#apply(saved.tracks, saved.total);
			void this.#sync().catch(() => {});
		});
		await this.#ready;
		return true;
	}

	/** Take a complete list fetched elsewhere (the Liked Songs page) as a full scan. */
	adopt(tracks: Track[], total: number) {
		if (this.loaded) return;
		this.#set(tracks, total);
		this.#ready ??= Promise.resolve();
	}

	/** Liked songs by `artistId`, minus any unliked since they were fetched. */
	byArtist(artistId: string): Track[] {
		return this.items.filter(
			(t) => t.artists.some((a) => a.id === artistId) && liked.peek(t.uri) !== false
		);
	}

	/** Keep the saved list in step with likes made in Spindle. */
	changed(uri: string, isLiked: boolean, track?: Track) {
		if (!this.loaded) return;
		const had = this.items.some((t) => t.uri === uri);
		if (isLiked && !had && track)
			this.#set([$state.snapshot(track), ...this.items], this.#total + 1);
		else if (!isLiked && had)
			this.#set(
				this.items.filter((t) => t.uri !== uri),
				this.#total - 1
			);
	}

	async #init() {
		const saved = await this.#load();
		if (saved?.v === VERSION && Array.isArray(saved.tracks)) {
			this.#apply(saved.tracks, saved.total);
			void this.#sync().catch(() => {});
			return;
		}
		const all = await this.#scan();
		this.#set(all.tracks, all.total);
	}

	/** The saved list, moving one saved under an older per-user key ("liked:<id>"). */
	async #load(): Promise<Saved | undefined> {
		const saved = await idbGet<Saved>(LIKED_KEY);
		if (saved) return saved;
		const legacy = (await idbKeys()).find((k) => k.startsWith('liked:'));
		if (!legacy) return undefined;
		const old = await idbGet<Saved>(legacy);
		if (old) await idbSet(LIKED_KEY, old);
		await idbDelete(legacy);
		return old;
	}

	/** Fetch new songs from the top until one we already have. */
	async #sync() {
		const known = new Set(this.items.map((t) => t.uri));
		const fresh: Track[] = [];
		let offset = 0;
		let total = this.#total;
		for (;;) {
			const page = await getLikedTracks(offset);
			total = page.total;
			const at = page.items.findIndex((t) => known.has(t.uri));
			fresh.push(...(at < 0 ? page.items : page.items.slice(0, at)));
			if (at >= 0 || !page.next || !page.fetched) break;
			offset += page.fetched;
			if (offset >= MAX_INCREMENTAL) return this.#rescan();
		}
		if (total !== this.#total + fresh.length) return this.#rescan();
		if (fresh.length) this.#set([...fresh, ...this.items], total);
	}

	async #rescan() {
		const all = await this.#scan();
		this.#set(all.tracks, all.total);
	}

	async #scan(): Promise<{ tracks: Track[]; total: number }> {
		const tracks: Track[] = [];
		let offset = 0;
		let total = 0;
		for (;;) {
			const page = await getLikedTracks(offset);
			tracks.push(...page.items);
			total = page.total;
			if (!page.next || !page.fetched) break;
			offset += page.fetched;
		}
		return { tracks, total };
	}

	#set(tracks: Track[], total: number) {
		this.#apply(tracks, total);
		void idbSet(LIKED_KEY, { v: VERSION, total, tracks } satisfies Saved);
	}

	#apply(tracks: Track[], total: number) {
		this.items = tracks;
		this.#total = total;
		this.loaded = true;
		// Don't override hearts toggled this session.
		liked.seed(
			tracks.map((t) => t.uri),
			true,
			{ overwrite: false }
		);
	}
}

export const likedSongs = new LikedSongs();
