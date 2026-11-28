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
