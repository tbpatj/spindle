import { redirect } from '@sveltejs/kit';
import { getMe } from '#lib/spotify/library.ts';
import { RateLimitError } from '#lib/spotify/rate-limit.svelte.ts';
import { AuthError } from '#lib/spotify/token.ts';
import type { User } from '#lib/spotify/types.ts';
import type { LayoutLoad } from './$types';

const ME_KEY = 'spindle:me';

export const load: LayoutLoad = async () => {
	try {
		const me = await getMe();
		try {
			localStorage.setItem(ME_KEY, JSON.stringify(me));
		} catch {
			// Best-effort.
		}
		return { me };
	} catch (e) {
		if (e instanceof AuthError) redirect(307, '/login');
		// Rate limited: keep the app usable with the last known profile.
		const cached = e instanceof RateLimitError ? lastMe() : null;
		if (cached) return { me: cached };
		throw e;
	}
};

function lastMe(): User | null {
	try {
		const me = JSON.parse(localStorage.getItem(ME_KEY) ?? 'null');
		return me?.id ? me : null;
	} catch {
		return null;
	}
}
