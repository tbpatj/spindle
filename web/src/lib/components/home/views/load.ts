import { onMount } from 'svelte';
import type { CollectionState } from '#lib/library/saved-collection.svelte.ts';

/**
 * Load saved collections when a view mounts: from memory or the device,
 * downloading only what has never been saved. Errors show in the view.
 */
export function loadOnMount(...collections: CollectionState[]) {
	onMount(() => {
		for (const c of collections) c.load().catch(() => {});
	});
}
