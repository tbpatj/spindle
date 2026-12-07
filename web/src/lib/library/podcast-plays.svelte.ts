/**
 * When the user last listened to each followed podcast, for sorting Podcasts
 * by "Recently played". Spotify's recently-played endpoint lists songs only,
 * so Spindle keeps its own record: whenever the player reports an episode
 * playing (here, or on another device while Spindle is open), its show is
 * stamped with the time. No requests; saved on the device.
 */
import type { Track } from '#lib/spotify/types.ts';
import { idbGet, idbSet } from '#lib/utils/idb.ts';

/** "c:" so deleting saved data on logout clears it with the other collections. */
const KEY = 'c:podcast-plays';
/** Re-stamp a show still playing at most this often, to keep writes rare. */
const RESTAMP_MS = 60_000;

class PodcastPlays {
	/** Show ID → epoch ms of the last time one of its episodes was playing. */
	byShow = $state.raw<Record<string, number>>({});
	#read: Promise<void> | null = null;

	loadSaved(): Promise<void> {
		this.#read ??= idbGet<Record<string, number>>(KEY).then((saved) => {
			if (saved && typeof saved === 'object') this.byShow = { ...saved, ...this.byShow };
		});
		return this.#read;
	}

	/** The player says `track` is playing (in `contextUri`). Episodes stamp their show. */
	async saw(track: Track | null, contextUri: string | null) {
		const showId = showOf(track, contextUri);
		if (!showId) return;
		await this.loadSaved();
		const now = Date.now();
		if (now - (this.byShow[showId] ?? 0) < RESTAMP_MS) return;
		this.byShow = { ...this.byShow, [showId]: now };
		void idbSet(KEY, this.byShow);
	}

	lastPlayed(showId: string): number {
		return this.byShow[showId] ?? 0;
	}
}

/** The show an episode belongs to: its album slot holds the show (see normalize.episode). */
function showOf(track: Track | null, contextUri: string | null): string | null {
	if (!track?.uri.startsWith('spotify:episode:')) return null;
	const fromAlbum = track.album.uri.startsWith('spotify:show:') ? track.album.uri : '';
	const uri = fromAlbum || (contextUri?.startsWith('spotify:show:') ? contextUri : '');
	return uri ? uri.slice('spotify:show:'.length) : null;
}

export const podcastPlays = new PodcastPlays();
