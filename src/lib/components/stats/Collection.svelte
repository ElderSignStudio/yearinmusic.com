<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import type { AcrossYearsStatistics } from '#lib/data/years/acrossYears.js';
	import { locale } from '#lib/i18n/locale.svelte.js';

	interface Props {
		/** The statistics computed with the late discoveries counted. */
		stats: AcrossYearsStatistics;
		/** Whether the artist and genre statistics count the late discoveries. */
		included: boolean;
	}

	let { stats, included = $bindable() }: Props = $props();
	const t = $derived(locale.t);

	const counted = $derived(included ? stats.collectionAlbumCount : stats.rankedAlbumCount);
	const byYear = $derived(stats.perYear.filter((y) => y.lateDiscoveryCount > 0));

	const figureClass =
		'-ml-[0.03em] numeral-display text-[clamp(2.25rem,10vw,3rem)] leading-[0.9] md:text-[3.5rem]';
	const cellClass = 'flex flex-col pr-3';
</script>

<!--
	What the artist and genre statistics are counted over: the ranked albums, the late
	discoveries, and the two together. The switch decides whether the discoveries count;
	the original lists and every rating statistic stay as they are either way.
	Two figures per row on phones, where three labels would collide; the sum sits beneath.
	Per release year the original list and what was added to it stay apart ("Top 20 + 1"):
	a year's list never reads as if it had grown.
-->
<ul class="grid max-w-[44rem] grid-cols-2 gap-y-10 sm:grid-cols-3">
	<li class={cellClass}>
		<p class={figureClass}>{stats.rankedAlbumCount}</p>
		<p class="mt-3 kicker text-balance">{t.rankedAlbumsLabel}</p>
	</li>
	<li
		class="{cellClass} border-l border-line pl-4 transition-opacity duration-200 sm:pl-6 {included
			? ''
			: 'opacity-45'}"
	>
		<p class={figureClass}>{stats.lateDiscoveryCount}</p>
		<p class="mt-3 kicker text-balance">{t.lateTitle}</p>
	</li>
	<li class="{cellClass} sm:border-l sm:border-line sm:pl-6">
		<p class={figureClass}>{counted}</p>
		<p class="mt-3 kicker text-balance">{t.collectionCountedLabel}</p>
	</li>
</ul>

<label class="mt-10 inline-flex cursor-pointer items-center gap-3">
	<input type="checkbox" role="switch" bind:checked={included} class="sr-only" />
	<span aria-hidden="true" class="switch"></span>
	<span class="text-sm font-medium">{t.includeLateDiscoveries}</span>
</label>
<p class="mt-4 max-w-content text-sm text-pretty text-ink-muted">{t.collectionNote}</p>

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

<style>
	/* A small text-height switch: a hairline track and a dot that takes the accent when on. */
	.switch {
		position: relative;
		flex: none;
		width: 2.25rem;
		height: 1.25rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		transition:
			background-color var(--motion-fast) var(--ease-out),
			border-color var(--motion-fast) var(--ease-out);
	}

	.switch::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 0.1875rem;
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 999px;
		background: var(--ink-muted);
		transform: translateY(-50%);
		transition:
			transform var(--motion-fast) var(--ease-out),
			background-color var(--motion-fast) var(--ease-out);
	}

	input:checked + .switch {
		border-color: var(--year-accent);
		background: color-mix(in oklab, var(--year-accent) 20%, transparent);
	}

	input:checked + .switch::after {
		background: var(--year-accent);
		transform: translate(1rem, -50%);
	}

	input:focus-visible + .switch {
		outline: 2px solid var(--year-accent);
		outline-offset: 3px;
	}
</style>
