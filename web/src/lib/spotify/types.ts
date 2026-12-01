/** App-level shapes. Raw Spotify responses are mapped into these by normalize.ts. */

export interface Image {
	url: string;
	width: number | null;
	height: number | null;
}

export interface ArtistRef {
	id: string;
	name: string;
	uri: string;
}

export interface AlbumRef {
	id: string;
	name: string;
	uri: string;
	images: Image[];
}

export interface Track {
	id: string;
	uri: string;
	name: string;
	artists: ArtistRef[];
	album: AlbumRef;
	durationMs: number;
	explicit: boolean;
}

export interface PlaylistSummary {
	id: string;
	uri: string;
	name: string;
	description: string;
	images: Image[];
	ownerName: string;
	ownerId: string;
	collaborative: boolean;
	/** Changes whenever the playlist is edited; '' when Spotify omits it. */
	snapshotId: string;
	total: number;
}

export interface Artist {
	id: string;
	uri: string;
	name: string;
	images: Image[];
}

/** A podcast. Spotify calls these "shows"; the publisher is free text, not an artist. */
export interface Show {
	id: string;
	uri: string;
	name: string;
	publisher: string;
	description: string;
	images: Image[];
	totalEpisodes: number;
}

/** A podcast episode: plays like a Track, plus what an episode row shows. */
export interface Episode extends Track {
	description: string;
	releaseDate: string;
	/** Where the user is in it. Missing without the user-read-playback-position scope. */
	resume?: Resume;
}

export interface Resume {
	fullyPlayed: boolean;
	positionMs: number;
}

export interface User {
	id: string;
	name: string;
	images: Image[];
}

export interface Page<T> {
	items: T[];
	total: number;
	offset: number;
	/** Raw items fetched, before filtering (offset math must use this). */
	fetched: number;
	next: string | null;
}

/** Where playback was started from: a Spotify context, or a plain list of tracks. */
export type PlaySource =
	{ kind: 'context'; uri: string; tracks: Track[] } | { kind: 'tracks'; tracks: Track[] };
