/**
 * Derived yearly statistics, kept out of the visual components so the same
 * numbers can later feed a cross-year view.
 *
 * Data rules: the albums-rated total is the stated total from the yearly source and is
 * the denominator for every share, even when the rating buckets sum to something else
 * (see `shareOfTotal`); percentages are never copied from the source. Shares are
 * fractions (0–1) for `formatPercent`.
 *
 * Late discoveries are optional. Every late discovery is an album Dan rated 5.0 after the
 * year's list was published, so when they are counted each adds one album to the 5.0
 * bucket and one to the denominator (stated total + discoveries, still never the bucket
 * sum). The stated total itself and the comparison with the previous year are the
 * original list's and never change.
 */
import type { RatingBucket, YearData } from '#lib/types/year.js';
import { ratingLabel } from '#lib/data/ratingLabels.js';
import { LATE_DISCOVERY_RATING } from '#lib/utils/lateDiscoveries.js';
import { shareOfTotal } from '#lib/utils/ratingShares.js';
import { previousYearTotal } from './index.js';

export interface CountShare {
	count: number;
	/** Fraction of the albums whose ratings are counted (0–1). */
	share: number;
}

export interface YearStatistics {
	year: number;
	/** The original list's stated total. Never includes late discoveries. */
	totalAlbumsRated: number;
	/** Previous year's total when known (real data preferred, stored fallback otherwise). */
	previousYearAlbumsRated?: number;
	/** `total − previous` of the original lists, only when the previous total is known. */
	delta?: number;
	/** Late discoveries counted in the ratings below; 0 when none were passed in. */
	lateDiscoveryCount: number;
	/** Albums whose ratings are counted: the stated total plus the late discoveries. The denominator. */
	ratedAlbumCount: number;
	/** The rating buckets as written, with the late discoveries added to the 5.0 bucket. */
	distribution: RatingBucket[];
	/** Albums rated exactly 5.0 ("Amazing"). */
	amazing: CountShare;
	/** Albums rated 4.0, 4.5 or 5.0 ("Great or better"). */
	greatOrBetter: CountShare;
}

/**
 * `buckets` with `count` more albums at the late-discovery rating (5.0). A year whose
 * distribution has no 5.0 bucket gets one, in its place at the top.
 */
export function withLateDiscoveries(
	buckets: readonly RatingBucket[],
	count: number
): RatingBucket[] {
	if (count === 0) return [...buckets];
	const rating = LATE_DISCOVERY_RATING;
	if (!buckets.some((b) => b.rating === rating))
		return [{ rating, label: ratingLabel(rating), count }, ...buckets];
	return buckets.map((b) => (b.rating === rating ? { ...b, count: b.count + count } : b));
}

function countWhere(
	buckets: readonly RatingBucket[],
	predicate: (rating: number) => boolean
): number {
	return buckets
		.filter((bucket) => predicate(bucket.rating))
		.reduce((sum, bucket) => sum + bucket.count, 0);
}

function countShare(count: number, total: number): CountShare {
	return { count, share: shareOfTotal(count, total) };
}

/**
 * Pure derivation from a year's data, an optional previous-year total and the number of
 * late discoveries to count (each one album rated 5.0).
 */
export function deriveYearStatistics(
	data: YearData,
	previous?: number,
	lateDiscoveries = 0
): YearStatistics {
	const total = data.totalAlbumsRated;
	const rated = total + lateDiscoveries;
	const distribution = withLateDiscoveries(data.ratingDistribution, lateDiscoveries);
	return {
		year: data.year,
		totalAlbumsRated: total,
		previousYearAlbumsRated: previous,
		delta: previous === undefined ? undefined : total - previous,
		lateDiscoveryCount: lateDiscoveries,
		ratedAlbumCount: rated,
		distribution,
		amazing: countShare(
			countWhere(distribution, (r) => r === 5),
			rated
		),
		greatOrBetter: countShare(
			countWhere(distribution, (r) => r >= 4),
			rated
		)
	};
}

/** Statistics for a published year, resolving the previous-year total from the archive. */
export function getYearStatistics(data: YearData, lateDiscoveries = 0): YearStatistics {
	return deriveYearStatistics(data, previousYearTotal(data), lateDiscoveries);
}
