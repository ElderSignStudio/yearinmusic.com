/**
 * Search links for the services an album links to. These are fallbacks used until an exact
 * album URL is known; keep all search-URL construction here.
 */

/** Uses the bracketed Latin/alternate name when RYM shows one, e.g. "青葉市子 [Ichiko Aoba]". */
export function artistForSearch(artist: string): string {
	return /\[([^\]]+)\]/.exec(artist)?.[1]?.trim() || artist.trim();
}

export function streamingSearchQuery(artist: string, album: string): string {
	return `${artistForSearch(artist)} ${album}`.replace(/\s+/g, ' ').trim();
}

export function spotifySearchUrl(artist: string, album: string): string {
	return `https://open.spotify.com/search/${encodeURIComponent(streamingSearchQuery(artist, album))}`;
}

export function appleMusicSearchUrl(artist: string, album: string): string {
	return `https://music.apple.com/search?term=${encodeURIComponent(streamingSearchQuery(artist, album))}`;
}

/** RateYourMusic release search: the artwork's link when no exact RYM album page is known. */
export function rymSearchUrl(artist: string, album: string): string {
	return `https://rateyourmusic.com/search?searchterm=${encodeURIComponent(streamingSearchQuery(artist, album))}&searchtype=l`;
}
