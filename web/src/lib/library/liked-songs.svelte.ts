/**
 * Every liked song, saved on the device (a SavedCollection). Spotify can't
 * filter Liked Songs by artist, so artist pages read this list.
 *
 * - The first time Liked Songs is opened, the page loads every page of songs
 *   and saves them (adopt). Nothing else ever triggers that download.
 * - After that the saved list is shown as is. Pulling to refresh on Liked
 *   Songs fetches from the top (Spotify lists newest first) until reaching a
 *   song we already have, usually one request; if Spotify's total doesn't
 *   add up (songs unliked elsewhere), it downloads the whole list again.
 * - Other pages (artists) only read what is saved and never fetch.
 * - Likes and unlikes made in Spindle update the saved list directly.
 */
import { getLikedTracks } from '#lib/spotify/library.ts';
import type { Track } from '#lib/spotify/types.ts';
import { idbDelete, idbGet, idbKeys } from '#lib/utils/idb.ts';
import { liked } from './liked.svelte';
import { allPages, SavedCollection, type Fetched } from './saved-collection.svelte';

/** Give up on an incremental refresh after this many new songs and download all. */
const MAX_INCREMENTAL = 500;

const collection = new SavedCollection<Track>({
	key: 'liked',
	fetchAll: () => allPages((offset) => getLikedTracks(offset)),
	update: newSince,
	migrate: fromOlderBuild,
	// Every saved song is liked (don't override hearts toggled this session).
	onChange: (tracks) =>
		liked.seed(
			tracks.map((t) => t.uri),
			true,
			{ overwrite: false }
		)
});

class LikedSongs {
	get items(): Track[] {
		return collection.items;
	}
	/** True once `items` is the whole library (from the device or a full download). */
	get loaded(): boolean {
		return collection.loaded;
	}
	get refreshing(): boolean {
		return collection.refreshing;
	}

	constructor() {
		liked.onChange((uri, isLiked, track) => void this.changed(uri, isLiked, track));
	}

	/** Use the saved library if this device has one; resolves false (no fetch) if not. */
	fromDevice(): Promise<boolean> {
		return collection.loadSaved();
	}

	/** Take the complete list the Liked Songs page fetched as the saved library. */
	adopt(tracks: Track[], total: number) {
		collection.set(tracks, total);
	}

	/** Pull to refresh on Liked Songs. */
	refresh(): Promise<void> {
		return collection.refresh();
	}

	/** Liked songs by `artistId`, minus any unliked since they were fetched. */
	byArtist(artistId: string): Track[] {
		return this.items.filter(
			(t) => t.artists.some((a) => a.id === artistId) && liked.peek(t.uri) !== false
		);
	}

	/**
	 * Keep the saved list in step with likes made in Spindle. Reads the saved
	 * copy from the device first if needed (no Spotify request); with nothing
	 * saved yet there is nothing to update, and the first full load will
	 * include the change.
	 */
	async changed(uri: string, isLiked: boolean, track?: Track) {
		if (!(await this.fromDevice())) return;
		const had = this.items.some((t) => t.uri === uri);
		if (isLiked && !had && track) {
			collection.set([$state.snapshot(track), ...this.items], collection.total + 1);
		} else if (!isLiked && had) {
			collection.set(
				this.items.filter((t) => t.uri !== uri),
				collection.total - 1
			);
		}
	}
}

/** Fetch new songs from the top until one we already have. */
async function newSince(current: Fetched<Track>): Promise<Fetched<Track>> {
	const known = new Set(current.items.map((t) => t.uri));
	const fresh: Track[] = [];
	let total = current.total;
	for (let offset = 0; ;) {
		const page = await getLikedTracks(offset);
		total = page.total;
		const at = page.items.findIndex((t) => known.has(t.uri));
		fresh.push(...(at < 0 ? page.items : page.items.slice(0, at)));
		if (at >= 0 || !page.next || !page.fetched) break;
		offset += page.fetched;
		if (offset >= MAX_INCREMENTAL) return allPages((o) => getLikedTracks(o));
	}
	// Songs unliked elsewhere: the counts don't add up, so download it all.
	if (total !== current.total + fresh.length) return allPages((o) => getLikedTracks(o));
	return { items: [...fresh, ...current.items], total };
}

/** Earlier builds saved { v, total, tracks } under "liked" or "liked:<userId>". */
async function fromOlderBuild(): Promise<Fetched<Track> | undefined> {
	const key = (await idbKeys()).find((k) => k === 'liked' || k.startsWith('liked:'));
	if (!key) return undefined;
	const old = await idbGet<{ total: number; tracks: Track[] }>(key);
	await idbDelete(key);
	return Array.isArray(old?.tracks) ? { items: old.tracks, total: old.total } : undefined;
}

export const likedSongs = new LikedSongs();
