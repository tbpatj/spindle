// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface PageState {
			/** Full-screen player is open (shallow route, closes on back). */
			nowPlaying?: boolean;
		}
	}
}

export {};
