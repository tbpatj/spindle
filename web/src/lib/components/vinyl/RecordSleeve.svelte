<!--
  @component
  A record sleeve: the cover for anything that holds songs (playlists,
  albums, Liked Songs). Songs are vinyl records; collections are the case
  they come in. No artwork: a layered gradient in the collection's ambience
  color (hashed from `seed`, like vinyl labels and the artist banner), the
  faint ring a record wears into its cover, and a cardboard edge.

  - `title` / `sub` print small on the sleeve (shown on bigger sleeves only).
  - `withRecord` puts the record inside (page headers only: it costs a vinyl
    render); then `playing` slides it out of the sleeve and spins it.
-->
<script lang="ts">
	import { ambienceVars } from '#lib/color/ambience.ts';
	import Vinyl from './Vinyl.svelte';

	interface Props {
		seed: string;
		size?: string;
		title?: string;
		sub?: string;
		withRecord?: boolean;
		playing?: boolean;
		class?: string;
		/** A chosen color (one of SLEEVE_TONES) instead of the one hashed from `seed`. */
		tone?: number | null;
	}

	let {
		seed,
		size = '3rem',
		title,
		sub,
		withRecord = false,
		playing = false,
		class: className = '',
		tone = null
	}: Props = $props();
</script>

<div
	class={['holder relative shrink-0', withRecord && playing && 'out', className]}
	style="--size:{size}"
	aria-hidden="true"
>
	{#if withRecord}
		<div class="record absolute inset-[3%]">
			<Vinyl {seed} size="100%" spinning={playing} label={title} sublabel={sub} />
		</div>
	{/if}
	<div class="sleeve ambience absolute inset-0 overflow-hidden" style={ambienceVars(seed, tone)}>
		<span class="absolute rounded-full ring"></span>
		{#if title}
			<span class="text title">{title}</span>
		{/if}
		{#if sub}
			<span class="text sub">{sub}</span>
		{/if}
	</div>
</div>

<style>
	.holder {
		width: var(--size);
		aspect-ratio: 1;
		container-type: inline-size;
	}

	.sleeve {
		border-radius: max(3px, 2.5cqi);
		background:
			radial-gradient(110% 85% at 12% 0%, rgb(255 255 255 / 0.24), transparent 60%),
			radial-gradient(
				90% 90% at 100% 25%,
				oklch(from var(--amb) l c calc(h + 35)),
				transparent 70%
			),
			linear-gradient(160deg, var(--amb) 0%, var(--amb-deep) 90%);
		box-shadow:
			inset 0 1px 0 rgb(255 255 255 / 0.22),
			inset 0 -1.5cqi 3cqi rgb(0 0 0 / 0.18),
			0 1.5cqi 5cqi rgb(0 0 0 / 0.4);
		transition: transform 600ms var(--ease-spring);
	}

	/* Cardboard sheen along the opening edge. */
	.sleeve::after {
		content: '';
		position: absolute;
		inset: 0 0 0 auto;
		width: 6%;
		background: linear-gradient(to left, rgb(0 0 0 / 0.18), transparent);
	}

	/* Ring wear: the record's outline rubbed into the cover. */
	.ring {
		inset: 7%;
		box-shadow:
			inset 0 0 0 0.6cqi rgb(255 255 255 / 0.1),
			0 0 0 0.6cqi rgb(0 0 0 / 0.06);
	}

	/* Centered on the ring (same inset both sides). */
	.text {
		position: absolute;
		left: 12%;
		right: 12%;
		text-align: center;
		color: rgb(255 255 255 / 0.92);
		text-shadow: 0 1px 6px rgb(0 0 0 / 0.25);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.title {
		top: 7%;
		font-size: 7.5cqi;
		font-weight: 800;
		letter-spacing: -0.01em;
	}
	.sub {
		bottom: 7%;
		font-size: 5cqi;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgb(255 255 255 / 0.7);
	}
	/* Small sleeves (rows, tiles): color only. */
	@container (max-width: 7rem) {
		.text {
			display: none;
		}
	}

	/* Playing: the record slides out to the right while the sleeve eases left. */
	.record {
		transition: transform 600ms var(--ease-spring);
	}
	.out .record {
		transform: translateX(38%);
	}
	.out .sleeve {
		transform: translateX(-12%);
	}

	@media (prefers-reduced-motion: reduce) {
		.record,
		.sleeve {
			transition-duration: 1ms;
		}
	}
</style>
