/**
 * Cross-year statistics for the "Across the Years" page, derived entirely from the
 * published `YearData` so a newly registered year updates the page automatically.
 *
 * Rules: a year's `totalAlbumsRated` is its stated total and the denominator for its
 * shares; cumulative shares use the sum of those stated totals, never the sum of the
 * buckets (see `shareOfTotal`). Bonus albums are never counted in ranking-derived
 * statistics (recurring artists, Top 5 appearances, genres).
 *
 * Late discoveries are optional input. Passed in, each one counts under its release year
 * as an album rated 5.0 (the rule for every late discovery) and as part of the featured
 * collection:
 *   · ratings: rated-album counts (`ratedAlbumCount`), the 5.0 and 4.0+ counts and shares,
 *     and the distribution, the denominator being the stated totals plus the discoveries;
 *   · collection: repeat artists (as appearances and years, never as Top 5 placements)
 *     and genre frequencies.
 * Listening and ranking never change: the stated totals (`totalAlbumsRated`, per year and
 * overall), the busiest year, winners and Top 5 counts come from the original lists alone.
 * The page decides, section by section, which of the two sets of statistics to show.
 */
import type { LateDiscovery } from '#lib/types/lateDiscovery.js';
import type { Album, Localized, RatingBucket, YearData } from '#lib/types/year.js';
import { ratingLabel } from '#lib/data/ratingLabels.js';
import { shareOfTotal } from '#lib/utils/ratingShares.js';
import { deriveYearStatistics, type CountShare } from './statistics.js';

export interface YearPoint {
	year: number;
	accent: string;
	/** The original list's stated total: the year's listening. Never includes late discoveries. */
	totalAlbumsRated: number;
	/** Albums whose ratings are counted: the stated total plus the late discoveries passed in. */
	ratedAlbumCount: number;
	/** Albums rated exactly 5.0. */
	amazing: number;
	/** Albums rated 4.0 or higher, with its share of `ratedAlbumCount`. */
	greatOrBetter: CountShare;
	rankedCount: number;
	bonusCount: number;
	/** Late discoveries filed under this release year; 0 when none were passed in. */
	lateDiscoveryCount: number;
}

export interface RecurringArtist {
	/** The credit string as written, from the artist's most recent appearance. */
	artist: string;
	/** Ranked albums plus, when late discoveries are counted, the artist's late discoveries. */
	appearances: number;
	/** Chronological: the years of those albums. A late discovery counts under its release year. */
	years: number[];
	/** Ranking positions only; a late discovery is never a Top 5 placement. */
	topFiveAppearances: number;
	/** How many of the appearances are late discoveries. */
	lateDiscoveries: number;
}

export interface GenreFrequency {
	genre: string;
	/** Counted albums carrying the genre as a primary genre (at most once per album). */
	albums: number;
	/** Share of all counted albums: the ranked albums plus any late discoveries passed in. */
	share: number;
}

/** A superlative that may be shared: `items` holds every tied entry, in chronological or alphabetical order. */
export interface Superlative<T> {
	items: T[];
	tied: boolean;
}

/** Facts for the editorial callouts; the presentation layer turns them into sentences. */
export interface Highlights {
	/** Year(s) with the most albums rated in the original lists. */
	mostActive: Superlative<YearPoint> & { total: number };
	/** Year(s) with the highest share rated 4.0 or higher. */
	strongest: Superlative<YearPoint> & { share: number };
	/** Year(s) with the lowest share rated 4.0 or higher. */
	toughest: Superlative<YearPoint> & { share: number };
	/** Primary genre(s) on the most counted albums. */
	topGenre?: Superlative<GenreFrequency> & { albums: number };
	/** Artist(s) with the most appearances. */
	topArtist?: Superlative<RecurringArtist> & { appearances: number };
}

export interface Winner {
	year: number;
	accent: string;
	album: Album;
}

