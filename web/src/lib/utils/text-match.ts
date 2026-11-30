/**
 * Accent- and case-insensitive word matching for filtering lists in the app
 * (Liked Songs, playlists, the playlist picker). Each item's searchable text
 * is built once and cached, so typing doesn't redo it for every row.
 */
import type { Track } from '#lib/spotify/types.ts';

/** "Beyoncé" -> "beyonce" */
export function fold(s: string): string {
	return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** The query's words, folded. Empty when there's nothing to filter by. */
export function queryWords(query: string): string[] {
	return fold(query).split(/\s+/).filter(Boolean);
}

/**
 * Keep the items whose text contains every word. `text` gives an item's
 * searchable text; it's computed once per item (cached by object identity).
 */
export function filterByWords<T extends object>(
	items: T[],
	words: string[],
	text: (item: T) => string
): T[] {
	if (!words.length) return items;
	return items.filter((item) => {
		const haystack = cached(item, text);
		return words.every((w) => haystack.includes(w));
	});
}

const cache = new WeakMap<object, string>();

function cached<T extends object>(item: T, text: (item: T) => string): string {
	let value = cache.get(item);
	if (value === undefined) {
		value = fold(text(item));
		cache.set(item, value);
	}
	return value;
}

/** A song's searchable text: title, album and artists. */
export function trackText(t: Track): string {
	return [t.name, t.album.name, ...t.artists.map((a) => a.name)].join(' ');
}
