/**
 * The rules for Late Discoveries that do not depend on the site's data: ordering, album
 * identity and validation. Relative `.ts` imports only, so `npm run add:late-discovery`
 * and `npm test` can run this file directly under Node.
 *
 * A late discovery is an album from a published year that Dan found after publishing
 * that year's list and rated 5.0 on RateYourMusic. It never enters a ranking and never
 * duplicates an album the site already features, in an original selection or as another
 * discovery.
 */
import type { LateDiscoveryRecord } from '../types/lateDiscovery.ts';
import { invalidManualUrls } from './serviceLinks.ts';
import { albumSlug } from './slug.ts';

/**
 * The rating of every late discovery. An editorial rule, not a default: only albums Dan
 * rated 5.0 ("Amazing") become late discoveries, so the rating is never stored per record
 * and a lower one is refused. A rating, never a rank: a discovery has no position.
 */
export const LATE_DISCOVERY_RATING = 5;

/**
 * Whether a statistics section counts the late discoveries when its page opens. `/stats`
 * describes the collection as it stands now, so its switches start on; a year page is that
 * year's snapshot, so its switch starts off. Visitors can flip each section's switch.
 */
export const LATE_DISCOVERIES_COUNTED_BY_DEFAULT = { acrossYears: true, year: false } as const;

/** Most recently added first; within one day, the entry written last comes first. */
export function byMostRecentlyAdded<T extends { addedOn: string }>(items: readonly T[]): T[] {
	return items
		.map((item, index) => ({ item, index }))
		.sort((a, b) => b.item.addedOn.localeCompare(a.item.addedOn) || b.index - a.index)
		.map(({ item }) => item);
}

/** What duplicate detection needs to know about an album the site already features. */
export interface FeaturedAlbumRef {
	artist: string;
	album: string;
	rymUrl?: string;
	spotifyUrl?: string | null;
	appleMusicUrl?: string | null;
}

/** A published year's original selections, as far as these rules are concerned. */
export interface PublishedYearRef {
	year: number;
	rankedAlbums: readonly FeaturedAlbumRef[];
	bonusAlbums: readonly FeaturedAlbumRef[];
}

/** Loose identity of an album: artist and title with case, accents and punctuation ignored. */
export function albumIdentity(artist: string, album: string): string {
	return albumSlug(artist, album);
}

/**
 * Identities an exact link gives an album: the Spotify album id, the Apple Music album
 * id (the same in every storefront) and the RYM release path. Search links carry none.
 */
