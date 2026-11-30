<!--
  @component
  Who makes a podcast: monogram avatar · name · "Podcasts you follow". Spotify
  gives publishers as plain names (not artist accounts), so this links to a
  page of the followed podcasts by the same publisher.
-->
<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ArtistAvatar from '#lib/components/artist/ArtistAvatar.svelte';

	let { name }: { name: string } = $props();
</script>

<a
	href="/podcasts/publisher/{encodeURIComponent(name)}"
	class="flex items-center gap-3 px-4 py-1.5 active:bg-surface/60"
>
	<ArtistAvatar {name} size="2.75rem" />
	<span class="min-w-0 flex-1">
		<span class="block truncate text-[15px] leading-tight font-medium">{name}</span>
		<span class="mt-1 block text-[13px] text-muted">Publisher</span>
	</span>
	<ChevronRight size={20} class="text-muted" />
</a>
