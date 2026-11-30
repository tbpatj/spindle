// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		interface Error {
			message: string;
			/** Spotify refused it for now (429): the error page toasts and goes back. */
			rateLimited?: boolean;
		}
		interface PageState {
			/** Full-screen player is open (shallow route, closes on back). */
			nowPlaying?: boolean;
		}
	}
}

export {};
