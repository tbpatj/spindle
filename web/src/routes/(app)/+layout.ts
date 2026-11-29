import { redirect } from '@sveltejs/kit';
import { getMe } from '#lib/spotify/library.ts';
import { AuthError, getToken } from '#lib/spotify/token.ts';
import type { User } from '#lib/spotify/types.ts';
import type { LayoutLoad } from './$types';

/**
 * The profile is fetched once, after login, and kept on the device for good.
 * Spotify gives GET /me its own small quota (429 QUOTA_EXCEEDED while other
 * endpoints still work), and the profile barely changes. To refresh it, log
 * out and back in: logout() deletes the saved copy.
 */
const ME_KEY = 'spindle:me';

export const load: LayoutLoad = async () => {
	try {
		// Checks the session with our server (no Spotify quota involved).
		await getToken();
		const saved = savedMe();
		if (saved) return { me: saved };
		const me = await getMe();
		saveMe(me);
		return { me };
	} catch (e) {
		if (e instanceof AuthError) redirect(307, '/login');
		throw e;
	}
};

function savedMe(): User | null {
	try {
		const me = JSON.parse(localStorage.getItem(ME_KEY) ?? 'null');
		return me?.id ? me : null;
	} catch {
		return null;
	}
}

function saveMe(me: User) {
	try {
		localStorage.setItem(ME_KEY, JSON.stringify(me));
	} catch {
		// Not saved: the next launch fetches it again.
	}
}
