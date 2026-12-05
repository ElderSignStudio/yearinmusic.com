/**
 * npm run lookup:album -- "<artist>" "<album>" [--rym <url>] [--spotify <url>] [--apple <url>]
 *
 * Read-only research for a late discovery: gathers and verifies what
 * `npm run add:late-discovery` needs, and writes nothing.
 *
 *   · whether the site already features the album (ranking, bonus or late discovery)
 *   · the original release year, from MusicBrainz (the release group's first release)
 *   · the RateYourMusic album page: the one passed with --rym (Dan usually gives it),
 *     compared with the one MusicBrainz links when it links one
 *   · the Apple Music album page, found through the iTunes Search API (or, when the search
 *     misses it, in the artist's catalogue there) and confirmed by reading the page itself
 *     (title, artist, date), plus a 1200px cover URL
 *   · any Spotify, Apple Music or Bandcamp link MusicBrainz lists, and a check of a
 *     Spotify link passed with --spotify against Spotify's own embed data
 *
 * A service often adds a suffix to a title ("Cobalt Core (Original Soundtrack)"). Such a
 * release is accepted and reported with the service's own title, so it can be told apart
 * from a live, deluxe or remixed edition; when nothing matches, the nearest titles found
 * are listed. The album keeps the title Dan gave.
 *
 * Not available to a script: RateYourMusic refuses automated requests, so RYM primary
 * genres (and an RYM page nobody supplied) come from a web search or from Dan; Spotify has
 * no keyless search, so an exact Spotify link comes from MusicBrainz, a web search limited
 * to open.spotify.com, or Dan. Whatever stays unknown is simply left out when adding. Every
 * source is optional: one that fails is reported and the others still run. Requests
 * identify themselves with a generic User-Agent and carry only the artist and album names.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type { LateDiscoveryRecord } from '../../src/lib/types/lateDiscovery.ts';
import { albumIdentity, findFeaturedAlbum } from '../../src/lib/utils/lateDiscoveries.ts';
import { nameKey } from '../enrich-artwork/sources.ts';
import { projectRoot } from '../lib/generated.ts';
import { siteModules } from '../lib/siteModules.ts';

const USER_AGENT = 'yearinmusic-site-builder/1.0';
const MUSICBRAINZ = 'https://musicbrainz.org/ws/2';
/** MusicBrainz asks anonymous clients for at most one request per second. */
const MUSICBRAINZ_PAUSE_MS = 1100;
const APPLE_STOREFRONTS = ['gb', 'us', 'br'];

type YearsModule = typeof import('../../src/lib/data/years/index.ts');

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A busy server gets a few more tries: MusicBrainz answers 503 with a short Retry-After
 * whenever it is shedding load, which is often.
 */
