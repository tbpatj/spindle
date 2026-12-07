/**
 * Per-song "ambience" colors without touching the cover art.
 *
 * 1. Hash the song name (FNV-1a, 32-bit) and write it as hex.
 * 2. Take the last 6 hex digits as an RGB color — stable and unique-ish per song.
 * 3. Color math: convert that RGB to OKLab, read its hue and lightness, and
 *    fold the full 360° hue wheel into a narrow band around the theme hue.
 *    The band position (`t`) and a small lightness lift are handed to CSS,
 *    which builds the final OKLCH color from the active theme's tokens.
 */

export interface Ambience {
	hex: string; // raw color from the hash, before theming
	t: number; // -1..1 position in the theme's hue band
	lift: number; // lightness nudge, -0.08..0.08
}

const cache = new Map<string, Ambience>();

export function fnv1a(text: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return hash >>> 0;
}

export function ambienceOf(name: string): Ambience {
	const hit = cache.get(name);
	if (hit) return hit;

	const hex = fnv1a(name.trim().toLowerCase()).toString(16).padStart(8, '0').slice(-6);
	const { l, hue } = oklabOf(hex);
	const result: Ambience = {
		hex: `#${hex}`,
		t: round((hue / 360) * 2 - 1),
		lift: round((Math.min(Math.max(l, 0.2), 0.9) - 0.55) * 0.23)
	};
	cache.set(name, result);
	return result;
}

/**
 * Sleeve colors a user can pick: evenly spaced positions across the theme's
 * hue band, so every choice fits whichever theme is active.
 */
export const SLEEVE_TONES = [-1, -0.6, -0.2, 0.2, 0.6, 1];

/**
 * Inline style for an element with the `ambience` class. `tone` (one of
 * SLEEVE_TONES) overrides the color hashed from the name.
 */
export function ambienceVars(name: string | undefined | null, tone?: number | null): string {
	if (tone != null) return `--amb-t:${tone};--amb-lift:0`;
	if (!name) return '';
	const { t, lift } = ambienceOf(name);
	return `--amb-t:${t};--amb-lift:${lift}`;
}

function oklabOf(hex: string): { l: number; hue: number } {
	const [r, g, b] = [0, 2, 4].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
	const lc = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const mc = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const sc = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const l = 0.2104542553 * lc + 0.793617785 * mc - 0.0040720468 * sc;
	const a = 1.9779984951 * lc - 2.428592205 * mc + 0.4505937099 * sc;
	const bb = 0.0259040371 * lc + 0.7827717662 * mc - 0.808675766 * sc;
	const hue = (Math.atan2(bb, a) * 180) / Math.PI;
	return { l, hue: (hue + 360) % 360 };
}

function linear(c: number): number {
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function round(n: number): number {
	return Math.round(n * 1000) / 1000;
}
