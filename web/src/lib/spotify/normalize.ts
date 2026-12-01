/**
 * Maps raw Spotify JSON into app types. Tolerant of the February 2026 renames
 * (playlist `tracks` -> `items`, playlist item `track` -> `item`) so the app
 * works for both newer development-mode apps and older/extended-quota ones.
 */
import type { Artist, Episode, Image, Page, PlaylistSummary, Show, Track, User } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;

export function images(raw: Raw): Image[] {
	return Array.isArray(raw) ? raw.filter((i) => i?.url) : [];
}

export function track(raw: Raw): Track | null {
	if (!raw || raw.type === 'episode' || !raw.id || !raw.uri) return null;
	return {
		id: raw.id,
		uri: raw.uri,
		name: raw.name ?? 'Unknown',
		artists: (raw.artists ?? []).map((a: Raw) => ({ id: a.id, name: a.name, uri: a.uri })),
		album: {
			id: raw.album?.id ?? '',
			name: raw.album?.name ?? '',
			uri: raw.album?.uri ?? '',
			images: images(raw.album?.images)
		},
		durationMs: raw.duration_ms ?? 0,
		explicit: !!raw.explicit
	};
}

/**
 * A podcast episode in the app's Track shape, so the player, queue and rows
 * handle it like a song: the show stands in for both artist and album.
 * `show` is passed when the episode comes from a show's own episode list,
 * which omits it.
 */
export function episode(raw: Raw, show?: Show): Episode | null {
	if (!raw?.id || !raw.uri) return null;
	const s = raw.show ?? show;
	const showName = s?.name ?? '';
	return {
		id: raw.id,
		uri: raw.uri,
		name: raw.name ?? 'Unknown',
		artists: [{ id: '', name: s?.publisher || showName, uri: s?.uri ?? '' }],
		album: { id: s?.id ?? '', name: showName, uri: s?.uri ?? '', images: images(s?.images) },
		durationMs: raw.duration_ms ?? 0,
		explicit: !!raw.explicit,
		description: stripHtml(raw.description ?? ''),
		releaseDate: raw.release_date ?? '',
		resume: raw.resume_point
			? {
					fullyPlayed: !!raw.resume_point.fully_played,
					positionMs: raw.resume_point.resume_position_ms ?? 0
				}
			: undefined
	};
}

/** Whatever the player reports as current: a song or an episode. */
export function playable(raw: Raw): Track | null {
	return raw?.type === 'episode' ? episode(raw) : track(raw);
}

export function show(raw: Raw): Show | null {
	if (!raw?.id || !raw.uri) return null;
	return {
		id: raw.id,
		uri: raw.uri,
		name: raw.name ?? '',
		publisher: raw.publisher ?? '',
		description: stripHtml(raw.description ?? raw.html_description ?? ''),
		images: images(raw.images),
		totalEpisodes: raw.total_episodes ?? 0
	};
}

/** Saved shows wrap the show: { show, added_at }. */
export function wrappedShow(raw: Raw): Show | null {
	return show(raw?.show);
}

/** Playlist items and saved tracks wrap the track: { item | track, added_at }. */
export function wrappedTrack(raw: Raw): Track | null {
	return track(raw?.item ?? raw?.track);
}

export function playlist(raw: Raw): PlaylistSummary {
	const items = raw.items ?? raw.tracks;
	return {
		id: raw.id,
		uri: raw.uri,
		name: raw.name ?? '',
		description: stripHtml(raw.description ?? ''),
		images: images(raw.images),
		ownerName: raw.owner?.display_name ?? raw.owner?.id ?? '',
		ownerId: raw.owner?.id ?? '',
		collaborative: !!raw.collaborative,
		snapshotId: raw.snapshot_id ?? '',
		total: typeof items?.total === 'number' ? items.total : 0
	};
}

export function artist(raw: Raw): Artist {
	return { id: raw.id, uri: raw.uri, name: raw.name, images: images(raw.images) };
}

export function user(raw: Raw): User {
	return { id: raw.id, name: raw.display_name ?? raw.id, images: images(raw.images) };
}

export function page<T>(raw: Raw, map: (item: Raw) => T | null): Page<T> {
	return {
		items: (raw?.items ?? [])
			.filter((item: Raw) => item != null)
			.map(map)
			.filter((x: T | null): x is T => x !== null),
		total: raw?.total ?? 0,
		offset: raw?.offset ?? 0,
		fetched: raw?.items?.length ?? 0,
		next: raw?.next ?? null
	};
}

function stripHtml(s: string): string {
	return s
		.replace(/<[^>]*>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&#x27;|&#39;/g, "'")
		.replace(/&quot;/g, '"');
}
