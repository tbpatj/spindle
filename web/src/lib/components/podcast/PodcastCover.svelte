<!--
  @component
  Podcast "cover art": a rounded rectangle in the show's ambience color (the
  same name hash and color math as vinyl labels and artist banners), lit like
  the banner, with a mic glyph. `titled` sets the show name on it for cards;
  rows leave it off. Podcasts use this instead of a vinyl.
-->
<script lang="ts">
	import Mic from '@lucide/svelte/icons/mic';
	import { ambienceVars } from '#lib/color/ambience.ts';

	interface Props {
		name: string;
		/** CSS width; height follows from the square aspect. */
		size?: string;
		titled?: boolean;
		active?: boolean;
	}

	let { name, size = '100%', titled = false, active = false }: Props = $props();
</script>

<span
	class={[
		'cover ambience relative flex shrink-0 flex-col justify-between overflow-hidden rounded-card',
		active && 'ring-2 ring-primary'
	]}
	style="{ambienceVars(name)};--size:{size}"
	aria-hidden="true"
>
	<Mic class="relative z-10 m-[8cqi] size-[22cqi] text-white/85" strokeWidth={2.25} />
	{#if titled}
		<span class="title relative z-10 line-clamp-3 font-extrabold text-white">{name}</span>
	{/if}
</span>

<style>
	.cover {
		width: var(--size);
		aspect-ratio: 1;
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
