import type { HandleClientError } from '@sveltejs/kit/hooks';
import { ApiError } from '#lib/spotify/client.ts';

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
	return { message };
};

function describe(error: unknown): string {
	if (error instanceof ApiError) return `Spotify ${error.status}: ${error.message}`;
	if (error instanceof Error) return `${error.name}: ${error.message}`;
	return String(error);
}

/** Best-effort: the server logs it as `client error` (see `fly logs`). */
function report(body: Record<string, unknown>): void {
	try {
		const data = JSON.stringify({ ...body, ua: navigator.userAgent }).slice(0, 4000);
		void fetch('/api/client-error', { method: 'POST', body: data, keepalive: true }).catch(
			() => {}
		);
	} catch {
		// Reporting is best-effort.
	}
}
