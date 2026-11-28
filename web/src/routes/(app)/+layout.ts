import { redirect } from '@sveltejs/kit';
import { getMe } from '#lib/spotify/library.ts';
import { AuthError } from '#lib/spotify/token.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async () => {
	try {
		return { me: await getMe() };
	} catch (e) {
		if (e instanceof AuthError) redirect(307, '/login');
		throw e;
	}
};
