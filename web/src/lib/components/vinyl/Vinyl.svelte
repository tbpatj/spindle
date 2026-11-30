<!--
  @component
  A vinyl record — Spindle's replacement for cover art everywhere.

  - The center label takes the song/playlist's ambience color (hashed from `seed`).
  - `spinning` runs a 33⅓ rpm CSS spin that pauses in place.
  - `angle` hands rotation to the caller instead (the turntable scrubber).
  - The light (groove sheen and the label's highlight) does not rotate, so it
    stays put while the record and its label text turn.
-->
<script lang="ts">
	import { ambienceVars } from '#lib/color/ambience.ts';
	import { fitText } from '#lib/utils/attachments.ts';

	interface Props {
		seed: string;
		size?: string;
		spinning?: boolean;
		angle?: number;
		label?: string;
		sublabel?: string;
		/** Shrink label text to fit instead of cutting it off (big records only: it measures). */
		fitLabel?: boolean;
		class?: string;
	}

	let {
		seed,
		size = '3rem',
		spinning = false,
		angle,
		label,
		sublabel,
		fitLabel = false,
		class: className = ''
	}: Props = $props();

	const controlled = $derived(angle !== undefined);
</script>

<div
	class={['vinyl ambience relative shrink-0 rounded-full', className]}
	style="{ambienceVars(seed)};--size:{size}"
	aria-hidden="true"
>
	<div
		class={['rotor absolute inset-0 rounded-full', !controlled && 'auto', spinning && 'spinning']}
		style:transform={controlled ? `rotate(${angle}deg)` : undefined}
	>
		<div class="label absolute rounded-full">
			{#if label}
				<span
					class="label-text top"
					{@attach fitLabel ? fitText({ max: 3.2, min: 1.9, unit: 'cqi' }) : undefined}
				>
					{label}
				</span>
			{/if}
			{#if sublabel}
				<span
					class="label-text bottom"
					{@attach fitLabel ? fitText({ max: 2.6, min: 1.6, unit: 'cqi' }) : undefined}
				>
					{sublabel}
				</span>
			{/if}
			<span class="label-ring absolute inset-[18%] rounded-full"></span>
		</div>
		<span class="hole absolute rounded-full"></span>
	</div>
	<div class="sheen pointer-events-none absolute inset-0 rounded-full"></div>
	<div class="label-light pointer-events-none absolute rounded-full"></div>
</div>

<style>
	.vinyl {
		width: var(--size);
		aspect-ratio: 1;
		container-type: inline-size;
		box-shadow:
			0 0 0 1px rgb(255 255 255 / 0.04),
			0 0.4cqi 2cqi rgb(0 0 0 / 0.5);
	}

	.rotor {
		background:
			radial-gradient(circle, transparent 0 33%, rgb(0 0 0 / 0.35) 33.5% 35%, transparent 35.5%),
			repeating-radial-gradient(
				circle,
				var(--vinyl) 0 1.1%,
				var(--vinyl-groove) 1.35% 1.55%,
				var(--vinyl) 1.8%
			);
		will-change: transform;
	}

	.rotor.auto {
		animation: spin 1.8s linear infinite;
		animation-play-state: paused;
	}
	.rotor.auto.spinning {
		animation-play-state: running;
	}

	.label {
		inset: 32%;
		background: var(--amb);
		box-shadow: inset 0 0 0 0.6cqi rgb(0 0 0 / 0.18);
	}

	.label-ring {
		border: 0.3cqi solid rgb(0 0 0 / 0.15);
	}

	.label-text {
		position: absolute;
		inset-inline: 10%;
		text-align: center;
		font-size: 3.2cqi;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgb(0 0 0 / 0.62);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.label-text.top {
		top: 20%;
	}
	.label-text.bottom {
		bottom: 20%;
		font-weight: 500;
		font-size: 2.6cqi;
	}

	/* The label's highlight: lighting, so it stays still while the label turns. */
	.label-light {
		inset: 32%;
		background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.25), transparent 60%);
		/* Leave the spindle hole uncovered. */
		mask: radial-gradient(circle closest-side, transparent 8.5%, #000 9.5%);
	}

	.hole {
		inset: 48.5%;
		background: var(--bg);
		box-shadow: inset 0 0 0 0.3cqi rgb(0 0 0 / 0.6);
	}

	.sheen {
		background: conic-gradient(
			from 20deg,
			transparent 0deg,
			var(--vinyl-sheen) 25deg,
			transparent 55deg,
			transparent 180deg,
			var(--vinyl-sheen) 205deg,
			transparent 235deg
		);
		mask: radial-gradient(circle, transparent 0 32%, #000 32.5%);
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