function linkIdentities(ref: FeaturedAlbumRef): string[] {
	const keys: string[] = [];
	const spotify = /open\.spotify\.com\/album\/([A-Za-z0-9]+)/.exec(ref.spotifyUrl ?? '')?.[1];
	if (spotify) keys.push(`spotify:${spotify}`);
	const apple = /music\.apple\.com\/(?:[a-z]{2}\/)?album\/(?:[^/?#]+\/)?(\d+)/i.exec(
		ref.appleMusicUrl ?? ''
	)?.[1];
	if (apple) keys.push(`apple:${apple}`);
	const rym = /rateyourmusic\.com(\/release\/[^/]+\/[^/]+\/[^/?#]+)/i.exec(ref.rymUrl ?? '')?.[1];
	if (rym) keys.push(`rym:${rym.toLowerCase()}`);
	return keys;
}

function sameAlbum(a: FeaturedAlbumRef, b: FeaturedAlbumRef): boolean {
	if (albumIdentity(a.artist, a.album) === albumIdentity(b.artist, b.album)) return true;
	const links = new Set(linkIdentities(a));
	return linkIdentities(b).some((key) => links.has(key));
}

/** Where the site already features an album, as a phrase for an error message. */
export function findFeaturedAlbum(
	album: FeaturedAlbumRef,
	years: readonly PublishedYearRef[]
): string | undefined {
	for (const year of years) {
		const ranked = year.rankedAlbums.findIndex((a) => sameAlbum(a, album));
		if (ranked >= 0) return `#${ranked + 1} in the ${year.year} ranking`;
		if (year.bonusAlbums.some((a) => sameAlbum(a, album))) return `a bonus album of ${year.year}`;
	}
	return undefined;
}

export function artworkPathFor(releaseYear: number, slug: string): string {
	return `/artwork/${releaseYear}/${slug}.webp`;
}

function isIsoDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isFilled(value: unknown): value is string {
	return typeof value === 'string' && value.trim() !== '';
}

/**
 * Every rule a stored discovery must satisfy, checked against the published years.
 * Returns one message per problem; an empty list means the data is sound.
 */
export function validateLateDiscoveries(
	records: readonly LateDiscoveryRecord[],
	years: readonly PublishedYearRef[]
): string[] {
	const problems: string[] = [];
	const publishedYears = new Set(years.map((y) => y.year));

	records.forEach((record, index) => {
		const name = isFilled(record.slug) ? record.slug : `entry ${index + 1}`;
		const fail = (message: string) => problems.push(`${name}: ${message}`);

		if (!isFilled(record.artist)) fail('artist is missing');
		if (!isFilled(record.album)) fail('album is missing');
		if (isFilled(record.artist) && isFilled(record.album)) {
			const expected = albumSlug(record.artist, record.album);
			if (record.slug !== expected) fail(`slug should be "${expected}"`);
		}

		if (!Number.isInteger(record.releaseYear) || !publishedYears.has(record.releaseYear))
			fail(
				`releaseYear ${record.releaseYear} has no published edition (late discoveries belong to a published year)`
			);
		else if (record.artwork !== artworkPathFor(record.releaseYear, record.slug))
			fail(`artwork should be "${artworkPathFor(record.releaseYear, record.slug)}"`);

		if (!Array.isArray(record.primaryGenres) || !record.primaryGenres.every(isFilled))
			fail('primaryGenres must be a list of genre names (it may be empty)');
		else if (new Set(record.primaryGenres).size !== record.primaryGenres.length)
			fail('primaryGenres lists a genre twice');

		for (const problem of invalidManualUrls(record)) fail(problem);

		if (!isFilled(record.addedOn) || !isIsoDate(record.addedOn))
			fail(`addedOn must be a real date written YYYY-MM-DD (found "${record.addedOn}")`);

		if (record.discoveredYear !== undefined) {
			if (!Number.isInteger(record.discoveredYear)) fail('discoveredYear must be a whole year');
			else if (record.discoveredYear < record.releaseYear)
				fail(
					`discoveredYear ${record.discoveredYear} is before the release year ${record.releaseYear}`
				);
			else if (
				isIsoDate(record.addedOn) &&
				record.discoveredYear > Number(record.addedOn.slice(0, 4))
			)
				fail(
					`discoveredYear ${record.discoveredYear} is after the album was added (${record.addedOn})`
				);
		}

		if (record.comment !== undefined) {
			if (!isFilled(record.comment?.en) || !isFilled(record.comment?.['pt-BR']))
				fail('comment needs both an English and a Brazilian Portuguese text');
		}

		// The rating is implied, never stored; a hand-written one may only restate the rule.
		const rating = (record as { rating?: unknown }).rating;
		if (rating !== undefined && rating !== LATE_DISCOVERY_RATING)
			fail(
				`rating ${String(rating)}: every late discovery is an album rated ${LATE_DISCOVERY_RATING.toFixed(1)}, so this album cannot be one (leave the rating out)`
			);

		const featured = findFeaturedAlbum(record, years);
		if (featured) fail(`is already featured as ${featured}; it cannot also be a late discovery`);

		const earlier = records.slice(0, index).find((other) => sameAlbum(other, record));
		if (earlier) fail(`duplicates the late discovery "${earlier.slug}"`);
	});

	return problems;
}
