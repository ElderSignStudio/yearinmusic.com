/**
 * Late Discoveries: the rules of the data (ordering, validation, duplicates, the 5.0 rule),
 * how a stored record becomes an album entry, what the discoveries may and may not change
 * in the statistics, and the soundness of the file the site actually ships.
 */
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import records from '../src/lib/data/lateDiscoveries.json' with { type: 'json' };
import type { LateDiscovery, LateDiscoveryRecord } from '../src/lib/types/lateDiscovery.ts';
import {
	byMostRecentlyAdded,
	LATE_DISCOVERIES_COUNTED_BY_DEFAULT,
	LATE_DISCOVERY_RATING,
	validateLateDiscoveries,
	type PublishedYearRef
} from '../src/lib/utils/lateDiscoveries.ts';
import { siteModules, type SiteModules } from '../scripts/lib/siteModules.ts';

type YearsModule = typeof import('../src/lib/data/years/index.ts');
type AcrossYearsModule = typeof import('../src/lib/data/years/acrossYears.ts');
type LateModule = typeof import('../src/lib/data/lateDiscoveries.ts');
type StatisticsModule = typeof import('../src/lib/data/years/statistics.ts');
type TranslationsModule = typeof import('../src/lib/i18n/translations.ts');

const stored = records as LateDiscoveryRecord[];

// ---------------------------------------------------------------------------
// Fixtures: two published years and a sound record.

const published: PublishedYearRef[] = [
	{
		year: 2018,
		rankedAlbums: [
			{
				artist: 'Björk',
				album: 'Útopia',
				rymUrl: 'https://rateyourmusic.com/release/album/bjork/utopia/',
				spotifyUrl: 'https://open.spotify.com/album/RANKED111',
				appleMusicUrl: 'https://music.apple.com/gb/album/utopia/111111'
			},
			{ artist: 'Second Artist', album: 'Second Album' }
		],
		bonusAlbums: [{ artist: 'Bonus Artist', album: 'Bonus Album' }]
	},
	{ year: 2019, rankedAlbums: [{ artist: 'Third Artist', album: 'Third Album' }], bonusAlbums: [] }
];

function record(overrides: Partial<LateDiscoveryRecord> = {}): LateDiscoveryRecord {
	return {
		slug: 'new-artist-new-album',
		artist: 'New Artist',
		album: 'New Album',
		releaseYear: 2018,
		primaryGenres: ['Progressive Rock'],
		artwork: '/artwork/2018/new-artist-new-album.webp',
		addedOn: '2026-12-05',
		...overrides
	};
}

const problemsOf = (...list: LateDiscoveryRecord[]) => validateLateDiscoveries(list, published);

// ---------------------------------------------------------------------------
// Ordering

test('the default order is most recently added first, later entries first within a day', () => {
	const input = [
		{ id: 'a', addedOn: '2026-01-10' },
		{ id: 'b', addedOn: '2027-03-01' },
		{ id: 'c', addedOn: '2026-01-10' },
		{ id: 'd', addedOn: '2025-12-31' }
	];
	const snapshot = structuredClone(input);
	assert.deepEqual(
		byMostRecentlyAdded(input).map((i) => i.id),
		['b', 'c', 'a', 'd']
	);
	assert.deepEqual(input, snapshot, 'the input is not reordered');
});

// ---------------------------------------------------------------------------
// Validation

test('a complete record and a minimal one are both sound', () => {
	assert.deepEqual(
		problemsOf(
			record({
				rymUrl: 'https://rateyourmusic.com/release/album/new-artist/new-album/',
				spotifyUrl: 'https://open.spotify.com/album/NEW111',
				appleMusicUrl: null,
				bandcampUrl: 'https://newartist.bandcamp.com/album/new-album',
				discoveredYear: 2026,
				comment: { en: 'Found it late.', 'pt-BR': 'Descobri tarde.' }
			})
		),
		[]
	);
	assert.deepEqual(problemsOf(record({ primaryGenres: [] })), []);
});

