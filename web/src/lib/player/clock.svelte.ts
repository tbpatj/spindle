import { createSubscriber } from 'svelte/reactivity';

/**
 * A reactive `Date.now()` that only ticks while something is reading it
 * inside an effect/template. One shared interval for the whole app.
 */
class Clock {
	#value = Date.now();
	#subscribe = createSubscriber((update) => {
		const id = setInterval(() => {
			this.#value = Date.now();
			update();
		}, 250);
		return () => clearInterval(id);
	});

	get now(): number {
		this.#subscribe();
		return this.#value;
	}
}

export const clock = new Clock();
