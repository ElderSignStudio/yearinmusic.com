<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import type { AcrossYearsStatistics } from '#lib/data/years/acrossYears.js';
	import { locale } from '#lib/i18n/locale.svelte.js';

	/** The statistics computed with the late discoveries counted. */
	let { stats }: { stats: AcrossYearsStatistics } = $props();
	const t = $derived(locale.t);

	const byYear = $derived(stats.perYear.filter((y) => y.lateDiscoveryCount > 0));

	const figureClass =
		'-ml-[0.03em] numeral-display text-[clamp(2.25rem,10vw,3rem)] leading-[0.9] md:text-[3.5rem]';
	const cellClass = 'flex flex-col pr-3';
</script>

<!--
	The featured collection: the ranked albums, the late discoveries and the two together,
	and how the statistics treat the discoveries. The switches are in the sections they
	affect; this one only explains them.
	Two figures per row on phones, where three labels would collide; the sum sits beneath.
	Per release year the original list and what was added to it stay apart ("Top 20 + 1"):
	a year's list never reads as if it had grown.
-->
<ul class="grid max-w-[44rem] grid-cols-2 gap-y-10 sm:grid-cols-3">
	<li class={cellClass}>
		<p class={figureClass}>{stats.rankedAlbumCount}</p>
		<p class="mt-3 kicker text-balance">{t.rankedAlbumsLabel}</p>
	</li>
	<li class="{cellClass} border-l border-line pl-4 sm:pl-6">
		<p class={figureClass}>{stats.lateDiscoveryCount}</p>
		<p class="mt-3 kicker text-balance">{t.lateTitle}</p>
	</li>
	<li class="{cellClass} sm:border-l sm:border-line sm:pl-6">
		<p class={figureClass}>{stats.collectionAlbumCount}</p>
		<p class="mt-3 kicker text-balance">{t.collectionCountedLabel}</p>
	</li>
</ul>

<p class="mt-10 max-w-content text-sm text-pretty text-ink-muted">{t.collectionNote}</p>

<!-- The year in ink starts each entry, so the entries need no separator (none is left dangling when the line wraps). -->
<p class="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm tabular-nums">
	<span class="kicker text-ink-muted">{t.lateByReleaseYear}</span>
	{#each byYear as year (year.year)}
		<a
			href={locale.href(`/${year.year}#late-discoveries`)}
			class="whitespace-nowrap quiet-link"
			aria-label="{year.year}: {t.topN(year.rankedCount)} + {t.lateCount(year.lateDiscoveryCount)}"
		>
			<span class="font-medium text-ink">{year.year}</span>
			{t.topN(year.rankedCount)} + {year.lateDiscoveryCount}
		</a>
	{/each}
</p>
<p class="mt-6">
	<a
		href={locale.href('/late-discoveries')}
		class="inline-flex items-center gap-1.5 text-sm quiet-link"
	>
		{t.allLateDiscoveries}
		<ArrowRight class="size-4" aria-hidden="true" />
	</a>
</p>
