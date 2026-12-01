<!--
  @component
  Podcast "cover art": a rounded rectangle in the show's ambience color (the
  same name hash and color math as vinyl labels and artist banners), lit like
  the banner, with a mic glyph. `titled` sets the show name on it for cards;
  rows leave it off. Podcasts use this instead of a vinyl.

  `progress` rings the mic: a dot for an episode not started yet, a filling
  arc for one in progress. `finished` adds a green check badge (episode rows).
-->
<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Mic from '@lucide/svelte/icons/mic';
	import { ambienceVars } from '#lib/color/ambience.ts';
	import type { ShowProgress } from '#lib/library/latest-episodes.svelte.ts';

	interface Props {
		name: string;
		/** CSS width; height follows from the square aspect. */
		size?: string;
		titled?: boolean;
		active?: boolean;
		progress?: ShowProgress;
		finished?: boolean;
	}

	let {
		name,
		size = '100%',
		titled = false,
		active = false,
		progress = null,
		finished = false
	}: Props = $props();

	const ringed = $derived(progress?.state === 'new' || progress?.state === 'started');
	const fraction = $derived(progress?.state === 'started' ? progress.fraction : 0);
</script>

<span
	class={[
		'cover ambience relative flex shrink-0 flex-col justify-between overflow-hidden rounded-card',
		active && 'ring-2 ring-primary'
	]}
	style="{ambienceVars(name)};--size:{size}"
	aria-hidden="true"
>
	<span class="relative z-10 m-[5cqi] grid size-[30cqi] place-items-center">
		{#if ringed}
			<svg viewBox="0 0 36 36" class="absolute inset-0 size-full -rotate-90">
				<circle
					cx="18"
					cy="18"
					r="16"
					fill="none"
					stroke="rgb(255 255 255 / 0.28)"
					stroke-width="3"
				/>
				{#if fraction > 0}
					<circle
						cx="18"
						cy="18"
						r="16"
						fill="none"
						stroke="var(--primary)"
						stroke-width="3"
						stroke-linecap="round"
						pathLength="100"
						stroke-dasharray="{Math.max(4, fraction * 100)} 100"
					/>
				{/if}
			</svg>
		{/if}
		<Mic class={['text-white/85', ringed ? 'size-[56%]' : 'size-[74%]']} strokeWidth={2.25} />
		{#if progress?.state === 'new'}
			<span
				class="absolute top-[-4%] right-[-4%] size-[30%] rounded-full bg-primary shadow-[0_0_0_2px_rgb(0_0_0/0.35)]"
			></span>
		{/if}
	</span>
	{#if titled}
		<span class="title relative z-10 line-clamp-3 font-extrabold text-white">{name}</span>
	{/if}
	{#if finished}
		<span
			class="absolute right-[6%] bottom-[6%] z-10 grid size-[34%] place-items-center rounded-full bg-success text-black shadow-md shadow-black/30"
		>
			<Check class="size-[70%]" strokeWidth={3.5} />
		</span>
	{/if}
</span>

<style>
	.cover {
		width: var(--size);
		aspect-ratio: 1;
		/* Keep it square inside stretching flex rows. */
		align-self: center;
		container-type: inline-size;
		background:
			radial-gradient(110% 80% at 10% 0%, rgb(255 255 255 / 0.22), transparent 60%),
			radial-gradient(
				90% 90% at 100% 20%,
				oklch(from var(--amb) l c calc(h + 35)),
				transparent 70%
			),
			linear-gradient(165deg, var(--amb) 0%, var(--amb-deep) 85%);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
	}

	/* Darken the bottom so the title reads on any hue. */
	.cover::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to bottom, transparent 45%, rgb(0 0 0 / 0.4));
	}

	.title {
		margin: 0 8cqi 8cqi;
		font-size: 11.5cqi;
		line-height: 1.02;
		letter-spacing: -0.02em;
		text-shadow: 0 1px 10px rgb(0 0 0 / 0.3);
	}
</style>
