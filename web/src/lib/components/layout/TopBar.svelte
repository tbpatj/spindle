<!--
  @component
  Sticky page header: back · (title once scrolled) · more.
-->
<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import IconButton from '#lib/components/ui/IconButton.svelte';

	interface Props {
		title?: string;
		solid?: boolean;
		onmore?: () => void;
	}

	let { title = '', solid = false, onmore }: Props = $props();

	function back() {
		if (history.length > 1) history.back();
		else location.assign('/');
	}
</script>

<header
	class={[
		'sticky top-0 z-20 flex items-center gap-2 px-2 pt-[calc(var(--safe-t)+0.25rem)] pb-1 transition-colors duration-200',
		solid ? 'bg-ambience-deep/95 backdrop-blur' : 'bg-transparent'
	]}
>
	<IconButton icon={ChevronLeft} label="Back" onclick={back} />
	<h1
		class={[
			'min-w-0 flex-1 truncate text-center font-semibold transition-opacity',
			solid ? 'opacity-100' : 'opacity-0'
		]}
	>
		{title}
	</h1>
	<IconButton icon={Ellipsis} label="More options" onclick={onmore} disabled={!onmore} />
</header>