async function get(url: string): Promise<Response> {
	const tries = 5;
	for (let attempt = 1; ; attempt++) {
		const response = await fetch(url, {
			headers: { 'User-Agent': USER_AGENT },
			redirect: 'follow'
		});
		if (response.ok) return response;
		if (attempt === tries || ![429, 503].includes(response.status))
			throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`);
		const retryAfter = Number(response.headers.get('retry-after')) || 0;
		await sleep(Math.max(retryAfter * 1000, 1500 * attempt));
	}
}

const sameName = (a: string, b: string) => nameKey(a) === nameKey(b);

/** "Cobalt Core (Original Soundtrack)" → "Cobalt Core": a title without its bracketed suffixes. */
function withoutSuffix(title: string): string {
	let current = title.trim();
	for (;;) {
		const shorter = current.replace(/\s*[[(][^\]()[]*[\])]\s*$/, '').trim();
		if (!shorter || shorter === current) return current;
		current = shorter;
	}
}

/** How a title a service reports relates to the one asked for. */
type TitleMatch = 'exact' | 'suffix' | 'none';

function titleMatch(found: string, wanted: string): TitleMatch {
	if (sameName(found, wanted)) return 'exact';
	return sameName(withoutSuffix(found), withoutSuffix(wanted)) ? 'suffix' : 'none';
}

/** The exact match when there is one, otherwise the only (or first) suffix variant. */
function bestTitle<T>(items: readonly T[], title: (item: T) => string, wanted: string) {
	return (
		items.find((item) => titleMatch(title(item), wanted) === 'exact') ??
		items.find((item) => titleMatch(title(item), wanted) === 'suffix')
	);
}
const yearOf = (date: string | undefined) =>
	date ? Number(date.slice(0, 4)) || undefined : undefined;

// ---------------------------------------------------------------------------
// MusicBrainz

interface MusicBrainzFacts {
	id: string;
	title: string;
	artist: string;
	type: string;
	firstReleaseDate?: string;
	rymUrl?: string;
	links: string[];
}

interface MbReleaseGroup {
	id: string;
	title: string;
	'primary-type'?: string;
	'first-release-date'?: string;
	'artist-credit'?: { name: string; joinphrase?: string }[];
	relations?: { url?: { resource: string } }[];
}

interface MusicBrainzResult {
	facts?: MusicBrainzFacts;
	/** The release groups the search did return, when none of them is the album. */
	nearest: string[];
}

async function musicBrainz(artist: string, album: string): Promise<MusicBrainzResult> {
	const query = `releasegroup:"${album.replaceAll('"', '')}" AND artist:"${artist.replaceAll('"', '')}"`;
	const search = (await (
		await get(`${MUSICBRAINZ}/release-group/?query=${encodeURIComponent(query)}&fmt=json&limit=10`)
	).json()) as { 'release-groups'?: MbReleaseGroup[] };
	const credit = (g: MbReleaseGroup) =>
		(g['artist-credit'] ?? []).map((c) => c.name + (c.joinphrase ?? '')).join('');
	const groups = search['release-groups'] ?? [];
	const byArtist = groups.filter((g) => sameName(credit(g), artist));
	const match =
		bestTitle(byArtist, (g) => g.title, album) ?? groups.find((g) => sameName(g.title, album));
	if (!match)
		return {
			nearest: groups
				.slice(0, 5)
				.map((g) => `${credit(g)} — ${g.title} (${g['first-release-date'] ?? 'undated'})`)
		};

	await sleep(MUSICBRAINZ_PAUSE_MS);
	const group = (await (
		await get(`${MUSICBRAINZ}/release-group/${match.id}?inc=url-rels&fmt=json`)
	).json()) as MbReleaseGroup;
	await sleep(MUSICBRAINZ_PAUSE_MS);
	const releases = (await (
		await get(`${MUSICBRAINZ}/release?release-group=${match.id}&inc=url-rels&fmt=json&limit=50`)
	).json()) as { releases?: { relations?: { url?: { resource: string } }[] }[] };

	const urls = [
		...(group.relations ?? []),
		...(releases.releases ?? []).flatMap((r) => r.relations ?? [])
	].flatMap((r) => (r.url?.resource ? [r.url.resource] : []));
	const streaming =
		/open\.spotify\.com\/album\/|music\.apple\.com\/.*\/album\/|bandcamp\.com\/album\//;
	return {
		facts: {
			id: match.id,
			title: match.title,
			artist: credit(match),
			type: match['primary-type'] ?? 'unknown type',
			firstReleaseDate: group['first-release-date'] ?? match['first-release-date'],
			rymUrl: urls.find((u) => /rateyourmusic\.com\/release\//.test(u)),
			links: [...new Set(urls.filter((u) => streaming.test(u)))]
		},
		nearest: []
	};
}

// ---------------------------------------------------------------------------
// Apple Music

interface AppleFacts {
	url: string;
	title: string;
	artist: string;
	datePublished?: string;
	artworkUrl?: string;
	storefronts: string[];
}

interface ApplePage {
	/** The page's own canonical address, with the album's name in it. */
	url?: string;
	title: string;
	artist: string;
	datePublished?: string;
	image?: string;
}

/** What the album page itself says, from its JSON-LD. */
async function appleAlbumPage(url: string): Promise<ApplePage | undefined> {
	const html = await (await get(url)).text();
	const json = /<script[^>]*id="?schema:music-album"?[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
	if (!json) return undefined;
	const data = JSON.parse(json) as {
		name?: string;
		url?: string;
		image?: string;
		byArtist?: { name?: string } | { name?: string }[];
		datePublished?: string;
	};
	const by = Array.isArray(data.byArtist) ? data.byArtist[0] : data.byArtist;
	return data.name
		? {
				url: data.url,
				title: data.name,
				artist: by?.name ?? '',
				datePublished: data.datePublished,
				image: data.image
			}
		: undefined;
}

interface ItunesAlbum {
	wrapperType?: string;
	collectionId: number;
	collectionName: string;
	artistName: string;
}

const ITUNES = 'https://itunes.apple.com';

/**
 * The album id from the iTunes Search API. The album search misses some albums outright
 * (it returned nothing for "Moron Police A Boat on the Sea"), so a miss is followed by a
 * look through the artist's own catalogue. Apple appends " - EP" / " - Single" to short
 * releases, which keeps them from matching an album title.
 */
async function searchAppleAlbumId(artist: string, album: string): Promise<string | undefined> {
	const json = async <T>(url: string) => (await (await get(url)).json()) as { results?: T[] };
	const pick = (albums: readonly ItunesAlbum[]) =>
		bestTitle(
			albums.filter((r) => r.collectionName && sameName(r.artistName, artist)),
			(r) => r.collectionName,
			album
		);

	const term = encodeURIComponent(`${artist} ${album}`);
	const searched = await json<ItunesAlbum>(
		`${ITUNES}/search?term=${term}&entity=album&limit=10&country=gb`
	);
	const hit = pick(searched.results ?? []);
	if (hit) return String(hit.collectionId);

	const artists = await json<{ artistId: number; artistName: string }>(
		`${ITUNES}/search?term=${encodeURIComponent(artist)}&entity=musicArtist&limit=5&country=gb`
	);
	const performer = (artists.results ?? []).find((a) => sameName(a.artistName, artist));
	if (!performer) return undefined;
	const catalogue = await json<ItunesAlbum>(
		`${ITUNES}/lookup?id=${performer.artistId}&entity=album&limit=200&country=gb`
	);
	const listed = pick((catalogue.results ?? []).filter((r) => r.wrapperType === 'collection'));
	return listed ? String(listed.collectionId) : undefined;
}

/**
 * `known` is a link passed on the command line or listed by MusicBrainz; without one the
 * album is searched for. Either way the result is read from the album page itself, in the
 * first storefront that has it (the id is the same in all of them; the site links the UK one).
 */
async function appleMusic(
	artist: string,
	album: string,
	known: string | undefined
): Promise<AppleFacts | undefined> {
	const id =
		/music\.apple\.com\/(?:[a-z]{2}\/)?album\/(?:[^/?#]+\/)?(\d+)/i.exec(known ?? '')?.[1] ??
		(await searchAppleAlbumId(artist, album));
	if (!id) return undefined;
	const pages: { store: string; page: ApplePage }[] = [];
	for (const store of APPLE_STOREFRONTS) {
		const page = await appleAlbumPage(`https://music.apple.com/${store}/album/x/${id}`).catch(
			() => undefined
		);
		if (page) pages.push({ store, page });
	}
	if (pages.length === 0) return undefined;
	const { store, page } = pages[0];
	return {
		url: (page.url ?? `https://music.apple.com/${store}/album/x/${id}`).split('?')[0],
		title: page.title,
		artist: page.artist,
		datePublished: page.datePublished,
		artworkUrl: page.image?.replace(
			/\/\d+x\d+[a-z]*(?:-\d+)?\.(jpg|png|webp)$/,
			'/1200x1200bb.jpg'
		),
		storefronts: pages.map((p) => p.store)
	};
}

