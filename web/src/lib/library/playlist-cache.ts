/**
 * Tracks of the user's own (and collaborative) playlists, saved on the device.
 * Spotify changes a playlist's `snapshot_id` on every edit, so a saved copy
 * is used only while it matches: unchanged playlists cost no track requests.
 * Other playlists (and albums) are always fetched fresh and never saved.
 */
import type { PlaylistSummary, Track } from '#lib/spotify/types.ts';
import { idbDelete, idbGet, idbKeys, idbSet } from '#lib/utils/idb.ts';

const VERSION = 1;
const PREFIX = 'playlist:';

interface SavedPlaylist {
	v: number;
	snapshotId: string;
	total: number;
	tracks: Track[];
}

/** Saved tracks for `p`, or null when missing or out of date. */
export async function savedTracks(
	p: PlaylistSummary
): Promise<{ tracks: Track[]; total: number } | null> {
	if (!p.snapshotId) return null;
	const s = await idbGet<SavedPlaylist>(PREFIX + p.id);
	if (s?.v !== VERSION || s.snapshotId !== p.snapshotId || !Array.isArray(s.tracks)) return null;
	return { tracks: s.tracks, total: s.total };
}

export function saveTracks(p: PlaylistSummary, tracks: Track[], total: number): Promise<void> {
	if (!p.snapshotId) return Promise.resolve();
	const value: SavedPlaylist = { v: VERSION, snapshotId: p.snapshotId, total, tracks };
	return idbSet(PREFIX + p.id, value);
}

/** Drop one playlist's saved tracks (after the app changes it). */
export function forgetTracks(id: string): Promise<void> {
	return idbDelete(PREFIX + id);
}

/** Forget every saved playlist (on logout). */
export async function clearSavedPlaylists(): Promise<void> {
	const keys = (await idbKeys()).filter((k) => k.startsWith(PREFIX));
	await Promise.all(keys.map(idbDelete));
}