test('neither a discovery year nor a comment is required, and neither may be half-given', () => {
	assert.deepEqual(problemsOf(record({ discoveredYear: undefined, comment: undefined })), []);
	assert.match(
		problemsOf(record({ comment: { en: 'Only English', 'pt-BR': '' } }))[0],
		/both an English and a Brazilian Portuguese/
	);
});

test('the release year must be a published edition and decides where the cover lives', () => {
	assert.match(problemsOf(record({ releaseYear: 2009 }))[0], /no published edition/);
	assert.match(
		problemsOf(record({ artwork: '/artwork/2019/new-artist-new-album.webp' }))[0],
		/artwork should be "\/artwork\/2018\/new-artist-new-album\.webp"/
	);
});

test('the slug is the album slug of the artist and title', () => {
	assert.match(problemsOf(record({ slug: 'something-else' }))[0], /slug should be/);
});

test('dates must make sense: a real added-on date, discovered between release and addition', () => {
	assert.match(problemsOf(record({ addedOn: '2026-02-30' }))[0], /real date/);
	assert.match(problemsOf(record({ addedOn: '05/12/2026' }))[0], /real date/);
	assert.match(problemsOf(record({ discoveredYear: 2017 }))[0], /before the release year/);
	assert.match(problemsOf(record({ discoveredYear: 2027 }))[0], /after the album was added/);
	assert.deepEqual(problemsOf(record({ discoveredYear: 2018 })), []);
});

test('links must be exact album pages, and genres a clean list', () => {
	const problems = problemsOf(
		record({
			spotifyUrl: 'https://open.spotify.com/track/abc',
			appleMusicUrl: 'https://geo.music.apple.com/gb/album/x/1',
			bandcampUrl: 'https://bandcamp.com/',
			rymUrl: 'https://rateyourmusic.com/artist/new-artist'
		})
	);
	assert.equal(problems.length, 4);
	assert.match(problemsOf(record({ primaryGenres: ['Art Rock', 'Art Rock'] }))[0], /twice/);
});

test('every late discovery is rated 5.0: the rating is implied, and a lower one is refused', () => {
	assert.equal(LATE_DISCOVERY_RATING, 5);
	const rated = (rating: unknown) => ({ ...record(), rating }) as LateDiscoveryRecord;
	assert.deepEqual(problemsOf(record()), [], 'no rating stored: 5.0 is implied');
	assert.deepEqual(problemsOf(rated(5)), [], 'restating the rule is harmless');
	for (const rating of [4.5, 4, 0.5, '5.0', null]) {
		assert.match(problemsOf(rated(rating)).join('\n'), /rated 5\.0/, String(rating));
	}
});