// ---------------------------------------------------------------------------
// Spotify

/** Title, artist and track count of an album as Spotify's own embed reports them. */
async function spotifyAlbum(
	url: string
): Promise<{ title: string; artist: string; tracks?: number } | undefined> {
	const id = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?album\/([A-Za-z0-9]+)/i.exec(url)?.[1];
	if (!id) return undefined;
	const html = await (await get(`https://open.spotify.com/embed/album/${id}`)).text();
	const json = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
	if (!json) return undefined;
	const entity = (
		JSON.parse(json) as {
			props?: {
				pageProps?: {
					state?: {
						data?: { entity?: { name?: string; subtitle?: string; trackList?: unknown[] } };
					};
				};
			};
		}
	).props?.pageProps?.state?.data?.entity;
	return entity?.name
		? { title: entity.name, artist: entity.subtitle ?? '', tracks: entity.trackList?.length }
		: undefined;
}

// ---------------------------------------------------------------------------

/** Runs one source; a failure becomes a line in the report instead of ending the lookup. */
async function attempt<T>(
	name: string,
	run: () => Promise<T>,
	notes: string[]
): Promise<T | undefined> {
	try {
		return await run();
	} catch (error) {
		notes.push(`${name} unavailable: ${error instanceof Error ? error.message : String(error)}`);
		return undefined;
	}
}

