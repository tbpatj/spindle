<!--
  @component
  Artist profile placeholder: a round, softly lit disc in the artist's ambience
  color (the same hash as their vinyl labels) with a monogram. Optional heart
  badge for "Liked songs by this artist".
-->
<script lang="ts">
	import Heart from '@lucide/svelte/icons/heart';
	import { ambienceVars } from '#lib/color/ambience.ts';

	let {
		name,
		size = '3.25rem',
		liked = false
	}: { name: string; size?: string; liked?: boolean } = $props();

	const initials = $derived(
		name
			.split(/\s+/)
			.filter((w) => /\p{L}|\p{N}/u.test(w[0] ?? ''))
			.slice(0, 2)
			.map((w) => w[0].toUpperCase())
			.join('') || '♪'
	);
</script>

<span
	class="avatar ambience relative grid shrink-0 place-items-center rounded-full"
	style="{ambienceVars(name)};--size:{size}"
	aria-hidden="true"
>
	<span class="monogram">{initials}</span>
	{#if liked}
		<span class="badge absolute grid place-items-center rounded-full bg-bg">
			<Heart class="size-[62%] text-primary" fill="currentColor" strokeWidth={0} />
		</span>
	{/if}
</span>

<style>
	.avatar {
		width: var(--size);
		aspect-ratio: 1;
		container-type: inline-size;
		background:
			radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.32), transparent 55%),
			radial-gradient(circle at 70% 85%, var(--amb-deep), transparent 70%), var(--amb);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.12),
			inset 0 -6cqi 14cqi rgb(0 0 0 / 0.25),
			0 2cqi 8cqi rgb(0 0 0 / 0.35);
	}

	.monogram {
		font-size: 36cqi;
		font-weight: 700;
		letter-spacing: 0.04em;
		color: rgb(0 0 0 / 0.55);
		text-shadow: 0 1px 0 rgb(255 255 255 / 0.18);
	}

	.badge {
		right: -4%;
		bottom: -4%;
		width: 40%;
		aspect-ratio: 1;
	}
</style>
