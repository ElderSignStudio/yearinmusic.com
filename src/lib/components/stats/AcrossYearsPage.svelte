<script lang="ts">
	import type { AcrossYearsStatistics } from '#lib/data/years/acrossYears.js';
	import { SITE_AUTHOR } from '#lib/site.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import { formatPercent } from '#lib/utils/format.js';
	import { LATE_DISCOVERIES_COUNTED_BY_DEFAULT } from '#lib/utils/lateDiscoveries.js';
	import Section from '../Section.svelte';
	import RatingDistribution from '../RatingDistribution.svelte';
	import BigPicture from './BigPicture.svelte';
	import YearColumns from './YearColumns.svelte';
	import ShareLine from './ShareLine.svelte';
	import RecurringArtists from './RecurringArtists.svelte';
	import GenreBars from './GenreBars.svelte';
	import Winners from './Winners.svelte';
	import Callout from './Callout.svelte';
	import Collection from './Collection.svelte';
	import LateNote from '../LateNote.svelte';

	interface Props {
		/** The statistics of the original lists alone. */
		stats: AcrossYearsStatistics;
		/** The same with the late discoveries counted, when there are any. */
		withLateDiscoveries?: AcrossYearsStatistics;
	}

	let { stats, withLateDiscoveries: withLate }: Props = $props();
	const t = $derived(locale.t);

	/** Enough repeat artists to show real repetition without listing every pair. */
	const ARTISTS_SHOWN = 12;
	const GENRES_SHOWN = 12;

	// Every section that can count the late discoveries has its own switch, on by default
	// (the collection as it stands now), and reads `withLate` or `stats` by that switch alone.
	// Listening by year and the winners are history and ranking: they always read the
	// original lists and have no switch.
	const on: boolean = LATE_DISCOVERIES_COUNTED_BY_DEFAULT.acrossYears;
	const include = $state({
		bigPicture: on,
		greatShare: on,
		amazing: on,
		profile: on,
		artists: on,
		genres: on
	});
	type LateSection = keyof typeof include;
	// A switch is offered only where counting the discoveries changes what the section shows.
	const lateCount = $derived(withLate?.lateDiscoveryCount ?? 0);
	const applies = $derived<Record<LateSection, boolean>>({
		bigPicture: lateCount > 0,
		greatShare: lateCount > 0,
		amazing: lateCount > 0,
		profile: lateCount > 0,
		artists:
			withLate?.recurringArtists.slice(0, ARTISTS_SHOWN).some((a) => a.lateDiscoveries > 0) ??
			false,
		genres: lateCount > 0
	});
	const view = (section: LateSection) =>
		include[section] && applies[section] && withLate ? withLate : stats;

	const bigPicture = $derived(view('bigPicture'));
	const greatView = $derived(view('greatShare'));
	const amazingView = $derived(view('amazing'));
	const profile = $derived(view('profile'));
	const artistsView = $derived(view('artists'));
	const genresView = $derived(view('genres'));
	const countsLate = $derived(genresView.lateDiscoveryCount > 0);

	const listened = $derived(
		stats.perYear.map((y) => ({
			year: y.year,
			value: y.totalAlbumsRated,
			accent: y.accent,
			label: String(y.totalAlbumsRated),
			description: t.albumsRatedIn(y.year, y.totalAlbumsRated)
		}))
	);
	const greatShare = $derived(
		greatView.perYear.map((y) => ({
			year: y.year,
			share: y.greatOrBetter.share,
			accent: y.accent,
			label: formatPercent(y.greatOrBetter.share, locale.current),
			description: t.greatShareIn(y.year, formatPercent(y.greatOrBetter.share, locale.current))
		}))
	);
	const amazing = $derived(
		amazingView.perYear.map((y) => ({
			year: y.year,
			value: y.amazing,
			accent: y.accent,
			label: String(y.amazing),
			description: t.amazingIn(y.year, y.amazing)
		}))
	);
	const recurring = $derived(artistsView.recurringArtists.slice(0, ARTISTS_SHOWN));
	const genres = $derived(genresView.genres.slice(0, GENRES_SHOWN));

	// Callout copy: facts from the helper, sentences from the locale templates. Each callout
	// reads the statistics of the section it sits in.
	const h = $derived(stats.highlights);
	const high = $derived(greatView.highlights);
	const yearList = (items: { year: number }[]) => t.joinList(items.map((i) => String(i.year)));
	const pct = (share: number) => formatPercent(share, locale.current);
	const mostActiveCopy = $derived(
		h.mostActive.tied
			? t.mostActiveTieCopy(yearList(h.mostActive.items), h.mostActive.total)
			: t.mostActiveCopy(String(h.mostActive.items[0].year), h.mostActive.total)
	);
	const strongestCopy = $derived(
		high.strongest.tied
			? t.strongestTieCopy(yearList(high.strongest.items), pct(high.strongest.share))
			: t.strongestCopy(String(high.strongest.items[0].year), pct(high.strongest.share))
	);
	const toughestCopy = $derived(
		high.toughest.tied
			? t.toughestTieCopy(yearList(high.toughest.items), pct(high.toughest.share))
			: t.toughestCopy(String(high.toughest.items[0].year), pct(high.toughest.share))
	);
	// Every year sharing one rate would make "high and low" meaningless; skip it then.
	const showHighLow = $derived(high.strongest.share !== high.toughest.share);
	const number = (n: number) => n.toLocaleString(locale.current);
	const profileLede = $derived(
		profile.lateDiscoveryCount
			? t.profileLedeCombined(
					number(profile.ratedAlbumCount),
					number(profile.totalAlbumsRated),
					profile.lateDiscoveryCount
				)
			: t.profileLede(number(profile.totalAlbumsRated))
	);
	const soundLede = $derived(
		countsLate
			? t.soundLedeCombined(
					genresView.collectionAlbumCount,
					genresView.rankedAlbumCount,
					genresView.lateDiscoveryCount
				)
			: t.soundLede(genresView.rankedAlbumCount)
	);
	const topGenre = $derived(genresView.highlights.topGenre);
	const topGenreCopy = $derived.by(() => {
		if (!topGenre) return undefined;
		const names = t.joinList(topGenre.items.map((g) => g.genre));
		if (countsLate)
			return topGenre.tied
				? t.topGenreCombinedTieCopy(names, topGenre.albums)
				: t.topGenreCombinedCopy(names, topGenre.albums);
		return topGenre.tied
			? t.topGenreTieCopy(names, topGenre.albums)
			: t.topGenreCopy(names, topGenre.albums);
	});
