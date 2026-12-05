/**
 * Late Discoveries: albums from published years that Dan only found after publishing
 * that year's list. "The lists are frozen in time. The discoveries never stop."
 *
 * One source, `lateDiscoveries.json`, feeds every view: the section on each annual
 * page, the aggregate `/late-discoveries` page and the collection statistics. Nothing
 * here touches a ranking: a discovery has no rank and never joins the original list.
 */
import type { LateDiscovery, LateDiscoveryRecord } from '#lib/types/lateDiscovery.js';
import { byMostRecentlyAdded } from '#lib/utils/lateDiscoveries.js';
import { resolveServiceLinks } from '#lib/utils/serviceLinks.js';
import { appleMusicSearchUrl, rymSearchUrl, spotifySearchUrl } from '#lib/utils/streaming.js';
import records from './lateDiscoveries.json';

/**
 * A stored record as the site renders it. Streaming links resolve exactly like a ranked
 * album's: an exact link wins, a missing one falls back to a search, `null` hides it.
 */
export function toLateDiscovery(record: LateDiscoveryRecord): LateDiscovery {
	const links = resolveServiceLinks(
		{
			spotifyUrl: spotifySearchUrl(record.artist, record.album),
			appleMusicUrl: appleMusicSearchUrl(record.artist, record.album)
		},
		record
	);
	return {
		slug: record.slug,
		artist: record.artist,
		album: record.album,
		artwork: record.artwork,
		primaryGenres: record.primaryGenres,
		spotifyUrl: links.spotify?.url,
		appleMusicUrl: links.appleMusic?.url,
		bandcampUrl: links.bandcamp?.url,
		rymUrl: record.rymUrl ?? rymSearchUrl(record.artist, record.album),
		releaseYear: record.releaseYear,
		discoveredYear: record.discoveredYear,
		comment: record.comment,
		addedOn: record.addedOn
	};
}

/** Every late discovery, most recently added first. */
export const lateDiscoveries: readonly LateDiscovery[] = byMostRecentlyAdded(
	(records as LateDiscoveryRecord[]).map(toLateDiscovery)
);

/** The discoveries filed under one release year, most recently added first. */
export function lateDiscoveriesFor(year: number): LateDiscovery[] {
	return lateDiscoveries.filter((d) => d.releaseYear === year);
}
