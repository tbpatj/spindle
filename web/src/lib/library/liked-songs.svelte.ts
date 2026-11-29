/**
 * Every liked song, fetched once per session on demand. Spotify can't filter
 * Liked Songs by artist, so artist pages scan this list instead.
 */
import { getLikedTracks } from '#lib/spotify/library.ts';
import type { Track } from '#lib/spotify/types.ts';
import { liked } from './liked.svelte';
import { Paginator } from './paginator.svelte';

let pager = $state<Paginator<Track> | null>(null);

export const likedSongs = {
	get items(): Track[] {
		return pager?.items ?? [];
	},
	get done(): boolean {
		return pager?.done ?? false;
	},

	/** Fetch every page (cached; concurrent callers share the requests). */
	async loadAll(): Promise<void> {
		pager ??= new Paginator((offset) => getLikedTracks(offset));
		const current = pager;
		await current.loadAll();
		if (current.error) {
			pager = null; // next call retries from scratch
			throw new Error(current.error);
		}
		// Don't override hearts toggled this session while the list was loading.
		liked.seed(
			current.items.map((t) => t.uri),
			true,
			{ overwrite: false }
		);
	},

	/** Liked songs by `artistId`, minus any unliked since they were fetched. */
	byArtist(artistId: string): Track[] {
		return this.items.filter(
			(t) => t.artists.some((a) => a.id === artistId) && liked.peek(t.uri) !== false
		);
	}
};
