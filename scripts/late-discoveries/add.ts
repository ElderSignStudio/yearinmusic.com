/**
 * npm run add:late-discovery -- --artist "<artist>" --album "<album>" --year <release year> [options]
 *
 * Adds one album to src/lib/data/lateDiscoveries.json, the single source behind the
 * "Late discoveries" section of its annual page, the /late-discoveries page and the
 * statistics. It never touches a ranking, and it refuses an album the site already
 * features (in a ranking, as a bonus album or as an earlier discovery).
 *
 * Every late discovery is an album Dan rated 5.0: the rating is implied, never stored,
 * and never needs to be given. `--rating` exists only as a guard: anything below 5.0 is
 * refused, because such an album is not a late discovery.
 *
 *   --year <yyyy>            original release year; must be a published edition
 *   --genres "A, B"          RateYourMusic primary genres, as written on RYM
 *   --rym <url>              RateYourMusic album page (the artwork links to it)
 *   --spotify <url|none>     exact album page; `none` = not on Spotify, hide the link
 *   --apple <url|none>       exact album page (never geo.music.apple.com); `none` hides it
 *   --bandcamp <url>         exact album page
 *   --artwork <file|url>     cover image; otherwise a file Dan put in imports/artwork/ is
 *                            used (see below)
 *   --discovered <yyyy>      the year Dan discovered it, only when he said so
 *   --comment-en "<text>"    Dan's own remark, both languages together, only when he
 *   --comment-pt "<text>"    wrote one
 *   --rating <n>             optional check of Dan's RYM rating; only 5.0 is accepted
 *   --added <yyyy-mm-dd>     date added to the site (default: today)
 *   --dry-run                validate and report, write nothing
 *
 * Whatever is left out stays out: no genres, a search link in place of an exact streaming
 * link, an RYM search in place of the album page. Nothing is guessed. The cover is stored
 * like every other (static/artwork/{year}/{slug}.webp, at most 1200px, never enlarged).
 *
 * A supplied cover is found in either of two folders, and the original stays where it is:
 *   · imports/artwork/Late Discoveries/, named after the artist ("Moron Police.jpeg"), the
 *     album title, "Artist - Album" or the slug. An artist's name alone is accepted only
 *     for the artist's first late discovery; after that the file must name the album.
 *   · imports/artwork/{year}/, named after the slug or the album title (never the artist
 *     alone: that folder holds the covers of the year's ranking).
 * Two files that fit the same album stop the script; pass --artwork to choose.
 * This script is offline apart from an `--artwork` URL; `npm run lookup:album` gathers
 * and verifies the facts to pass in.
 */
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import prettier from 'prettier';
import type { LateDiscoveryRecord } from '../../src/lib/types/lateDiscovery.ts';
import {
	artworkPathFor,
	LATE_DISCOVERY_RATING,
	validateLateDiscoveries
} from '../../src/lib/utils/lateDiscoveries.ts';
import { albumSlug } from '../../src/lib/utils/slug.ts';
import {
	HIGH_RES_EDGE,
	inspect,
	isSquare,
	MIN_EDGE,
	normalizeToWebp
} from '../enrich-artwork/image.ts';
import {
	findManualOverride,
	findNamedImages,
	nameKey,
	titleVariants
} from '../enrich-artwork/sources.ts';
import { importsDir, projectRoot } from '../lib/generated.ts';
import { siteModules } from '../lib/siteModules.ts';

const DATA_FILE = path.join(projectRoot, 'src', 'lib', 'data', 'lateDiscoveries.json');
const USER_AGENT = 'yearinmusic-site-builder/1.0';
const USAGE =
	'Usage: npm run add:late-discovery -- --artist "<artist>" --album "<album>" --year <release year> [--genres "A, B"] [--rym <url>] [--spotify <url|none>] [--apple <url|none>] [--bandcamp <url>] [--artwork <file|url>] [--discovered <year>] [--comment-en "<text>" --comment-pt "<text>"] [--rating 5] [--added <yyyy-mm-dd>] [--dry-run]';

type YearsModule = typeof import('../../src/lib/data/years/index.ts');

function readOptions() {
	const { values } = parseArgs({
		options: {
			artist: { type: 'string' },
			album: { type: 'string' },
			year: { type: 'string' },
			genres: { type: 'string' },
			rym: { type: 'string' },
			spotify: { type: 'string' },
			apple: { type: 'string' },
			bandcamp: { type: 'string' },
			artwork: { type: 'string' },
			discovered: { type: 'string' },
			'comment-en': { type: 'string' },
			'comment-pt': { type: 'string' },
			rating: { type: 'string' },
			added: { type: 'string' },
			'dry-run': { type: 'boolean', default: false }
		}
	});
	return values;
}

function wholeYear(value: string, name: string): number {
	if (!/^\d{4}$/.test(value))
		throw new Error(`${name} must be a four-digit year (found "${value}")`);
	return Number(value);
}