</script>

<section class="relative isolate overflow-hidden">
	<div aria-hidden="true" class="hero-atmosphere pointer-events-none absolute inset-0 -z-10"></div>
	<div class="mx-auto max-w-wide px-5 pt-14 pb-12 sm:px-8 md:pt-24 md:pb-16 lg:pt-28">
		<p class="kicker text-year tabular-nums">{stats.firstYear}—{stats.latestYear}</p>
		<h1
			class="mt-6 -ml-[0.02em] font-display text-[clamp(3rem,11vw,7.5rem)] leading-[0.95] font-medium tracking-tight text-balance"
		>
			{t.acrossTitle}
		</h1>
		<p class="mt-6 kicker text-ink-muted md:mt-8">{SITE_AUTHOR}</p>
		<p
			class="mt-8 max-w-content font-display text-xl leading-[1.35] text-pretty text-ink/85 md:text-2xl"
		>
			{t.acrossTagline(stats.yearCount)}
		</p>
	</div>
</section>

<Section
	id="big-picture"
	kicker={t.bigPictureKicker}
	srTitle={t.bigPictureKicker}
	bind:includeLate={include.bigPicture}
	lateApplies={applies.bigPicture}
>
	<BigPicture stats={bigPicture} />
</Section>

<Section id="listened" kicker={t.byYearKicker} title={t.listenedTitle}>
	<p class="mt-4 text-lg text-ink-muted">{t.listenedLede}</p>
	<div class="mt-10 max-w-[52rem]">
		<YearColumns points={listened} title={t.listenedTitle} />
	</div>
	<Callout kicker={t.mostActiveKicker}>{mostActiveCopy}</Callout>
</Section>

<Section
	id="great-or-better"
	kicker={t.byYearKicker}
	title={t.greatShareTitle}
	bind:includeLate={include.greatShare}
	lateApplies={applies.greatShare}
>
	<p class="mt-4 text-lg text-ink-muted">{t.greatShareLede}</p>
	<div class="mt-12 max-w-[52rem]">
		<ShareLine points={greatShare} title={t.greatShareTitle} />
	</div>
	{#if greatView.lateDiscoveryCount}
		<LateNote text={t.lateRatedNote(greatView.lateDiscoveryCount)} />
	{/if}
	{#if showHighLow}
		<Callout kicker={t.highLowKicker}>{strongestCopy} {toughestCopy}</Callout>
	{/if}
</Section>

<Section
	id="amazing"
	kicker={t.rarestKicker}
	title={t.amazingTitle}
	bind:includeLate={include.amazing}
	lateApplies={applies.amazing}
>
	<p class="mt-4 text-lg text-ink-muted">{t.amazingLede}</p>
	<div class="mt-10 max-w-[52rem]">
		<YearColumns points={amazing} title={t.amazingTitle} trackClass="h-24 md:h-32" />
	</div>
	{#if amazingView.lateDiscoveryCount}
		<LateNote text={t.lateRatedNote(amazingView.lateDiscoveryCount)} />
	{/if}
</Section>

<Section
	id="profile"
	kicker={t.allYearsKicker}
	title={t.profileTitle}
	bind:includeLate={include.profile}
	lateApplies={applies.profile}
>
	<p class="mt-4 text-lg text-pretty text-ink-muted">{profileLede}</p>
	<div class="mt-8 max-w-[52rem]">
		<RatingDistribution
			buckets={profile.cumulativeDistribution}
			total={profile.ratedAlbumCount}
			titleClass="sr-only"
		/>
	</div>
</Section>

{#if withLate}
	<Section id="collection" kicker={t.collectionKicker} srTitle={t.collectionKicker}>
		<Collection stats={withLate} />
	</Section>
{/if}

{#if recurring.length}
	<Section
		id="artists"
		kicker={t.artistsKicker}
		title={t.recurringTitle}
		bind:includeLate={include.artists}
		lateApplies={applies.artists}
	>
		<p class="mt-4 text-lg text-ink-muted">{t.recurringLede}</p>
		<div class="mt-10 max-w-[60rem]">
			<RecurringArtists artists={recurring} />
		</div>
	</Section>
{/if}

<Section
	id="genres"
	kicker={t.genresKicker}
	title={t.soundTitle}
	bind:includeLate={include.genres}
	lateApplies={applies.genres}
>
	<p class="mt-4 text-lg text-pretty text-ink-muted">{soundLede}</p>
	<div class="mt-8 max-w-[52rem]">
		<GenreBars {genres} />
	</div>
	{#if topGenreCopy}
		<Callout kicker={t.recurringSoundKicker}>{topGenreCopy}</Callout>
	{/if}
</Section>

<Section id="winners" kicker={t.winnersKicker} title={t.winnersTitle}>
	<div class="mt-10">
		<Winners winners={stats.winners} />
	</div>
</Section>

<style>
	/* A faint wash of the global accent, nothing year-specific: this page spans them all. */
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
