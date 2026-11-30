<!--
  @component
  Rounded search input with a clear button. 16px text so iOS doesn't zoom on focus.

  Debounced by default: `value` is what's typed (updates every keystroke);
  `query` is the trimmed text, updated only once typing pauses for `delay` ms
  (clearing applies at once). Filter or search on `query`, so neither an
  endpoint nor a long list is hit on every keystroke.

    <SearchField bind:query label="Search songs" />
-->
<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { untrack } from 'svelte';

	interface Props {
		/** The text as typed. */
		value?: string;
		/** The trimmed text once typing pauses: search on this. */
		query?: string;
		/** Pause (ms) before `query` updates. */
		delay?: number;
		label: string;
		placeholder?: string;
	}

	let {
		value = $bindable(''),
		query = $bindable(''),
		delay = 250,
		label,
		placeholder = 'Search'
	}: Props = $props();

	let input: HTMLInputElement;

	$effect(() => {
		const next = value.trim();
		if (next === untrack(() => query)) return;
		const timer = setTimeout(() => (query = next), next ? delay : 0);
		return () => clearTimeout(timer);
	});

	function clear() {
		value = '';
		query = '';
		input.focus();
	}
</script>

<label
	class="flex h-10 items-center gap-2 self-stretch rounded-full bg-surface pr-1 pl-3.5 text-muted"
>
	<Search size={18} class="shrink-0" />
	<input
		bind:this={input}
		bind:value
		type="search"
		{placeholder}
		aria-label={label}
		enterkeyhint="search"
		autocomplete="off"
		autocorrect="off"
		spellcheck="false"
		class="min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
	/>
	{#if value}
		<button
			type="button"
			aria-label="Clear search"
			class="grid size-8 shrink-0 place-items-center rounded-full hover:text-text"
			onclick={clear}
		>
			<X size={16} />
		</button>
	{/if}
</label>
