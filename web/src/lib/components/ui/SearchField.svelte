<!--
  @component
  Rounded search input with a clear button. 16px text so iOS doesn't zoom on focus.
-->
<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';

	let {
		value = $bindable(''),
		label,
		placeholder = 'Search'
	}: { value?: string; label: string; placeholder?: string } = $props();

	let input: HTMLInputElement;
</script>

<label class="flex h-10 items-center gap-2 rounded-full bg-surface pr-1 pl-3.5 text-muted">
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
			onclick={() => {
				value = '';
				input.focus();
			}}
		>
			<X size={16} />
		</button>
	{/if}
</label>
