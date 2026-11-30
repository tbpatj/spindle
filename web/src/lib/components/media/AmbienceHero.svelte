<!--
  @component
  Cover banner for artists and podcasts: no photo, just a layered gradient in
  the page's ambience color (hashed from the name, like every vinyl label)
  with faint record grooves, and the name set large over it. An optional
  `action` (a play button) sits in the bottom-right corner. Sits under the
  transparent TopBar; the parent sets the `ambience` class and vars.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		name: string;
		/** Small label above the name, e.g. "Podcast". */
		eyebrow?: string;
		action?: Snippet;
	}

	let { name, eyebrow, action }: Props = $props();

	const size = $derived(
		name.length > 22 ? 'text-[2.25rem]' : name.length > 12 ? 'text-[2.75rem]' : 'text-[3.25rem]'
	);
</script>

<div
	class="hero relative -mt-[calc(var(--safe-t)+3rem)] flex h-[calc(min(20rem,72vw)+var(--safe-t))] items-end overflow-hidden px-4 pb-4"
>
	<div class="relative z-10 min-w-0 flex-1">
		{#if eyebrow}
			<p class="mb-1.5 text-[11px] font-medium tracking-widest text-white/80 uppercase">
				{eyebrow}
			</p>
		{/if}
		<h1
			class={[
				'line-clamp-2 leading-[0.95] font-extrabold tracking-tight text-balance text-white',
				size
			]}
		>
			{name}
		</h1>
	</div>
	{#if action}
		<div class="relative z-10 ml-3 shrink-0">{@render action()}</div>
	{/if}
</div>

<style>
	.hero {
		background:
			radial-gradient(110% 80% at 10% 0%, rgb(255 255 255 / 0.22), transparent 60%),
			radial-gradient(
				90% 90% at 100% 20%,
				oklch(from var(--amb) l c calc(h + 35)),
				transparent 70%
			),
			linear-gradient(165deg, var(--amb) 0%, var(--amb-deep) 85%);
	}

	/* Record grooves rising from the bottom-right corner. */
	.hero::before {
		content: '';
		position: absolute;
		inset: 0;
		background: repeating-radial-gradient(
			circle at 92% 115%,
			rgb(255 255 255 / 0.07) 0 1px,
			transparent 1.5px 11px
		);
		mask: radial-gradient(circle at 92% 115%, #000 10%, transparent 75%);
	}

	/* Darken the bottom so the name reads on any hue, then melt into the page. */
	.hero::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to bottom, transparent 35%, rgb(0 0 0 / 0.45));
	}

	h1 {
		text-shadow: 0 2px 18px rgb(0 0 0 / 0.35);
	}
</style>
