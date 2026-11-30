import type { Attachment } from 'svelte/attachments';

/** `{@attach inView(load)}` — calls `cb` whenever the element scrolls into view. */
export function inView(cb: () => void, rootMargin = '600px'): Attachment<HTMLElement> {
	return (node) => {
		const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && cb(), {
			rootMargin
		});
		io.observe(node);
		return () => io.disconnect();
	};
}

/**
 * `{@attach fitText({ max: 1.9, min: 1.15 })}` — shrink a single line of text
 * to fit its width instead of cutting it off: the largest font size between
 * `max` and `min` (in `unit`, rem by default) that fits. Only at `min` does
 * the element's own ellipsis take over. Refits when the text or width changes.
 * The element should be `white-space: nowrap; overflow: hidden`.
 */
export function fitText({
	max,
	min,
	unit = 'rem'
}: {
	max: number;
	min: number;
	unit?: 'rem' | 'cqi' | 'px';
}): Attachment<HTMLElement> {
	return (node) => {
		const fits = () => node.scrollWidth <= node.clientWidth + 0.5;
		const fit = () => {
			node.style.fontSize = `${max}${unit}`;
			if (fits() || !node.clientWidth) return;
			let lo = min;
			let hi = max;
			for (let i = 0; i < 8; i++) {
				const mid = (lo + hi) / 2;
				node.style.fontSize = `${mid}${unit}`;
				if (fits()) lo = mid;
				else hi = mid;
			}
			node.style.fontSize = `${lo}${unit}`;
		};
		fit();
		const resize = new ResizeObserver(fit);
		resize.observe(node);
		const text = new MutationObserver(fit);
		text.observe(node, { childList: true, characterData: true, subtree: true });
		return () => {
			resize.disconnect();
			text.disconnect();
			node.style.fontSize = '';
		};
	};
}
