import { cubicInOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

/**
 * Rolls a record in from (or out to) the side, rotating as it travels like a
 * wheel. dir 1 = enter from the right / exit to the left; -1 the reverse.
 */
export function roll(_node: Element, { dir = 1, duration = 650 } = {}): TransitionConfig {
	return {
		duration,
		easing: cubicInOut,
		css: (t) => {
			const u = 1 - t;
			// distance / circumference ≈ 1.1 / π turns -> ~126° per 110% travelled
			return `transform: translateX(${u * dir * 110}%) rotate(${u * dir * 126}deg); opacity:${0.4 + t * 0.6}`;
		}
	};
}