test('an album already in a ranking or among the bonus albums cannot be a late discovery', () => {
	const ranked = record({
		slug: 'bjork-utopia',
		artist: 'BJORK',
		album: 'Utopia',
		artwork: '/artwork/2018/bjork-utopia.webp'
	});
	assert.match(problemsOf(ranked)[0], /already featured as #1 in the 2018 ranking/);
	const bonus = record({
		slug: 'bonus-artist-bonus-album',
		artist: 'Bonus Artist',
		album: 'Bonus Album',
		artwork: '/artwork/2018/bonus-artist-bonus-album.webp'
	});
	assert.match(problemsOf(bonus)[0], /a bonus album of 2018/);
});

test('a differently spelled title is still a duplicate when an exact link gives it away', () => {
	const byLink = (links: Partial<LateDiscoveryRecord>) =>
		problemsOf(
			record({
				slug: 'bjork-utopia-deluxe',
				artist: 'Björk',
				album: 'Utopia (Deluxe)',
				artwork: '/artwork/2018/bjork-utopia-deluxe.webp',
				...links
			})
		);
	assert.match(byLink({ spotifyUrl: 'https://open.spotify.com/album/RANKED111?si=x' })[0], /#1/);
	// The Apple Music album id is the same in every storefront.
	assert.match(byLink({ appleMusicUrl: 'https://music.apple.com/br/album/x/111111' })[0], /#1/);
	assert.match(
		byLink({ rymUrl: 'https://rateyourmusic.com/release/album/bjork/utopia/' })[0],
		/#1/
	);
	assert.deepEqual(byLink({}), []);
});

test('the same album cannot be discovered twice', () => {
	const problems = problemsOf(record(), record({ addedOn: '2027-01-01' }));
	assert.equal(problems.length, 1);
	assert.match(problems[0], /duplicates the late discovery "new-artist-new-album"/);
});

// ---------------------------------------------------------------------------
// The site's own data and statistics

let site: SiteModules;
let years: YearsModule;
let acrossYears: AcrossYearsModule;
let late: LateModule;
let statistics: StatisticsModule;
let i18n: TranslationsModule;

before(async () => {
	site = await siteModules();
	years = await site.load<YearsModule>('/src/lib/data/years/index.ts');
	acrossYears = await site.load<AcrossYearsModule>('/src/lib/data/years/acrossYears.ts');
	late = await site.load<LateModule>('/src/lib/data/lateDiscoveries.ts');
	statistics = await site.load<StatisticsModule>('/src/lib/data/years/statistics.ts');
	i18n = await site.load<TranslationsModule>('/src/lib/i18n/translations.ts');
});

after(() => site?.close());

test('the statistics count late discoveries by default on /stats, not on a year page', () => {
	// /stats is the collection as it stands now; a year page is that year as published.
	assert.deepEqual(LATE_DISCOVERIES_COUNTED_BY_DEFAULT, { acrossYears: true, year: false });
});

test('the copy names the year of the page and says every discovery is rated 5.0', () => {
	const { en, 'pt-BR': pt } = i18n.translations;
	assert.equal(
		en.lateYearIntro(2025),
		"Amazing albums from 2025 that I only discovered after publishing my original list. The year ended, but the discoveries didn't."
	);
	assert.equal(
		pt.lateYearIntro(2025),
		'Álbuns incríveis de 2025 que só descobri depois de publicar minha lista original. O ano acabou, mas as descobertas continuaram.'
	);
	for (const { year } of years.years) {
		assert.ok(en.lateYearIntro(year).includes(String(year)), `${year} (en)`);
		assert.ok(pt.lateYearIntro(year).includes(String(year)), `${year} (pt-BR)`);
	}
	assert.equal(
		en.lateExplainer,
		'The albums below are ones I only discovered after publishing their respective annual lists. All are rated 5.0 on RYM (Amazing).'
	);
	assert.equal(
		pt.lateExplainer,
		'Os álbuns abaixo são descobertas que fiz depois de publicar as respectivas listas anuais. Todos receberam nota 5,0 no RYM (Incríveis).'
	);
});

test('the published late discoveries are sound and every cover exists', async () => {
	assert.deepEqual(validateLateDiscoveries(stored, years.years), []);
	for (const discovery of stored) {
		await access(new URL(`../static${discovery.artwork}`, import.meta.url));
	}
	assert.equal(late.lateDiscoveries.length, stored.length);
	assert.deepEqual(
		late.lateDiscoveries.map((d) => d.slug),
		byMostRecentlyAdded(stored).map((d) => d.slug)
	);
	for (const year of years.years) {
		assert.ok(late.lateDiscoveriesFor(year.year).every((d) => d.releaseYear === year.year));
	}
});

test('a record renders with exact links, search fallbacks or a hidden link, like any album', () => {
	const exact = late.toLateDiscovery(
		record({
			rymUrl: 'https://rateyourmusic.com/release/album/new-artist/new-album/',
			spotifyUrl: 'https://open.spotify.com/album/NEW111',
			appleMusicUrl: null,
			discoveredYear: 2026
		})
	);
	assert.equal(exact.spotifyUrl, 'https://open.spotify.com/album/NEW111');
	assert.equal(exact.appleMusicUrl, undefined, 'null hides the service');
	assert.equal(exact.rymUrl, 'https://rateyourmusic.com/release/album/new-artist/new-album/');
	assert.equal(exact.discoveredYear, 2026);
	assert.equal('rank' in exact, false, 'a late discovery is never ranked');

	const bare = late.toLateDiscovery(record());
	assert.match(
		bare.spotifyUrl ?? '',
		/^https:\/\/open\.spotify\.com\/search\/New%20Artist%20New%20Album$/
	);
	assert.match(bare.appleMusicUrl ?? '', /^https:\/\/music\.apple\.com\/search\?term=/);
	assert.match(
		bare.rymUrl,
		/^https:\/\/rateyourmusic\.com\/search\?searchterm=New%20Artist%20New%20Album/
	);
	assert.equal(bare.bandcampUrl, undefined);
	assert.equal(bare.discoveredYear, undefined);
	assert.equal(bare.comment, undefined);
});

/** Synthetic discoveries built on the real rankings, so the statistics are exercised as published. */
function syntheticDiscoveries(): {
	discoveries: LateDiscovery[];
	repeatArtist: string;
	onceRankedArtist: string;
	onceRankedYear: number;
	topGenre: string;
} {
	const original = acrossYears.getAcrossYearsStatistics(years.years)!;
	const repeat = original.recurringArtists[0];
	const repeatNames = new Set(original.recurringArtists.map((a) => a.artist.toLowerCase()));
	const newestFirst = [...years.years].sort((a, b) => b.year - a.year);
	const onceRankedYear = newestFirst.find((y) =>
		y.rankedAlbums.some((a) => !repeatNames.has(a.artist.toLowerCase()))
	)!;
	const onceRanked = onceRankedYear.rankedAlbums.find(
		(a) => !repeatNames.has(a.artist.toLowerCase())
	)!;
	const topGenre = original.genres[0].genre;
	const make = (artist: string, album: string, releaseYear: number, genres: string[]) =>
		late.toLateDiscovery(
			record({
				slug: `${artist}-${album}`,
				artist,
				album,
				releaseYear,
				primaryGenres: genres,
				artwork: `/artwork/${releaseYear}/x.webp`
			})
		);
	const earliest = original.firstYear;
	return {
		discoveries: [
			// A repeat artist, in a year they are already ranked in: the year is listed once.
			make(repeat.artist, 'Synthetic One', repeat.years[0], [topGenre]),
			make(repeat.artist.toUpperCase(), 'Synthetic Two', repeat.years[0], [topGenre, topGenre]),
			// An artist ranked exactly once becomes a repeat artist through a discovery.
			make(onceRanked.artist, 'Synthetic Three', earliest, ['Synthetic Genre']),
			// A new artist with a single discovery is not a repeat artist.
			make('Synthetic Newcomer', 'Synthetic Four', earliest, []),
			// An album from a year with no edition is ignored by the statistics.
			make('Synthetic Outsider', 'Synthetic Five', earliest - 10, [topGenre])
		],
		repeatArtist: repeat.artist,
		onceRankedArtist: onceRanked.artist,
		onceRankedYear: onceRankedYear.year,
		topGenre
	};
}

test('late discoveries never change a listening or ranking statistic', () => {
	const original = acrossYears.getAcrossYearsStatistics(years.years)!;
	const combined = acrossYears.getAcrossYearsStatistics(
		years.years,
		syntheticDiscoveries().discoveries
	)!;
	for (const key of [
		'firstYear',
		'latestYear',
		'yearCount',
		'totalAlbumsRated',
		'rankedAlbumCount',
		'winners'
	] as const) {
		assert.deepEqual(combined[key], original[key], key);
	}
	// The busiest year is the year with the most listening, whatever was discovered later.
	assert.equal(combined.mostListenedYear.year, original.mostListenedYear.year);
	assert.deepEqual(
		combined.highlights.mostActive.items.map((y) => y.year),
		original.highlights.mostActive.items.map((y) => y.year)
	);
	assert.equal(combined.highlights.mostActive.total, original.highlights.mostActive.total);
	// Per year, the listening total and the lists are the original ones.
	for (const point of combined.perYear) {
		const before = original.perYear.find((y) => y.year === point.year)!;
		assert.equal(point.totalAlbumsRated, before.totalAlbumsRated, `albums rated in ${point.year}`);
		assert.equal(point.rankedCount, before.rankedCount, `ranked albums of ${point.year}`);
		assert.equal(point.bonusCount, before.bonusCount, `bonus albums of ${point.year}`);
	}
	// Top 5 counts are ranking positions: no artist gains one.
	const topFive = (stats: typeof original) =>
		new Map(stats.recurringArtists.map((a) => [a.artist, a.topFiveAppearances]));
	for (const [artist, count] of topFive(original)) {
		assert.equal(topFive(combined).get(artist), count, artist);
	}
});

test('counted, each late discovery is one more album rated 5.0 under its release year', () => {
	const { discoveries } = syntheticDiscoveries();
	const original = acrossYears.getAcrossYearsStatistics(years.years)!;
	const combined = acrossYears.getAcrossYearsStatistics(years.years, discoveries)!;
	const counted = 4; // the fifth is from a year with no edition

	assert.equal(original.ratedAlbumCount, original.totalAlbumsRated);
	assert.equal(combined.ratedAlbumCount, original.totalAlbumsRated + counted);
	assert.equal(combined.amazing.count, original.amazing.count + counted);
	assert.equal(combined.greatOrBetter.count, original.greatOrBetter.count + counted);
	// Shares are over the rated albums counted: the stated totals plus the discoveries.
	assert.equal(combined.amazing.share, combined.amazing.count / combined.ratedAlbumCount);
	assert.equal(
		combined.greatOrBetter.share,
		combined.greatOrBetter.count / combined.ratedAlbumCount
	);

	// Only the 5.0 bucket of the distribution moves.
	const bucket = (stats: typeof original, rating: number) =>
		stats.cumulativeDistribution.find((b) => b.rating === rating)?.count ?? 0;
	assert.equal(bucket(combined, 5), bucket(original, 5) + counted);
	for (const b of original.cumulativeDistribution.filter((b) => b.rating !== 5)) {
		assert.equal(bucket(combined, b.rating), b.count, `${b.rating} bucket`);
	}

	for (const point of combined.perYear) {
		const before = original.perYear.find((y) => y.year === point.year)!;
		const late = point.lateDiscoveryCount;
		assert.equal(point.ratedAlbumCount, before.totalAlbumsRated + late, `rated in ${point.year}`);
		assert.equal(point.amazing, before.amazing + late, `5.0 in ${point.year}`);
		assert.equal(point.greatOrBetter.count, before.greatOrBetter.count + late);
		if (late === 0) assert.deepEqual(point, before, `${point.year} has no discoveries`);
	}
});

test('a year counts its discoveries in the 5.0 bucket, over its stated total plus the discoveries', () => {
	const label = { en: 'x', 'pt-BR': 'x' };
	const year = {
		...years.years[0],
		totalAlbumsRated: 100, // deliberately not the bucket sum (30)
		ratingDistribution: [
			{ rating: 4.5, label, count: 10 },
			{ rating: 4, label, count: 20 }
		]
	};
	const plain = statistics.deriveYearStatistics(year, 90);
	assert.equal(plain.ratedAlbumCount, 100);
	assert.equal(plain.lateDiscoveryCount, 0);
	assert.deepEqual(plain.distribution, year.ratingDistribution);

	const counted = statistics.deriveYearStatistics(year, 90, 2);
	assert.equal(counted.totalAlbumsRated, 100, 'the stated total never changes');
	assert.equal(counted.delta, 10, 'the comparison is between the original lists');
	assert.equal(counted.ratedAlbumCount, 102, 'stated total + discoveries, never the bucket sum');
	assert.equal(counted.lateDiscoveryCount, 2);
	// A year without a 5.0 bucket gets one, in its place at the top.
	assert.deepEqual(
		counted.distribution.map((b) => [b.rating, b.count]),
		[
			[5, 2],
			[4.5, 10],
			[4, 20]
		]
	);
	assert.deepEqual(counted.amazing, { count: 2, share: 2 / 102 });
	assert.deepEqual(counted.greatOrBetter, { count: 32, share: 32 / 102 });

	// A year with a 5.0 bucket adds to it.
	const withFive = statistics.withLateDiscoveries(
		[
			{ rating: 5, label, count: 3 },
			{ rating: 4, label, count: 7 }
		],
		1
	);
	assert.deepEqual(
		withFive.map((b) => [b.rating, b.count]),
		[
			[5, 4],
			[4, 7]
		]
	);
	assert.deepEqual(
		statistics.withLateDiscoveries(year.ratingDistribution, 0),
		year.ratingDistribution
	);
});

test('the published discoveries join the collection under their release year, once each', () => {
	const original = acrossYears.getAcrossYearsStatistics(years.years)!;
	const combined = acrossYears.getAcrossYearsStatistics(years.years, late.lateDiscoveries)!;

	// The collection grows by exactly the discoveries; the lists they sit beside do not.
	assert.equal(combined.lateDiscoveryCount, stored.length);
	// Every discovery is one more album rated 5.0 (1,276 → 1,281 with the first five).
	assert.equal(combined.ratedAlbumCount, original.totalAlbumsRated + stored.length);
	assert.equal(combined.amazing.count, original.amazing.count + stored.length);
	assert.equal(combined.rankedAlbumCount, original.rankedAlbumCount);
	assert.equal(combined.collectionAlbumCount, original.rankedAlbumCount + stored.length);
	assert.equal(combined.totalAlbumsRated, original.totalAlbumsRated);

	// Each year gains the albums released in it, wherever and whenever they were discovered,
	// and keeps its own list and its own listening total.
	for (const point of combined.perYear) {
		const before = original.perYear.find((y) => y.year === point.year)!;
		assert.equal(
			point.lateDiscoveryCount,
			stored.filter((d) => d.releaseYear === point.year).length,
			`late discoveries filed under ${point.year}`
		);
		assert.equal(point.rankedCount, before.rankedCount, `ranked albums of ${point.year}`);
		assert.equal(point.bonusCount, before.bonusCount, `bonus albums of ${point.year}`);
		assert.equal(point.totalAlbumsRated, before.totalAlbumsRated, `albums rated in ${point.year}`);
		assert.equal(point.ratedAlbumCount, before.totalAlbumsRated + point.lateDiscoveryCount);
		assert.equal(point.amazing, before.amazing + point.lateDiscoveryCount);

		// The year page counts the same albums the same way.
		const data = years.years.find((y) => y.year === point.year)!;
		const yearly = statistics.getYearStatistics(data, point.lateDiscoveryCount);
		const plain = statistics.getYearStatistics(data);
		assert.equal(yearly.ratedAlbumCount, point.ratedAlbumCount);
		assert.equal(yearly.amazing.count, point.amazing);
		assert.equal(yearly.totalAlbumsRated, plain.totalAlbumsRated);
		assert.equal(yearly.delta, plain.delta, `comparison with the year before ${point.year}`);
	}
	assert.equal(
		combined.perYear.reduce((sum, y) => sum + y.lateDiscoveryCount, 0),
		stored.length
	);

	// Every genre count rises by the discoveries that carry the genre, and by nothing else.
	const albumsOf = (stats: typeof original, genre: string) =>
		stats.genres.find((g) => g.genre === genre)?.albums ?? 0;
	for (const genre of new Set(stored.flatMap((d) => d.primaryGenres))) {
		assert.equal(
			albumsOf(combined, genre) - albumsOf(original, genre),
			stored.filter((d) => d.primaryGenres.includes(genre)).length,
			genre
		);
	}
	const touched = new Set(stored.flatMap((d) => d.primaryGenres));
	for (const genre of original.genres) {
		if (!touched.has(genre.genre))
			assert.equal(albumsOf(combined, genre.genre), genre.albums, genre.genre);
	}
});

test('without late discoveries the statistics are the original lists alone', () => {
	const original = acrossYears.getAcrossYearsStatistics(years.years)!;
	assert.equal(original.lateDiscoveryCount, 0);
	assert.equal(original.collectionAlbumCount, original.rankedAlbumCount);
	assert.ok(original.recurringArtists.every((a) => a.lateDiscoveries === 0));
	assert.ok(original.perYear.every((y) => y.lateDiscoveryCount === 0));
	assert.deepEqual(acrossYears.getAcrossYearsStatistics(years.years, []), original);
});

test('late discoveries join the collection: album counts, artists and genres, counted once', () => {
	const fixture = syntheticDiscoveries();
	const original = acrossYears.getAcrossYearsStatistics(years.years)!;
	const combined = acrossYears.getAcrossYearsStatistics(years.years, fixture.discoveries)!;

	// Four of the five count; the one from an unpublished year does not.
	assert.equal(combined.lateDiscoveryCount, 4);
	assert.equal(combined.collectionAlbumCount, original.rankedAlbumCount + 4);
	assert.equal(
		combined.perYear.reduce((sum, y) => sum + y.lateDiscoveryCount, 0),
		4
	);

	const find = (stats: typeof original, artist: string) =>
		stats.recurringArtists.filter((a) => a.artist.toLowerCase() === artist.toLowerCase());
	const before = find(original, fixture.repeatArtist)[0];
	const [after, ...duplicates] = find(combined, fixture.repeatArtist);
	assert.equal(duplicates.length, 0, 'one row per artist, whatever the casing of the credit');
	assert.equal(after.appearances, before.appearances + 2);
	assert.equal(after.lateDiscoveries, 2);
	assert.equal(after.topFiveAppearances, before.topFiveAppearances);
	assert.deepEqual(after.years, before.years, 'a year already listed is not listed twice');
	assert.equal(after.artist, before.artist, 'the ranked spelling of the credit is kept');

	assert.equal(find(original, fixture.onceRankedArtist).length, 0);
	const promoted = find(combined, fixture.onceRankedArtist)[0];
	assert.equal(promoted.appearances, 2);
	assert.equal(promoted.lateDiscoveries, 1);
	assert.deepEqual(
		promoted.years,
		[...new Set([original.firstYear, fixture.onceRankedYear])].sort((a, b) => a - b)
	);
	assert.equal(find(combined, 'Synthetic Newcomer').length, 0);
	assert.equal(find(combined, 'Synthetic Outsider').length, 0);

	const genre = (stats: typeof original, name: string) =>
		stats.genres.find((g) => g.genre === name);
	const topBefore = genre(original, fixture.topGenre)!;
	const topAfter = genre(combined, fixture.topGenre)!;
	assert.equal(topAfter.albums, topBefore.albums + 2, 'once per album, even when listed twice');
	assert.equal(topAfter.share, topAfter.albums / combined.collectionAlbumCount);
	assert.equal(topBefore.share, topBefore.albums / original.rankedAlbumCount);
	assert.equal(genre(combined, 'Synthetic Genre')?.albums, 1);
	assert.equal(genre(original, 'Synthetic Genre'), undefined);
});
