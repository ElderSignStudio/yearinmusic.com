<script lang="ts">
	import { page } from '$app/state';
	import { lateDiscoveries } from '#lib/data/lateDiscoveries.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import LanguageSwitch from './LanguageSwitch.svelte';

	const t = $derived(locale.t);
	// Year pages have their own archive section; elsewhere fall back to the newest year's.
	const archiveHref = $derived(
		locale.href(page.data.year ? `${page.url.pathname}#archive` : '/#archive')
	);
	const homeHref = $derived(locale.href('/'));
	const statsHref = $derived(locale.href('/stats'));
	const lateHref = $derived(locale.href('/late-discoveries'));
	const path = $derived(page.url.pathname.replace(/\/$/, ''));
	// The Late Discoveries link joins the navigation with the first discovery.
	const showLate = lateDiscoveries.length > 0;
	// The label is a 16px line of small caps; the ::after gives it a taller target for a thumb
	// without moving anything (and without growing the focus ring). Below `md` it reaches down
	// to the bar's edge and stops short of the language switch above it.
	const linkClass =
		"relative text-xs font-medium tracking-[0.16em] quiet-link uppercase after:absolute after:-inset-x-2 after:-top-2 after:-bottom-3.5 after:content-[''] aria-[current=page]:text-ink md:after:-inset-y-3";
</script>

<!--
	One bar: wordmark, section links, language. With the Late Discoveries link the section
	links no longer fit beside the wordmark below `md`, so there they take a second row of
	their own (the language switch stays beside the wordmark).
-->
<header>
	<div class="mx-auto flex max-w-wide flex-wrap items-center gap-x-5 px-5 sm:gap-x-6 sm:px-8">
		<!-- Temporary wordmark; replace once the site has a name. -->
		<a
			href={homeHref}
			class="flex h-14 items-center kicker text-ink transition-colors duration-200 hover:text-year md:h-16"
		>
			{t.siteName}
		</a>
		<nav
			class="flex items-center gap-5 sm:gap-6 {showLate
				? 'order-3 -mt-1.5 basis-full pb-3.5 md:order-2 md:mt-0 md:ml-auto md:basis-auto md:pb-0'
				: 'order-2 ml-auto'}"
			aria-label={t.siteName}
		>
			<a href={archiveHref} class="hidden {linkClass} sm:inline">{t.archiveLink}</a>
			<!-- Phones get the short label so the bar stays uncrowded; the page uses the full term. -->
			<a href={statsHref} class={linkClass} aria-current={path === '/stats' ? 'page' : undefined}>
				<span class="sm:hidden">{t.statsLinkShort}</span>
				<span class="hidden sm:inline">{t.statsLink}</span>
			</a>
			{#if showLate}
				<a
					href={lateHref}
					class={linkClass}
					aria-current={path === '/late-discoveries' ? 'page' : undefined}
				>
					{t.lateLink}
				</a>
			{/if}
		</nav>
		<div class={showLate ? 'order-2 ml-auto md:order-3 md:ml-0' : 'order-3'}>
			<LanguageSwitch />
		</div>
	</div>
</header>
