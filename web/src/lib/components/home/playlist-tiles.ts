/**
 * What the playlist grid and shelf draw: Spotify playlists and playlists
 * added by link, as one list. A tile either opens its playlist (`href`) or,
 * when Spindle can't list its songs (made by Spotify, or added by link),
 * plays it on tap.
 */
import { pinUri, type LinkPin } from '#lib/library/link-pins.svelte.ts';
import { isSpotifyOwned } from '#lib/library/owner.ts';
import type { PlaylistSummary } from '#lib/spotify/types.ts';
import { plural } from '#lib/utils/format.ts';

export interface PlaylistTile {
	id: string;
	uri: string;
	title: string;
	subtitle: string;
	tone: number | null;
	/** Opens the playlist; absent for tiles that play on tap. */
	href?: string;
}

/** Links first (newest first), then the playlists; a link already in the list is skipped. */
export function playlistTiles(playlists: PlaylistSummary[], pins: LinkPin[] = []): PlaylistTile[] {
	const listed = new Set(playlists.map((p) => p.id));
	return [
		...pins
			.filter((pin) => !listed.has(pin.id))
			.map((pin) => ({
				id: pin.id,
				uri: pinUri(pin),
				title: pin.name,
				subtitle: 'Added by link · tap to play',
				tone: pin.tone
			})),
		...playlists.map((p) =>
			isSpotifyOwned(p)
				? {
						id: p.id,
						uri: p.uri,
						title: p.name,
						subtitle: 'By Spotify · tap to play',
						tone: null
					}
				: {
						id: p.id,
						uri: p.uri,
						title: p.name,
						subtitle: plural(p.total, 'song'),
						tone: null,
						href: `/playlist/${p.id}`
					}
		)
	];
}
