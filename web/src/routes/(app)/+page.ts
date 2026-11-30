import type { PageLoad } from './$types';

/**
 * Home fetches nothing here: each view reads the account data saved on the
 * device (lib/library/account.ts) and downloads only what was never saved.
 * Pull to refresh fetches again. `?view=` keeps the chosen chip on Back.
 */
export const load: PageLoad = ({ url }) => ({ view: url.searchParams.get('view') });