const quote = (value: string) => `"${value.replaceAll('"', '\\"')}"`;

async function main() {
	const { values, positionals } = parseArgs({
		options: { rym: { type: 'string' }, spotify: { type: 'string' }, apple: { type: 'string' } },
		allowPositionals: true
	});
	const [artist, album] = positionals.map((p) => p.trim());
	if (!artist || !album)
		throw new Error(
			'Usage: npm run lookup:album -- "<artist>" "<album>" [--rym <url>] [--spotify <url>] [--apple <url>]'
		);

	const site = await siteModules();
	let published: number[];
	let featured: string | undefined;
	try {
		const { years } = await site.load<YearsModule>('/src/lib/data/years/index.ts');
		published = years.map((y) => y.year);
		featured = findFeaturedAlbum({ artist, album }, years);
	} finally {
		await site.close();
	}
	const discoveries = JSON.parse(
		await readFile(path.join(projectRoot, 'src', 'lib', 'data', 'lateDiscoveries.json'), 'utf8')
	) as LateDiscoveryRecord[];
	if (discoveries.some((d) => albumIdentity(d.artist, d.album) === albumIdentity(artist, album)))
		featured = 'a late discovery already';

	const notes: string[] = [];
	const mbResult = await attempt('MusicBrainz', () => musicBrainz(artist, album), notes);
	const mb = mbResult?.facts;
	const mbApple = mb?.links.find((u) => u.includes('music.apple.com'));
	const mbSpotify = mb?.links.find((u) => u.includes('open.spotify.com'));
	const apple = await attempt(
		'Apple Music',
		() => appleMusic(artist, album, values.apple ?? mbApple),
		notes
	);
	const spotifyUrl = values.spotify ?? mbSpotify;
	const spotify = spotifyUrl
		? await attempt('Spotify', () => spotifyAlbum(spotifyUrl), notes)
		: undefined;

	const releaseYear = yearOf(mb?.firstReleaseDate);
	const appleYear = yearOf(apple?.datePublished);
	/** `ok` is false for a different album or artist; a suffixed title is accepted and named. */
	const verdict = (found: { title: string; artist: string }) => {
		const title = sameName(found.artist, artist) ? titleMatch(found.title, album) : 'none';
		return {
			ok: title !== 'none',
			text:
				title === 'exact'
					? 'matches'
					: title === 'suffix'
						? 'same title apart from the suffix: confirm it is this release, not a live, deluxe or remixed edition'
						: 'CHECK: differs'
		};
	};
	const sameRymPage = (a: string, b: string) =>
		a.replace(/[?#].*$/, '').replace(/\/$/, '') === b.replace(/[?#].*$/, '').replace(/\/$/, '');
	const givenRym = values.rym?.trim();
	const rymUrl = givenRym ?? mb?.rymUrl;
	const rymLine = givenRym
		? mb?.rymUrl
			? sameRymPage(givenRym, mb.rymUrl)
				? `${givenRym} (given; MusicBrainz links the same page)`
				: `${givenRym} (given)\n              CHECK: MusicBrainz links ${mb.rymUrl}`
			: `${givenRym} (given; MusicBrainz links none, so it is not confirmed here)`
		: (mb?.rymUrl ??
			'not linked from MusicBrainz: find it by web search, or leave it out (RYM search link)');
	// The album's own Bandcamp page when several are listed (an instrumental version, say).
	const bandcampPages = (mb?.links ?? []).filter((u) => /bandcamp\.com\/album\//.test(u));
	const bandcampNamed = bandcampPages.filter((u) =>
		sameName(u.replace(/[?#].*$/, '').replace(/^.*\/album\//, ''), album)
	);
	const bandcamp =
		bandcampNamed.length === 1
			? bandcampNamed[0]
			: bandcampPages.length === 1
				? bandcampPages[0]
				: undefined;

	const lines = [
		`${artist} — ${album}`,
		'',
		featured
			? `ALREADY ON THE SITE: ${featured}. It cannot be added as a late discovery.`
			: 'Not on the site yet.',
		'',
		mb
			? `MusicBrainz   ${mb.artist} — ${mb.title} (${mb.type}), first released ${mb.firstReleaseDate ?? 'date unknown'} (${verdict(mb).text})\n              https://musicbrainz.org/release-group/${mb.id}`
			: notes.some((n) => n.startsWith('MusicBrainz'))
				? 'MusicBrainz   could not be reached: run the lookup again before trusting the year'
				: `MusicBrainz   no matching release group${mbResult?.nearest.length ? `; nearest:\n              ${mbResult.nearest.join('\n              ')}` : ''}`,
		`RYM page      ${rymLine}`,
		'RYM genres    not readable by script: take the primary genres from the RYM page, or leave them out',
		apple
			? `Apple Music   ${apple.url}\n              ${apple.artist} — ${apple.title}, dated ${apple.datePublished ?? 'unknown'} (${verdict(apple).text}; resolves in: ${apple.storefronts.join(', ') || 'none checked'})`
			: "Apple Music   no confirmed album page (searched the album and the artist's catalogue)",
		`Cover         ${apple?.artworkUrl ?? 'no cover URL found: supply a file with --artwork or in imports/artwork/'}`,
		spotifyUrl
			? spotify
				? `Spotify       ${spotifyUrl}\n              ${spotify.artist} — ${spotify.title}${spotify.tracks ? `, ${spotify.tracks} tracks` : ''} (${verdict(spotify).text})`
				: `Spotify       ${spotifyUrl} could not be confirmed`
			: 'Spotify       no link known: web-search open.spotify.com for the album page and pass it with --spotify, or leave it out (search link)',
		...(mb?.links.length ? [`Other links   ${mb.links.join('\n              ')}`] : []),
		'',
		releaseYear
			? `Release year  ${releaseYear}${appleYear && appleYear !== releaseYear ? ` (Apple Music says ${appleYear}; a later date there is usually a reissue or a digital release, MusicBrainz's first release is the original)` : ''}${published.includes(releaseYear) ? '' : `\n              NOT A PUBLISHED YEAR: the site covers ${Math.min(...published)}–${Math.max(...published)}, so this album has no annual page`}`
			: `Release year  not established by MusicBrainz${appleYear ? ` (Apple Music says ${appleYear}; confirm it is the original release)` : ''}`,
		...notes.map((n) => `Note          ${n}`)
	];
	console.log(lines.join('\n'));

	if (!featured && releaseYear && published.includes(releaseYear)) {
		const spotifyOk = spotifyUrl !== undefined && spotify !== undefined && verdict(spotify).ok;
		const appleOk = apple !== undefined && verdict(apple).ok;
		const command = [
			'npm run add:late-discovery --',
			`--artist ${quote(artist)}`,
			`--album ${quote(album)}`,
			`--year ${releaseYear}`,
			rymUrl ? `--rym ${quote(rymUrl)}` : '',
			spotifyOk ? `--spotify ${quote(spotifyUrl)}` : '',
			appleOk ? `--apple ${quote(apple.url)}` : '',
			// The site shows Bandcamp for an album the streaming services do not carry.
			bandcamp && !spotifyOk && !appleOk ? `--bandcamp ${quote(bandcamp)}` : '',
			apple?.artworkUrl ? `--artwork ${quote(apple.artworkUrl)}` : ''
		].filter(Boolean);
		console.log(
			`\nSuggested, for an album Dan rated 5.0 (add --genres "A, B" from the RYM page; add --discovered and the comment options only when Dan gave them; drop --artwork when Dan supplied a cover in imports/artwork/):\n${command.join(' \\\n  ')}`
		);
	}
}

main().catch((error: unknown) => {
	console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
});
