<script lang="ts">
	import type { IconComponent } from './icon';

	let {
		icon: Icon,
		label,
		onclick
	}: { icon: IconComponent; label: string; onclick: () => void } = $props();
</script>

<button
	type="button"
	class="flex w-full items-center gap-4 px-5 py-3.5 text-left text-[15px] active:bg-surface"
	{onclick}
>
	<Icon size={22} class="text-muted" />
	{label}
</button>
