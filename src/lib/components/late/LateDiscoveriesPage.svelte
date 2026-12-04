<script lang="ts">
	import type { LateDiscovery } from '#lib/types/lateDiscovery.js';
	import { earliestYear, newestYear } from '#lib/data/years/index.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import { SITE_AUTHOR } from '#lib/site.js';
	import Section from '../Section.svelte';
	import LateDiscoveryList from './LateDiscoveryList.svelte';
	import YearFilter from './YearFilter.svelte';

	/** Every late discovery, most recently added first (the order the data module provides). */
	let { discoveries }: { discoveries: readonly LateDiscovery[] } = $props();
	const t = $derived(locale.t);

	let releaseYear = $state<number>();
	let discoveredYear = $state<number>();

	const newestFirst = (values: number[]) => [...new Set(values)].sort((a, b) => b - a);
	const releaseYears = $derived(newestFirst(discoveries.map((d) => d.releaseYear)));
	const discoveredYears = $derived(
		newestFirst(
			discoveries.flatMap((d) => (d.discoveredYear === undefined ? [] : d.discoveredYear))
		)
	);
	// A filter is offered only when choosing a year would actually narrow the list.
	const showReleaseFilter = $derived(releaseYears.length > 1);
	const showDiscoveredFilter = $derived(
		discoveredYears.length > 1 ||
			(discoveredYears.length === 1 && discoveries.some((d) => d.discoveredYear === undefined))
	);

	const visible = $derived(
		discoveries.filter(
			(d) =>
				(releaseYear === undefined || d.releaseYear === releaseYear) &&
				(discoveredYear === undefined || d.discoveredYear === discoveredYear)
		)
	);

	function clearFilters() {
		releaseYear = undefined;
		discoveredYear = undefined;
	}
</script>

<section class="relative isolate overflow-hidden">
	<div aria-hidden="true" class="hero-atmosphere pointer-events-none absolute inset-0 -z-10"></div>
	<div class="mx-auto max-w-wide px-5 pt-14 pb-12 sm:px-8 md:pt-24 md:pb-16 lg:pt-28">
		<p class="kicker text-year tabular-nums">{earliestYear.year}—{newestYear.year}</p>
		<h1
			class="mt-6 -ml-[0.02em] font-display text-[clamp(3rem,11vw,7.5rem)] leading-[0.95] font-medium tracking-tight text-balance"
		>
			{t.lateTitle}
		</h1>
		<p class="mt-6 kicker text-ink-muted md:mt-8">{SITE_AUTHOR}</p>
		<p
			class="mt-8 max-w-content font-display text-xl leading-[1.35] text-pretty text-ink/85 md:text-2xl"
		>
			{t.lateTagline}
		</p>
	</div>
</section>

<Section id="discoveries" kicker={t.lateCollectionKicker} srTitle={t.lateTitle}>
	<p class="max-w-content text-lg text-pretty text-ink-muted">{t.lateExplainer}</p>

	{#if discoveries.length === 0}
		<p class="mt-10 font-display text-xl text-ink/85 md:text-2xl">{t.lateEmpty}</p>
	{:else}
		{#if showReleaseFilter || showDiscoveredFilter}
			<div class="mt-10 flex flex-col gap-y-2">
				{#if showReleaseFilter}
					<YearFilter
						label={t.filterReleaseYear}
						allLabel={t.filterAll}
						years={releaseYears}
						bind:value={releaseYear}
					/>
				{/if}
				{#if showDiscoveredFilter}
					<YearFilter
						label={t.filterDiscoveredYear}
						allLabel={t.filterAll}
						years={discoveredYears}
						bind:value={discoveredYear}
					/>
				{/if}
			</div>
		{/if}

		<p class="mt-8 kicker text-ink-muted tabular-nums" aria-live="polite">
			{t.lateCount(visible.length)}
		</p>

		{#if visible.length}
			<div class="mt-8 md:mt-10">
				<LateDiscoveryList discoveries={visible} showReleaseYear />
			</div>
		{:else}
			<p class="mt-8 font-display text-xl text-ink/85 md:text-2xl">{t.lateNoMatch}</p>
			<button type="button" onclick={clearFilters} class="mt-4 cursor-pointer text-sm quiet-link">
				{t.clearFilters}
			</button>
		{/if}
	{/if}
</Section>

<style>
	/* The neutral wash of the cross-year pages: this one spans every year too. */
	.hero-atmosphere {
		background:
			radial-gradient(
				60% 80% at 18% 40%,
				color-mix(in oklab, var(--accent) 10%, transparent) 0%,
				transparent 70%
			),
			radial-gradient(
				45% 60% at 85% 15%,
				color-mix(in oklab, var(--accent) 5%, transparent) 0%,
				transparent 70%
			);
	}
</style>
