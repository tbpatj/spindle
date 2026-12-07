/**
 * Everything Spindle saves on the device for the signed-in account: the
 * profile and playlists added by link (localStorage) and the saved collections, liked songs and playlist
 * tracks (IndexedDB). Logging out asks whether to delete it.
 *
 * Kept data is reused as-is on the next sign-in: nothing is refetched.
 * Because someone else could sign in on the same device, logging out with
 * the data kept leaves a marker, and the next sign-in checks the account
 * once (see verifyKeptAccount) and deletes the data if it isn't the same.
 * Theme and the audio/video choice are device settings and always stay.
 */
import { linkPins } from './link-pins.svelte';
import { clearSavedPlaylists } from './playlist-cache';
import { OWNER_GUESS_KEY } from './owner';
import { clearSavedCollections } from './saved-collection.svelte';

export const ME_KEY = 'spindle:me';
export const ME_RETRY_KEY = 'spindle:me-retry';
/** Set when logging out keeps the data: the next sign-in must check the account. */
const VERIFY_KEY = 'spindle:verify-account';

const ACCOUNT_KEYS = [ME_KEY, ME_RETRY_KEY, OWNER_GUESS_KEY, VERIFY_KEY];

export async function clearAccountData(): Promise<void> {
	for (const key of ACCOUNT_KEYS) remove(key);
	linkPins.clear();
	await Promise.all([clearSavedCollections(), clearSavedPlaylists()]);
}

/** Logging out with the data kept: check the account on the next sign-in. */
export function markKeptForVerify() {
	try {
		localStorage.setItem(VERIFY_KEY, '1');
	} catch {
		// No storage: then nothing was saved to keep either.
	}
}

/** The account the kept data belongs to, if a check is still owed. */
export function keptAccountId(): string | null {
	try {
		if (!localStorage.getItem(VERIFY_KEY)) return null;
		const me = JSON.parse(localStorage.getItem(ME_KEY) ?? 'null');
		return me?.id || localStorage.getItem(OWNER_GUESS_KEY) || '';
	} catch {
		return null;
	}
}

export function accountVerified() {
	remove(VERIFY_KEY);
}

function remove(key: string) {
	try {
		localStorage.removeItem(key);
	} catch {
		// No storage.
	}
}
