<script lang="ts">
	import { untrack } from 'svelte';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import { page } from '$app/state';
	import { lateDiscoveries } from '#lib/data/lateDiscoveries.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import LanguageSwitch from './LanguageSwitch.svelte';

	const t = $derived(locale.t);
	// Year pages have their own archive section; elsewhere fall back to the newest year's.
	const archiveHref = $derived(
		locale.href(page.data.year ? `${page.url.pathname}#archive` : '/#archive')
	);
	const path = $derived(page.url.pathname.replace(/\/$/, ''));

	interface NavLink {
		href: string;
		label: string;
		current: boolean;
		/** Left out of the phone menu, as it was left out of the phone bar: years end with the archive. */
		fromSm?: boolean;
	}

	// The Late Discoveries link joins the navigation with the first discovery.
	const links = $derived<NavLink[]>([
		{ href: archiveHref, label: t.archiveLink, current: false, fromSm: true },
		{ href: locale.href('/stats'), label: t.statsLink, current: path === '/stats' },
		...(lateDiscoveries.length > 0
			? [
					{
						href: locale.href('/late-discoveries'),
						label: t.lateLink,
						current: path === '/late-discoveries'
					}
				]
			: [])
	]);

	// The phone menu: closed on every page, and closed again by choosing a link, by any
	// navigation, by Escape (focus returns to the toggle) or by a tap outside the header.
	let open = $state(false);
	let header: HTMLElement;
	let toggle: HTMLButtonElement;

	$effect(() => {
		void page.url.pathname;
		untrack(() => (open = false));
	});

	function onkeydown(event: KeyboardEvent) {
		if (!open || event.key !== 'Escape') return;
		open = false;
		toggle.focus();
	}

	function onpointerdown(event: PointerEvent) {
		if (open && !header.contains(event.target as Node)) open = false;
	}

	// The label is a 16px line of small caps; the ::after gives it a taller target without
	// moving anything (and without growing the focus ring).
	const linkClass =
		"relative text-xs font-medium tracking-[0.16em] quiet-link uppercase after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] aria-[current=page]:text-ink";
</script>

<svelte:window {onkeydown} />
<svelte:document {onpointerdown} />

<!--
	One bar. From `md`: wordmark, section links, language. Below it: wordmark, language and a
	menu toggle; the section links open beneath the bar as a short typographic list, pushing
	the page down rather than covering it.
-->
<header bind:this={header}>
	<div class="mx-auto flex max-w-wide items-center gap-x-5 px-5 sm:gap-x-6 sm:px-8">
		<!-- Temporary wordmark; replace once the site has a name. -->
		<a
			href={locale.href('/')}
			class="flex h-14 items-center kicker text-ink transition-colors duration-200 hover:text-year md:h-16"
		>
			{t.siteName}
		</a>
		<nav class="hidden items-center gap-6 md:ml-auto md:flex" aria-label={t.siteName}>
			{#each links as link (link.label)}
				<a href={link.href} class={linkClass} aria-current={link.current ? 'page' : undefined}>
					{link.label}
				</a>
			{/each}
		</nav>
		<div class="ml-auto flex items-center gap-x-2 md:ml-0">
			<LanguageSwitch />
			<button
				bind:this={toggle}
				type="button"
				class="-mr-3 flex size-11 cursor-pointer items-center justify-center text-ink-muted transition-colors duration-200 hover:text-ink aria-expanded:text-ink md:hidden"
				aria-expanded={open}
				aria-controls="site-menu"
				aria-label={t.menuLabel}
				onclick={() => (open = !open)}
			>
				{#if open}
					<X class="size-5" strokeWidth={1.5} aria-hidden="true" />
				{:else}
					<Menu class="size-5" strokeWidth={1.5} aria-hidden="true" />
				{/if}
			</button>
		</div>
	</div>

	<div
		id="site-menu"
		class="grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none md:hidden {open
			? 'visible grid-rows-[1fr]'
			: 'invisible grid-rows-[0fr]'}"
		inert={!open}
	>
		<nav class="min-h-0 overflow-hidden" aria-label={t.siteName}>
			<ul class="mx-auto max-w-wide border-t border-line px-5 py-2 sm:px-8">
				{#each links as link (link.label)}
					<li class={link.fromSm ? 'hidden sm:block' : undefined}>
						<a
							href={link.href}
							class="flex h-12 items-center text-xs font-medium tracking-[0.16em] quiet-link uppercase aria-[current=page]:text-ink"
							aria-current={link.current ? 'page' : undefined}
							onclick={() => (open = false)}
						>
							{link.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</div>
</header>