export interface AcrossYearsStatistics {
	firstYear: number;
	latestYear: number;
	yearCount: number;
	/** Sum of every year's official total: the original lists, never late discoveries. */
	totalAlbumsRated: number;
	/** Albums whose ratings are counted: `totalAlbumsRated` plus the late discoveries passed in. */
	ratedAlbumCount: number;
	/** Shares of `ratedAlbumCount`. */
	amazing: CountShare;
	greatOrBetter: CountShare;
	/** Chronological, earliest first. */
	perYear: YearPoint[];
	mostListenedYear: YearPoint;
	highestGreatOrBetterShareYear: YearPoint;
	/** Highest rating first. Shares are computed against `ratedAlbumCount` and may not sum to 100%. */
	cumulativeDistribution: RatingBucket[];
	/** Albums in the original rankings. Never includes bonus albums or late discoveries. */
	rankedAlbumCount: number;
	/** Late discoveries counted (in the ratings and the collection); 0 when none were passed in. */
	lateDiscoveryCount: number;
	/** The collection behind the artist and genre statistics: ranked albums plus late discoveries. */
	collectionAlbumCount: number;
	/** Artists with more than one appearance, most frequent first. */
	recurringArtists: RecurringArtist[];
	/** Most frequent primary genres across the collection. */
	genres: GenreFrequency[];
	/** Every year's #1, chronological. */
	winners: Winner[];
	highlights: Highlights;
}

/** Every item whose measure equals the extreme (max or min), keeping input order. */
function superlative<T>(
	items: readonly T[],
	measure: (item: T) => number,
	pick: 'max' | 'min'
): Superlative<T> {
	const values = items.map(measure);
	const extreme = pick === 'max' ? Math.max(...values) : Math.min(...values);
	const tiedItems = items.filter((_, i) => values[i] === extreme);
	return { items: tiedItems, tied: tiedItems.length > 1 };
}

function highlights(
	perYear: YearPoint[],
	genres: GenreFrequency[],
	artists: RecurringArtist[]
): Highlights {
	const mostActive = superlative(perYear, (y) => y.totalAlbumsRated, 'max');
	const strongest = superlative(perYear, (y) => y.greatOrBetter.share, 'max');
	const toughest = superlative(perYear, (y) => y.greatOrBetter.share, 'min');
	const topGenre = genres.length ? superlative(genres, (g) => g.albums, 'max') : undefined;
	const topArtist = artists.length ? superlative(artists, (a) => a.appearances, 'max') : undefined;
	return {
		mostActive: { ...mostActive, total: mostActive.items[0].totalAlbumsRated },
		strongest: { ...strongest, share: strongest.items[0].greatOrBetter.share },
		toughest: { ...toughest, share: toughest.items[0].greatOrBetter.share },
		topGenre: topGenre && { ...topGenre, albums: topGenre.items[0].albums },
		topArtist: topArtist && { ...topArtist, appearances: topArtist.items[0].appearances }
	};
}

function share(count: number, total: number): CountShare {
	return { count, share: shareOfTotal(count, total) };
}

/** Conservative identity for an artist credit: whitespace collapsed, case ignored. */
function artistKey(artist: string): string {
	return artist.trim().replace(/\s+/g, ' ').toLowerCase();
}

interface YearRatings {
	point: YearPoint;
	distribution: RatingBucket[];
}

function yearRatings(data: YearData, discoveries: readonly LateDiscovery[]): YearRatings {
	const late = discoveries.filter((d) => d.releaseYear === data.year).length;
	const stats = deriveYearStatistics(data, undefined, late);
	return {
		point: {
			year: data.year,
			accent: data.theme.accent,
			totalAlbumsRated: stats.totalAlbumsRated,
			ratedAlbumCount: stats.ratedAlbumCount,
			amazing: stats.amazing.count,
			greatOrBetter: stats.greatOrBetter,
			rankedCount: data.rankedAlbums.length,
			bonusCount: data.bonusAlbums.length,
			lateDiscoveryCount: late
		},
		distribution: stats.distribution
	};
}

/** Each year's distribution (late discoveries already added), summed bucket by bucket. */
function cumulativeDistribution(years: readonly YearRatings[]): RatingBucket[] {
	const counts = new Map<number, { count: number; label: Localized }>();
	for (const year of years) {
		for (const bucket of year.distribution) {
			const entry = counts.get(bucket.rating) ?? { count: 0, label: ratingLabel(bucket.rating) };
			entry.count += bucket.count;
			counts.set(bucket.rating, entry);
		}
	}
	return [...counts.entries()]
		.sort(([a], [b]) => b - a)
		.map(([rating, { count, label }]) => ({ rating, label, count }));
}

