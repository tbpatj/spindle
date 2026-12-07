<!--
  @component
  The base list item: cover (vinyl, sleeve or avatar; or custom `art`) ·
  title/subtitle · trailing actions.
  A link when `href` is set, otherwise a button. TrackRow and the library's
  playlist rows are built on it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ArtistAvatar from '#lib/components/artist/ArtistAvatar.svelte';
	import RecordSleeve from '#lib/components/vinyl/RecordSleeve.svelte';
	import Vinyl from '#lib/components/vinyl/Vinyl.svelte';
	import type { Cover } from './cover';

	interface Props {
		title: string;
		seed?: string;
		href?: string;
		onclick?: () => void;
		highlight?: boolean;
		spinning?: boolean;
		vinylSize?: string;
		/** Songs are vinyl (default); playlists and albums a sleeve; artists an avatar. */
		cover?: Cover;
		/** Sleeve color picked by the user (see SLEEVE_TONES). */
		tone?: number | null;
		/** Replaces the cover (e.g. a podcast cover). */
		art?: Snippet;
		/** Content before the title (e.g. a now-playing glyph). */
		lead?: Snippet;
		/** Second line; plain text or a snippet. */
		subtitle?: string | Snippet;
		trailing?: Snippet;
	}

	let {
		title,
		seed = title,
		href,
		onclick,
		highlight = false,
		spinning = false,
		vinylSize = '3.25rem',
		cover = 'vinyl',
		tone = null,
		art,
		lead,
		subtitle,
		trailing
	}: Props = $props();
</script>

<li class="flex items-center gap-3 rounded-card px-4 py-1.5 active:bg-surface/60">
	<svelte:element
		this={href ? 'a' : 'button'}
		{href}
		type={href ? undefined : 'button'}
		role={href ? undefined : 'button'}
		class="flex min-w-0 flex-1 items-center gap-3 text-left"
		{onclick}
	>
		{#if art}
			{@render art()}
		{:else if cover === 'sleeve'}
			<RecordSleeve {seed} {tone} size={vinylSize} />
		{:else if cover === 'avatar'}
			<ArtistAvatar name={seed} size={vinylSize} />
		{:else}
			<Vinyl {seed} size={vinylSize} {spinning} />
		{/if}
		<span class="min-w-0 flex-1">
			<span
				class={[
					'flex items-center gap-1.5 text-[15px] leading-tight font-medium',
					highlight ? 'text-primary' : 'text-text'
				]}
			>
				{@render lead?.()}
				<span class="truncate">{title}</span>
			</span>
			{#if subtitle}
				<span class="mt-1 flex items-center gap-1.5 truncate text-[13px] text-muted">
					{#if typeof subtitle === 'string'}
						<span class="truncate">{subtitle}</span>
					{:else}
						{@render subtitle()}
					{/if}
				</span>
			{/if}
		</span>
	</svelte:element>
	{@render trailing?.()}
</li>
