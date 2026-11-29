/**
 * The playlists the user can add songs to (their own and collaborative ones),
 * loaded once per session for the "Add to playlist" picker.
 */
import { getMyPlaylists } from '#lib/spotify/library.ts';
import type { PlaylistSummary } from '#lib/spotify/types.ts';

class MyPlaylists {
	items = $state<PlaylistSummary[]>([]);
	loading = $state(false);
	error = $state<string | null>(null);
	#loaded: Promise<void> | null = null;

	/** `meId` is the user's ID; blank when the profile couldn't be fetched. */
	load(meId: string): Promise<void> {
		this.#loaded ??= this.#fetch(meId).catch((e) => {
			this.error = (e as Error).message;
			this.#loaded = null; // allow a retry next time the picker opens
		});
		return this.#loaded;
	}

	/** Reflect a successful add without refetching. */
	added(id: string, count = 1) {
		this.items = this.items.map((p) => (p.id === id ? { ...p, total: p.total + count } : p));
	}

	async #fetch(meId: string) {
		this.loading = true;
		this.error = null;
		try {
			const all: PlaylistSummary[] = [];
			for (let offset = 0; ;) {
				const page = await getMyPlaylists(offset, 50);
				all.push(...page.items);
				offset = page.offset + page.fetched;
				if (!page.next || page.fetched === 0) break;
			}
			const owner = meId || likelyOwner(all);
			this.items = all.filter((p) => p.ownerId === owner || p.collaborative);
		} finally {
			this.loading = false;
		}
	}
}

export const myPlaylists = new MyPlaylists();

/** Without the profile, assume the user is whoever owns most of their library. */
function likelyOwner(playlists: PlaylistSummary[]): string {
	const counts = new Map<string, number>();
	for (const p of playlists) counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1);
	return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}
