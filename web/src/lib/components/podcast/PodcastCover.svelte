<!--
  @component
  Podcast "cover art": a rounded rectangle in the show's ambience color (the
  same name hash and color math as vinyl labels and artist banners), lit like
  the banner, with a mic glyph. `titled` sets the show name on it for cards
  (mic in the top-left); without it (rows) the mic sits large in the middle.
  Podcasts use this instead of a vinyl.

  Cards: `progress` rings the mic, a dot for a new latest episode, a filling
  arc for one in progress. Episode rows: a bottom-right badge, either
  `played` (0–1, a progress ring) or `finished` (green check), same size.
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
		/** 0–1 through an episode; shows the progress badge when above 0. */
		played?: number;
		finished?: boolean;
	}

	let {
		name,
		size = '100%',
		titled = false,
		active = false,
		progress = null,
		played = 0,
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
	<span
		class={[
			'relative z-10 grid place-items-center',
			titled ? 'm-[5cqi] size-[30cqi]' : 'm-auto size-[58cqi]'
		]}
	>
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
		<span class="badge grid place-items-center bg-success text-black">
			<Check class="size-[70%]" strokeWidth={3.5} />
		</span>
	{:else if played > 0}
		<span class="badge bg-black/60">
			<svg viewBox="0 0 36 36" class="size-full -rotate-90">
				<circle
					cx="18"
					cy="18"
					r="13"
					fill="none"
					stroke="rgb(255 255 255 / 0.25)"
					stroke-width="6"
				/>
				<circle
					cx="18"
					cy="18"
					r="13"
					fill="none"
					stroke="var(--primary)"
					stroke-width="6"
					stroke-linecap="round"
					pathLength="100"
					stroke-dasharray="{Math.max(6, Math.min(1, played) * 100)} 100"
				/>
			</svg>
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
		/*
		 * One background stack, top layer first. The bottom darkening (so the
		 * title reads on any hue) is part of it rather than a separate overlay:
		 * at fractional sizes (164.5px in a two-column grid) an overlay and the
		 * box can round to different edges and leave a light seam.
		 */
		background:
			linear-gradient(to bottom, transparent 45%, rgb(0 0 0 / 0.4)),
			radial-gradient(110% 80% at 10% 0%, rgb(255 255 255 / 0.22), transparent 60%),
			radial-gradient(
				90% 90% at 100% 20%,
				oklch(from var(--amb) l c calc(h + 35)),
				transparent 70%
			),
			linear-gradient(165deg, var(--amb) 0%, var(--amb-deep) 85%);
		/*
		 * Top highlight only. A full 1px white ring read as a pale bar across
		 * the dark bottom, smeared over two device pixels on half-pixel edges.
		 */
		box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.12);
	}

	/* Bottom-right status badge on episode covers: finished or progress. */
	.badge {
		position: absolute;
		right: 6%;
		bottom: 6%;
		z-index: 10;
		width: 34%;
		aspect-ratio: 1;
		border-radius: 9999px;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.3);
	}

	.title {
		margin: 0 8cqi 8cqi;
		font-size: 11.5cqi;
		line-height: 1.02;
		letter-spacing: -0.02em;
		text-shadow: 0 1px 10px rgb(0 0 0 / 0.3);
	}
</style>
