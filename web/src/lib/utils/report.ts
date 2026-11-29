import { ApiError } from '#lib/spotify/client.ts';

/** Human-readable cause, e.g. "Spotify 400: Invalid limit". */
export function describe(error: unknown): string {
	if (error instanceof ApiError) return `Spotify ${error.status}: ${error.message}`;
	if (error instanceof Error) return `${error.name}: ${error.message}`;
	return String(error);
}

/** Best-effort: the server logs it as `client error` (see `fly logs`). */
export function report(body: Record<string, unknown>): void {
	try {
		const data = JSON.stringify({ ...body, ua: navigator.userAgent }).slice(0, 4000);
		void fetch('/api/client-error', { method: 'POST', body: data, keepalive: true }).catch(
			() => {}
		);
	} catch {
		// Reporting is best-effort.
	}
}

/** Report a failure that the UI handles itself (it shows a message, not the error page). */
export function reportHandled(where: string, error: unknown): string {
	const message = describe(error);
	console.warn('[spindle]', where, error);
	report({ kind: 'handled', where, path: location.pathname, message });
	return message;
}