/** Drops tracking parameters and fragments; a link is stored as the plain album page. */
function withoutQuery(value: string): string {
	try {
		const url = new URL(value.trim());
		url.search = '';
		url.hash = '';
		return url.href;
	} catch {
		return value.trim();
	}
}

/** `https://open.spotify.com/album/<id>`, whatever locale prefix or `?si=` the share link had. */
function cleanSpotifyUrl(value: string): string {
	const id = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?album\/([A-Za-z0-9]+)/i.exec(value)?.[1];
	return id ? `https://open.spotify.com/album/${id}` : withoutQuery(value);
}

/** An exact link, `null` for "not on this service", or undefined when nothing was passed. */
function serviceLink(
	value: string | undefined,
	clean: (url: string) => string
): string | null | undefined {
	if (value === undefined || value.trim() === '') return undefined;
	return value.trim().toLowerCase() === 'none' ? null : clean(value);
}

/** Refuses any rating but 5.0: only albums rated 5.0 become late discoveries. */
function checkRating(value: string | undefined, label: string): void {
	if (value === undefined || value.trim() === '') return;
	const rating = Number(value.trim().replace(',', '.'));
	if (rating !== LATE_DISCOVERY_RATING)
		throw new Error(
			`${label} is rated ${value.trim()}. Late discoveries are only albums rated ${LATE_DISCOVERY_RATING.toFixed(1)} on RateYourMusic, so it is not added.`
		);
}

function today(): string {
	return new Intl.DateTimeFormat('en-CA').format(new Date());
}

interface Cover {
	data: Buffer;
	label: string;
}

/** The folder Dan drops late-discovery covers into, however it is capitalised or hyphenated. */
async function lateDiscoveriesFolder(): Promise<string | undefined> {
	const root = path.join(importsDir, 'artwork');
	const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
	const folder = entries.find((e) => e.isDirectory() && nameKey(e.name) === 'late-discoveries');
	return folder && path.join(root, folder.name);
}

/**
 * A cover in imports/artwork/Late Discoveries/. The most specific name wins: the slug or
 * "Artist - Album", then the album title, then the artist. A file named after the artist
 * alone says nothing about which album it shows, so it is only trusted for the artist's
 * first late discovery; a later one would otherwise silently reuse the earlier cover.
 */
async function findInLateDiscoveriesFolder(
	record: LateDiscoveryRecord,
	existing: readonly LateDiscoveryRecord[]
): Promise<Cover | undefined> {
	const dir = await lateDiscoveriesFolder();
	if (!dir) return undefined;
	const artistKey = nameKey(record.artist);
	const firstByArtist = existing.every((d) => nameKey(d.artist) !== artistKey);
	const tiers = [
		[record.slug, nameKey(`${record.artist} ${record.album}`)],
		titleVariants(record.album).map(nameKey),
		firstByArtist ? [artistKey] : []
	];
	for (const keys of tiers) {
		const files = await findNamedImages(dir, keys);
		if (files.length > 1)
			throw new Error(
				`More than one cover fits ${record.artist} — ${record.album}: ${files.map((f) => `imports/${f.label}`).join(', ')}. Pass the right one with --artwork.`
			);
		if (files.length === 1) return { data: files[0].data, label: `imports/${files[0].label}` };
	}
	return undefined;
}

async function findCover(
	source: string | undefined,
	record: LateDiscoveryRecord,
	existing: readonly LateDiscoveryRecord[]
): Promise<Cover | undefined> {
	if (source && /^https?:\/\//.test(source)) {
		const response = await fetch(source, { headers: { 'User-Agent': USER_AGENT } });
		if (!response.ok) throw new Error(`--artwork ${source}: HTTP ${response.status}`);
		return { data: Buffer.from(await response.arrayBuffer()), label: source };
	}
	if (source) return { data: await readFile(path.resolve(source)), label: source };
	const dedicated = await findInLateDiscoveriesFolder(record, existing);
	if (dedicated) return dedicated;
	// In the year's own folder: a file named after the slug or the album title (never the
	// artist alone: that folder holds the covers of the year's ranking).
	const supplied = await findManualOverride({
		year: record.releaseYear,
		slug: record.slug,
		keys: titleVariants(record.album).map(nameKey)
	});
	return supplied && { data: supplied.data, label: `imports/${supplied.label}` };
}

