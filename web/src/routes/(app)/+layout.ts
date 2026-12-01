import { redirect } from '@sveltejs/kit';
import {
	accountVerified,
	clearAccountData,
	keptAccountId,
	ME_KEY,
	ME_RETRY_KEY
} from '#lib/library/device-data.ts';
import { ApiError } from '#lib/spotify/client.ts';
import { getMe } from '#lib/spotify/library.ts';
import { AuthError, getToken } from '#lib/spotify/token.ts';
import type { User } from '#lib/spotify/types.ts';
import type { LayoutLoad } from './$types';

/**
 * The profile is fetched once, after login, and kept on the device for good.
 * Spotify gives GET /me its own small quota (429 QUOTA_EXCEEDED while other
 * endpoints still work), and the profile barely changes. To refresh it, log
 * out and delete the saved data (the profile is kept with the rest otherwise).
 * ME_RETRY_KEY: after /me is refused, don't ask again before this time (epoch ms).
 */
const ME_RETRY_MS = 6 * 60 * 60_000;
const BLANK: User = { id: '', name: '', images: [] };

export const load: LayoutLoad = async () => {
	try {
		// Checks the session with our server (no Spotify quota involved).
		await getToken();
		void verifyKeptAccount();
		const saved = savedMe();
		if (saved) return { me: saved };
		// /me was refused recently: don't spend more of its quota yet.
		if (Date.now() < Number(read(ME_RETRY_KEY) ?? 0)) return { me: BLANK };
		try {
			const me = await getMe();
			saveMe(me);
			return { me };
		} catch (e) {
			if (e instanceof AuthError) throw e;
			// Rate limited (or offline): don't block the app on the profile. Use a
			// blank one for now; a launch after the wait fetches the real one.
			if (e instanceof ApiError && e.status === 429) {
				write(ME_RETRY_KEY, String(Date.now() + ME_RETRY_MS));
			}
			return { me: BLANK };
		}
	} catch (e) {
		if (e instanceof AuthError) redirect(307, '/login');
		throw e;
	}
};

/**
 * Data kept from a previous sign-in is used right away. In the background,
 * check once that this is the same account (one GET /me); if it isn't, delete
 * the kept data and start over. A rate-limited check is retried next launch.
 */
let verifying = false;
async function verifyKeptAccount() {
	const keptId = keptAccountId();
	if (keptId === null || verifying) return;
	if (!keptId) return accountVerified(); // nothing to compare against
	verifying = true;
	try {
		const me = await getMe();
		if (me.id === keptId) {
			saveMe(me);
			accountVerified();
			return;
		}
		await clearAccountData();
		saveMe(me);
		location.reload();
	} catch {
		// Offline or rate limited: keep the data and check next launch.
	} finally {
		verifying = false;
	}
}

function savedMe(): User | null {
	try {
		const me = JSON.parse(read(ME_KEY) ?? 'null');
		return me?.id ? me : null;
	} catch {
		return null;
	}
}

function saveMe(me: User) {
	write(ME_KEY, JSON.stringify(me));
	try {
		localStorage.removeItem(ME_RETRY_KEY);
	} catch {
		// No storage.
	}
}

function read(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function write(key: string, value: string) {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Not saved: the next launch asks again.
	}
}
