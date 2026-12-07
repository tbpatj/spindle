/**
 * Playlists added by link (Home → Playlists → Add playlist → From link).
 * For playlists the Web API won't list for this app, such as Spotify's own
 * mixes. Only the ID, a name and a sleeve color are kept, on this device:
 * tapping one plays `spotify:playlist:<id>`, so it is always the playlist as
 * it is now on Spotify, never a stored copy of its songs.
 */
import { SLEEVE_TONES } from '#lib/color/ambience.ts';

export interface LinkPin {
	id: string;
	name: string;
	/** Position in the theme's hue band (see SLEEVE_TONES); null = from the name. */
	tone: number | null;
}

export const LINK_PINS_KEY = 'spindle:link-pins';

export function pinUri(pin: LinkPin): string {
	return `spotify:playlist:${pin.id}`;
}

/**
 * The playlist ID in a share link (`open.spotify.com/playlist/<id>?si=…`,
 * also `/intl-xx/playlist/…` and `/embed/playlist/…`) or a
 * `spotify:playlist:<id>` URI. Null when it isn't one.
 */
export function parsePlaylistLink(text: string): string | null {
	const s = text.trim();
	const uri = /^spotify:playlist:([0-9A-Za-z]{22})$/.exec(s);
	if (uri) return uri[1];
	try {
		const url = new URL(s);
		if (url.hostname !== 'open.spotify.com') return null;
		return /\/playlist\/([0-9A-Za-z]{22})(?:\/|$)/.exec(url.pathname)?.[1] ?? null;
	} catch {
		return null;
	}
}

/** The playlist's title from Spotify's public embed info, via Spindle's server. */
export async function lookupPlaylistName(id: string): Promise<string | null> {
	try {
		const res = await fetch(`/api/oembed/playlist?id=${encodeURIComponent(id)}`);
		if (!res.ok) return null;
		const body: { title?: string } = await res.json();
		return body.title?.trim() || null;
	} catch {
		return null;
	}
}

class LinkPins {
	items = $state<LinkPin[]>(read());

	has(id: string): boolean {
		return this.items.some((p) => p.id === id);
	}

	/** Add, or update the one with the same ID. Newest first. */
	save(pin: LinkPin) {
		this.items = [pin, ...this.items.filter((p) => p.id !== pin.id)];
		this.#write();
	}

	remove(id: string) {
		this.items = this.items.filter((p) => p.id !== id);
		this.#write();
	}

	/** Forget every pin (account data deleted). */
	clear() {
		this.items = [];
		try {
			localStorage.removeItem(LINK_PINS_KEY);
		} catch {
			// No storage.
		}
	}

	#write() {
		try {
			localStorage.setItem(LINK_PINS_KEY, JSON.stringify(this.items));
		} catch {
			// Kept for this visit only.
		}
	}
}

function read(): LinkPin[] {
	try {
		const saved = JSON.parse(localStorage.getItem(LINK_PINS_KEY) ?? '[]');
		if (!Array.isArray(saved)) return [];
		return saved.filter(
			(p): p is LinkPin =>
				typeof p?.id === 'string' &&
				typeof p.name === 'string' &&
				(p.tone === null || SLEEVE_TONES.includes(p.tone))
		);
	} catch {
		return [];
	}
}

export const linkPins = new LinkPins();