/** Stores the cover, or keeps the one already in place. Returns a line for the report. */
async function storeCover(
	cover: Cover | undefined,
	record: LateDiscoveryRecord,
	dryRun: boolean
): Promise<string> {
	const outFile = path.join(projectRoot, 'static', record.artwork);
	if (!cover) {
		const existing = await stat(outFile).catch(() => undefined);
		if (existing?.isFile()) return `kept ${path.relative(projectRoot, outFile)}`;
		throw new Error(
			`No cover found for ${record.slug}. Pass --artwork <file|url>, or save one in "imports/artwork/Late Discoveries/" named after the album ("${record.album}.jpg") or, for an artist's first late discovery, the artist`
		);
	}
	const source = await inspect(cover.data);
	if (!source) throw new Error(`${cover.label} is not a readable image`);
	if (Math.min(source.width, source.height) < MIN_EDGE)
		throw new Error(`${cover.label} is too small to use (${source.width}×${source.height})`);
	const notes = [
		isSquare(source) ? '' : 'NOT SQUARE',
		Math.min(source.width, source.height) < HIGH_RES_EDGE ? 'low resolution' : ''
	].filter(Boolean);
	const summary = `${cover.label} (${source.width}×${source.height}${notes.length ? `, ${notes.join(', ')}` : ''})`;
	if (dryRun) return `would store ${summary}`;
	await mkdir(path.dirname(outFile), { recursive: true });
	const stored = await normalizeToWebp(cover.data, outFile);
	return `${summary} → ${path.relative(projectRoot, outFile)} (${stored.width}×${stored.height})`;
}

async function writeRecords(records: readonly LateDiscoveryRecord[]): Promise<void> {
	const json = JSON.stringify(records, null, '\t') + '\n';
	const config = (await prettier.resolveConfig(DATA_FILE)) ?? {};
	await writeFile(
		DATA_FILE,
		await prettier.format(json, { ...config, filepath: DATA_FILE }),
		'utf8'
	);
}

async function main() {
	const options = readOptions();
	const artist = options.artist?.trim();
	const album = options.album?.trim();
	if (!artist || !album || !options.year) throw new Error(USAGE);

	checkRating(options.rating, `${artist} — ${album}`);
	const releaseYear = wholeYear(options.year, '--year');
	const slug = albumSlug(artist, album);
	const commentEn = options['comment-en']?.trim();
	const commentPt = options['comment-pt']?.trim();
	if (!commentEn !== !commentPt)
		throw new Error('A comment needs both --comment-en and --comment-pt (or neither).');

	// Key order is the order of the stored record; absent values are left out entirely.
	const record: LateDiscoveryRecord = {
		slug,
		artist,
		album,
		releaseYear,
		primaryGenres: (options.genres ?? '')
			.split(',')
			.map((g) => g.trim())
			.filter(Boolean),
		artwork: artworkPathFor(releaseYear, slug),
		rymUrl: options.rym?.trim() ? withoutQuery(options.rym) : undefined,
		spotifyUrl: serviceLink(options.spotify, cleanSpotifyUrl),
		appleMusicUrl: serviceLink(options.apple, withoutQuery),
		bandcampUrl: options.bandcamp?.trim() ? withoutQuery(options.bandcamp) : undefined,
		discoveredYear: options.discovered ? wholeYear(options.discovered, '--discovered') : undefined,
		comment: commentEn && commentPt ? { 'pt-BR': commentPt, en: commentEn } : undefined,
		addedOn: options.added?.trim() || today()
	};

	const existing = JSON.parse(await readFile(DATA_FILE, 'utf8')) as LateDiscoveryRecord[];
	const records = [...existing, record];

	// The published years as the site composes them, so duplicates are checked against the
	// credits and links the pages actually show.
	const site = await siteModules();
	let problems: string[];
	try {
		const { years } = await site.load<YearsModule>('/src/lib/data/years/index.ts');
		problems = validateLateDiscoveries(records, years);
	} finally {
		await site.close();
	}
	if (problems.length) throw new Error(`Not added:\n${problems.map((p) => `  · ${p}`).join('\n')}`);

	const dryRun = options['dry-run'];
	const coverLine = await storeCover(
		await findCover(options.artwork?.trim(), record, existing),
		record,
		dryRun
	);
	if (!dryRun) await writeRecords(records);

	const link = (value: string | null | undefined, fallback: string) =>
		value === null ? 'hidden (not on the service)' : (value ?? fallback);
	console.log(
		[
			`${dryRun ? 'Dry run, nothing written' : 'Added'}: ${artist} — ${album} (${releaseYear})`,
			`  slug        ${slug}`,
			`  cover       ${coverLine}`,
			`  genres      ${record.primaryGenres.join(' · ') || 'none given (the line is simply omitted)'}`,
			`  rating      ${LATE_DISCOVERY_RATING.toFixed(1)} (every late discovery; not stored)`,
			`  RYM         ${record.rymUrl ?? 'not given: the artwork links to an RYM search'}`,
			`  Spotify     ${link(record.spotifyUrl, 'not given: search link')}`,
			`  Apple Music ${link(record.appleMusicUrl, 'not given: search link')}`,
			`  Bandcamp    ${record.bandcampUrl ?? '—'}`,
			`  discovered  ${record.discoveredYear ?? 'not specified'}`,
			`  comment     ${record.comment ? 'yes (en + pt-BR)' : 'none'}`,
			`  added on    ${record.addedOn}`,
			`  appears on  /${releaseYear}#late-discoveries · /late-discoveries · /stats (collection)`,
			...(dryRun ? [] : ['Next: npm test && npm run lint && npm run check && npm run build'])
		].join('\n')
	);
}

main().catch((error: unknown) => {
	console.error(`\n✗ ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
});
