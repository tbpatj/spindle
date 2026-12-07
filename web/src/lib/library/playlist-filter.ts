/**
 * Home → Playlists shows either the user's own playlists or the ones they
 * saved (followed). Both come from the same saved playlist list, so switching
 * never makes a request.
 */
import type { PlaylistSummary } from '#lib/spotify/types.ts';
import { isMine } from './owner';

export type PlaylistFilter = 'yours' | 'saved';

export const PLAYLIST_FILTERS: { id: PlaylistFilter; label: string }[] = [
	{ id: 'yours', label: 'Yours' },
	{ id: 'saved', label: 'Saved' }
];

/** `meId` is the user's ID; blank falls back to the remembered owner guess. */
export function filterPlaylists(
	playlists: PlaylistSummary[],
	filter: PlaylistFilter,
	meId: string
): PlaylistSummary[] {
	const yours = filter === 'yours';
	return playlists.filter((p) => isMine(p, meId) === yours);
}

const KEY = 'spindle:playlist-filter';

/** The filter chosen last on this device; Yours by default. */
export function savedPlaylistFilter(): PlaylistFilter {
	try {
		return localStorage.getItem(KEY) === 'saved' ? 'saved' : 'yours';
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
