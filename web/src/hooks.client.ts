import type { HandleClientError } from '@sveltejs/kit/hooks';
import { ApiError } from '#lib/spotify/client.ts';
import { RateLimitError } from '#lib/spotify/rate-limit.svelte.ts';
import { describe, report } from '#lib/utils/report.ts';

/**
 * In production SvelteKit hides unexpected errors behind "Internal Error".
 * Spindle is a personal app, so surface the real cause on the error page and
 * forward it to the server log (visible in `fly logs`) to make debugging possible.
 */
export const handleError: HandleClientError = (caught) => {
	const path = caught.event.url.pathname;
	if (caught.kind !== 'unknown') {
		report({ kind: caught.kind, path, ...caught.error });
		return;
	}
	const message = describe(caught.error);
	console.error('[spindle]', path, caught.error);
	report({ kind: 'unknown', path, message });
	const err = caught.error;
	const rateLimited =
		err instanceof RateLimitError || (err instanceof ApiError && err.status === 429);
	return rateLimited ? { message: rateLimitText(err), rateLimited } : { message };
};

function rateLimitText(err: unknown): string {
	return err instanceof RateLimitError
		? err.message
		: 'Spotify is limiting requests right now. Try again in a little while.';
}
