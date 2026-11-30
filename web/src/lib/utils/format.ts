/** 215000 -> "3:35" */
export function clockTime(ms: number): string {
	const total = Math.max(0, Math.floor(ms / 1000));
	const m = Math.floor(total / 60);
	const s = total % 60;
	return `${m}:${s.toString().padStart(2, '0')}`;
}

/** 10140000 -> "2h 49m", 2700000 -> "45 min" */
export function longDuration(ms: number): string {
	const mins = Math.round(ms / 60000);
	if (mins < 60) return `${mins} min`;
	return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function plural(n: number, word: string): string {
	return `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
}

export function artistNames(artists: { name: string }[]): string {
	return artists.map((a) => a.name).join(', ');
}

/** Smallest image that is at least `min` px wide (falls back to the largest). */
export function pickImage(images: { url: string; width: number | null }[], min = 64) {
	if (!images.length) return undefined;
	const sorted = [...images].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
	return (sorted.find((i) => (i.width ?? 0) >= min) ?? sorted[sorted.length - 1]).url;
}

/** "2026-11-03" -> "Nov 3" this year, "Nov 3, 2025" otherwise. "2019" stays "2019". */
export function shortDate(iso: string): string {
	if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso;
	const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
	const sameYear = d.getFullYear() === new Date().getFullYear();
	return d.toLocaleDateString(undefined, {
		month: 'short',
		day: 'numeric',
		...(sameYear ? {} : { year: 'numeric' })
	});
}
