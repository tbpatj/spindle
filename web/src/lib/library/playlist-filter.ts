/**
 * Home → Playlists shows the user's own playlists, the ones they saved
 * (followed), or the ones they added by link. The first two come from the
 * same saved playlist list and links are kept on the device, so switching
 * never makes a request.
 */
import type { PlaylistSummary } from '#lib/spotify/types.ts';
import { isMine } from './owner';

export type PlaylistFilter = 'yours' | 'saved' | 'linked';

export const PLAYLIST_FILTERS: { id: PlaylistFilter; label: string }[] = [
	{ id: 'yours', label: 'Yours' },
	{ id: 'saved', label: 'Saved' },
	{ id: 'linked', label: 'Linked' }
];

/**
 * The Spotify playlists for a filter (none for Linked, whose playlists are
 * the links). `meId` is the user's ID; blank falls back to the remembered
 * owner guess.
 */
export function filterPlaylists(
	playlists: PlaylistSummary[],
	filter: PlaylistFilter,
	meId: string
): PlaylistSummary[] {
	if (filter === 'linked') return [];
	const yours = filter === 'yours';
	return playlists.filter((p) => isMine(p, meId) === yours);
}

const KEY = 'spindle:playlist-filter';

/** The filter chosen last on this device; Yours by default. */
export function savedPlaylistFilter(): PlaylistFilter {
	try {
		const saved = localStorage.getItem(KEY);
		return PLAYLIST_FILTERS.some((f) => f.id === saved) ? (saved as PlaylistFilter) : 'yours';
	} catch {
		return 'yours';
	}
}

export function savePlaylistFilter(filter: PlaylistFilter) {
	try {
		localStorage.setItem(KEY, filter);
	} catch {
		// Not remembered: Yours next time.
	}
}
