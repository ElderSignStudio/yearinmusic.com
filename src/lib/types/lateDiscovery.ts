import type { AlbumEntry, Localized } from './year.js';

/**
 * A late discovery as stored in `src/lib/data/lateDiscoveries.json`: an album from a
 * published year that Dan only found after that year's list was published, and rated 5.0.
 * It is never ranked and never changes the original list; it is filed under its release
 * year. The rating is not stored: every late discovery is rated `LATE_DISCOVERY_RATING`.
 *
 * Written by `npm run add:late-discovery`; safe to edit by hand afterwards (a comment
 * or a discovery year added later, an exact streaming link).
 */
export interface LateDiscoveryRecord {
	/** Stable id (`artist-album`), also the artwork file name. Unique across discoveries. */
	slug: string;
	artist: string;
	album: string;
	/** Original release year: the annual page the album appears on. Must be a published year. */
	releaseYear: number;
	/** RateYourMusic primary genres, untranslated. Empty when they could not be confirmed. */
	primaryGenres: string[];
	/** Local path under `static/`: `/artwork/{releaseYear}/{slug}.webp`. */
	artwork: string;
	/** RateYourMusic album page. Absent = the artwork links to an RYM search for the album. */
	rymUrl?: string;
	/** Exact album page. Absent = search fallback; `null` = not on Spotify, no link shown. */
	spotifyUrl?: string | null;
	/** Exact album page. Absent = search fallback; `null` = not on Apple Music, no link shown. */
	appleMusicUrl?: string | null;
	/** Exact Bandcamp album page; there is no fallback. */
	bandcampUrl?: string;
	/** The year Dan discovered the album, when he said so. Never guessed. */
	discoveredYear?: number;
	/** Dan's own remark about the album, in both languages. Never written on his behalf. */
	comment?: Localized;
	/** Date the album was added to the website, `YYYY-MM-DD`. Drives the default order. */
	addedOn: string;
}

/** A late discovery as the site renders it: an unranked album entry plus its discovery details. */
export interface LateDiscovery extends AlbumEntry {
	slug: string;
	releaseYear: number;
	discoveredYear?: number;
	comment?: Localized;
	addedOn: string;
}
