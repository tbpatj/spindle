<!--
  @component
  Heart toggle bound to the shared liked store.
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import { liked } from '#lib/library/liked.svelte.ts';
	import { toasts } from '#lib/utils/toast.svelte.ts';
	import IconButton from './IconButton.svelte';

	let { uri, size = 'md' }: { uri: string; size?: 'sm' | 'md' | 'lg' } = $props();

	const isLiked = $derived(liked.get(uri) ?? false);

	async function toggle(e: MouseEvent) {
		e.stopPropagation();
		try {
			await liked.toggle(uri);
			toasts.show(isLiked ? 'Added to Liked Songs' : 'Removed from Liked Songs');
		} catch (err) {
			toasts.error(err);
		}
	}
</script>

<IconButton
	icon={Heart}
	label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
	{size}
	filled={isLiked}
	class={isLiked ? 'text-primary!' : 'text-muted!'}
	onclick={toggle}
/>