function recurringArtists(
	years: readonly YearData[],
	discoveries: readonly LateDiscovery[]
): RecurringArtist[] {
	const byKey = new Map<string, RecurringArtist>();
	const entryFor = (artist: string): RecurringArtist => {
		const key = artistKey(artist);
		const entry = byKey.get(key) ?? {
			artist,
			appearances: 0,
			years: [],
			topFiveAppearances: 0,
			lateDiscoveries: 0
		};
		byKey.set(key, entry);
		return entry;
	};
	for (const year of years) {
		for (const album of year.rankedAlbums) {
			const entry = entryFor(album.artist);
			entry.artist = album.artist; // chronological walk: keep the latest spelling
			entry.appearances += 1;
			if (!entry.years.includes(year.year)) entry.years.push(year.year);
			if (album.rank <= 5) entry.topFiveAppearances += 1;
		}
	}
	// One more appearance each, under the release year; the ranked spelling of a credit wins.
	for (const discovery of discoveries) {
		const entry = entryFor(discovery.artist);
		entry.appearances += 1;
		entry.lateDiscoveries += 1;
		if (!entry.years.includes(discovery.releaseYear)) {
			entry.years.push(discovery.releaseYear);
			entry.years.sort((a, b) => a - b);
		}
	}
	return [...byKey.values()]
		.filter((a) => a.appearances > 1)
		.sort(
			(a, b) =>
				b.appearances - a.appearances ||
				b.topFiveAppearances - a.topFiveAppearances ||
				b.years[b.years.length - 1] - a.years[a.years.length - 1] ||
				a.artist.localeCompare(b.artist)
		);
}

/** Genre frequencies over a set of albums, each album counting a genre at most once. */
function genreFrequencies(albums: readonly { primaryGenres: string[] }[]): GenreFrequency[] {
	const counts = new Map<string, number>();
	for (const album of albums) {
		for (const genre of new Set(album.primaryGenres)) {
			counts.set(genre, (counts.get(genre) ?? 0) + 1);
		}
	}
	return [...counts.entries()]
		.map(([genre, count]) => ({ genre, albums: count, share: count / Math.max(albums.length, 1) }))
		.sort((a, b) => b.albums - a.albums || a.genre.localeCompare(b.genre));
}

/**
 * `lateDiscoveries` is optional: omit it for the statistics of the original lists alone,
 * pass it to count the discoveries in the rating and collection statistics. Each counts
 * once, under its release year; discoveries from a year that is not published are ignored.
 */
export function getAcrossYearsStatistics(
	published: readonly YearData[],
	lateDiscoveries: readonly LateDiscovery[] = []
): AcrossYearsStatistics | undefined {
	const years = [...published].sort((a, b) => a.year - b.year);
	if (years.length === 0) return undefined;

	const publishedYears = new Set(years.map((y) => y.year));
	const discoveries = lateDiscoveries.filter((d) => publishedYears.has(d.releaseYear));
	const rankedAlbums = years.flatMap((y) => y.rankedAlbums);

	const ratings = years.map((y) => yearRatings(y, discoveries));
	const perYear = ratings.map((r) => r.point);
	const genres = genreFrequencies([...rankedAlbums, ...discoveries]);
	const artists = recurringArtists(years, discoveries);
	const totalAlbumsRated = perYear.reduce((sum, y) => sum + y.totalAlbumsRated, 0);
	const ratedAlbumCount = perYear.reduce((sum, y) => sum + y.ratedAlbumCount, 0);
	const amazingCount = perYear.reduce((sum, y) => sum + y.amazing, 0);
	const greatCount = perYear.reduce((sum, y) => sum + y.greatOrBetter.count, 0);
	const rankedAlbumCount = rankedAlbums.length;

	// Ties resolve to the earlier year, matching the chronological reading of the charts.
	const mostListenedYear = perYear.reduce((best, y) =>
		y.totalAlbumsRated > best.totalAlbumsRated ? y : best
	);
	const highestGreatOrBetterShareYear = perYear.reduce((best, y) =>
		y.greatOrBetter.share > best.greatOrBetter.share ? y : best
	);

	return {
		firstYear: years[0].year,
		latestYear: years[years.length - 1].year,
		yearCount: years.length,
		totalAlbumsRated,
		ratedAlbumCount,
		amazing: share(amazingCount, ratedAlbumCount),
		greatOrBetter: share(greatCount, ratedAlbumCount),
		perYear,
		mostListenedYear,
		highestGreatOrBetterShareYear,
		cumulativeDistribution: cumulativeDistribution(ratings),
		rankedAlbumCount,
		lateDiscoveryCount: discoveries.length,
		collectionAlbumCount: rankedAlbumCount + discoveries.length,
		recurringArtists: artists,
		genres,
		winners: years
			.filter((y) => y.rankedAlbums.length > 0)
			.map((y) => ({ year: y.year, accent: y.theme.accent, album: y.rankedAlbums[0] })),
		highlights: highlights(perYear, genres, artists)
	};
}
