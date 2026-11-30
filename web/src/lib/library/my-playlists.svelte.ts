/**
 * The playlists the user can add songs to (their own and collaborative ones),
 * for the "Add to playlist" picker. Read from the saved playlist list
 * (account.ts), so opening the picker costs no requests once it's saved.
 */
import type { PlaylistSummary } from '#lib/spotify/types.ts';
import { playlists } from './account';
import { isMine } from './owner';
import { forgetTracks } from './playlist-cache';

class MyPlaylists {
	#meId = $state('');

	get items(): PlaylistSummary[] {
		return playlists.items.filter((p) => isMine(p, this.#meId));
	}
	get loading() {
		return playlists.loading;
	}
	get error() {
		return playlists.error;
	}

	/** `meId` is the user's ID; blank when the profile couldn't be fetched. */
	load(meId: string): Promise<unknown> {
		this.#meId = meId;
		return playlists.load().catch(() => {});
	}

	/**
	 * Reflect a successful add without refetching. The playlist changed, so
	 * its saved tracks are dropped: opening it next fetches them again.
	 */
	added(id: string, count = 1) {
		playlists.set(
			playlists.items.map((p) =>
				p.id === id ? { ...p, total: p.total + count, snapshotId: '' } : p
			),
			playlists.total
		);
		void forgetTracks(id);
	}
}

export const myPlaylists = new MyPlaylists();
