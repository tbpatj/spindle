<!--
  @component
  Primary tab bar: Home · Search · Your Library.
-->
<script lang="ts">
	import House from '@lucide/svelte/icons/house';
	import Library from '@lucide/svelte/icons/library';
	import Search from '@lucide/svelte/icons/search';
	import { page } from '$app/state';
	import { keyboard } from '#lib/utils/keyboard.svelte.ts';
	import RateLimitBanner from './RateLimitBanner.svelte';

	const tabs = [
		{ href: '/', label: 'Home', icon: House, match: (p: string) => p === '/' },
		{
			href: '/search',
			label: 'Search',
			icon: Search,
			match: (p: string) => p.startsWith('/search')
		},
		{
			href: '/library',
			label: 'Your Library',
			icon: Library,
			match: (p: string) => p.startsWith('/library')
		}
	];
</script>

<nav
	hidden={keyboard.open}
	class="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-bg via-bg/95 to-bg/70 pb-[var(--safe-b)] backdrop-blur-md"
	aria-label="Primary"
>
	<RateLimitBanner />
	<ul class="mx-auto flex h-[var(--nav-h)] max-w-xl items-center justify-around">
		{#each tabs as tab (tab.href)}
			{@const active = tab.match(page.url.pathname)}
			<li>
				<a
					href={tab.href}
					aria-current={active ? 'page' : undefined}
					class={[
						'flex min-w-20 pressable flex-col items-center gap-1 text-[11px] font-medium',
						active ? 'text-primary' : 'text-muted'
					]}
				>
					<tab.icon size={24} strokeWidth={active ? 2.4 : 1.8} />
					{tab.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
