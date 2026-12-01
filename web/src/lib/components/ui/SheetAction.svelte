<!--
  @component
  One row in a Sheet: icon, label, optional hint line. `danger` for
  destructive actions.
-->
<script lang="ts">
	import type { IconComponent } from './icon';

	interface Props {
		icon: IconComponent;
		label: string;
		hint?: string;
		tone?: 'default' | 'danger';
		disabled?: boolean;
		onclick: () => void;
	}

	let { icon: Icon, label, hint, tone = 'default', disabled = false, onclick }: Props = $props();
</script>

<button
	type="button"
	class={[
		'flex w-full items-center gap-4 px-5 py-3.5 text-left text-[15px] active:bg-surface disabled:opacity-50',
		tone === 'danger' && 'text-danger'
	]}
	{disabled}
	{onclick}
>
	<Icon size={22} class={tone === 'danger' ? 'shrink-0 text-danger' : 'shrink-0 text-muted'} />
	<span class="min-w-0">
		<span class="block">{label}</span>
		{#if hint}<span class="mt-0.5 block text-[13px] text-muted">{hint}</span>{/if}
	</span>
</button>
