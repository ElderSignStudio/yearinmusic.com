/**
 * npm run check:overrides -- <year>
 * npm run check:overrides -- late
 *
 * Reports how many streaming links for a year are exact (hand-supplied) versus
 * search fallbacks, and validates the hand-authored file against the generated data.
 * The late discoveries filed under the year follow, checked the same way; `late` checks
 * every late discovery. A late discovery's links are hand-authored in its own record in
 * src/lib/data/lateDiscoveries.json, which nothing regenerates.
 * Read-only: never writes to src/lib/data/years/manual/ or lateDiscoveries.json.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { manualOverridesFor } from '../../src/lib/data/years/manual/index.ts';
import type { LateDiscoveryRecord } from '../../src/lib/types/lateDiscovery.ts';
import { invalidManualUrls, resolveServiceLinks } from '../../src/lib/utils/serviceLinks.ts';
import {
	appleMusicSearchUrl,
	rymSearchUrl,
	spotifySearchUrl
} from '../../src/lib/utils/streaming.ts';
import { generatedPath, projectRoot, readGenerated } from '../lib/generated.ts';

const OK = '✓';
const WARN = '⚠';
const FAIL = '✗';

const LATE_FILE = 'src/lib/data/lateDiscoveries.json';

async function readLateDiscoveries(): Promise<LateDiscoveryRecord[]> {
	return JSON.parse(
		await readFile(path.join(projectRoot, LATE_FILE), 'utf8')
	) as LateDiscoveryRecord[];
}

/**
 * The late discoveries' links, resolved exactly as the site resolves them: the record's
 * own link wins, a missing one falls back to a search, `null` hides the service.
 */
function lateReport(records: readonly LateDiscoveryRecord[], heading: string) {
	const status = (link: { status: string } | undefined) =>
		link ? (link.status === 'exact' ? 'exact' : 'search fallback') : 'hidden';
	const problems: string[] = [];
	const rows = records.map((record) => {
		const name = `${record.releaseYear} ${record.artist} — ${record.album}`;
		for (const p of invalidManualUrls(record)) problems.push(`${name}: ${p}`);
		const links = resolveServiceLinks(
			{
				spotifyUrl: spotifySearchUrl(record.artist, record.album),
				appleMusicUrl: appleMusicSearchUrl(record.artist, record.album)
			},
			record
		);
		const rym = record.rymUrl ? 'page' : `search (${rymSearchUrl(record.artist, record.album)})`;
		return `${links.spotify?.status === 'exact' && links.appleMusic?.status === 'exact' ? OK : WARN} ${name}\n    Spotify ${status(links.spotify)} · Apple Music ${status(links.appleMusic)} · RYM ${rym}${links.bandcamp ? ' · Bandcamp' : ''}`;
	});
	const lines = [
		'',
		heading,
		`Links live in each record of ${LATE_FILE} (nothing regenerates that file).`,
		...(rows.length ? rows : ['None.']),
		'',
		`Invalid late-discovery URLs: ${problems.length} ${problems.length ? FAIL : OK}`,
		...problems.map((p) => `${FAIL} ${p}`)
	];
	return { lines, problems: problems.length };
}

async function main() {
	const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
	if (arg === 'late') {
		const report = lateReport(await readLateDiscoveries(), 'LATE DISCOVERIES — STREAMING LINKS');
		console.log([...report.lines, ''].join('\n'));
		process.exit(report.problems ? 1 : 0);
	}
	if (!arg || !/^\d{4}$/.test(arg)) {
		console.error(
			'Usage: npm run check:overrides -- <year>   or   npm run check:overrides -- late'
		);
		process.exit(2);
	}
	const year = Number(arg);
	const data = await readGenerated(generatedPath(year));
	const manual = manualOverridesFor(year);
	const albums = [...data.albums].sort((a, b) => a.rank - b.rank);
	const label = (a: { rank: number; artist: string; album: string }) =>
		`#${String(a.rank).padStart(2, '0')} ${a.artist} — ${a.album}`;

	const counts = {
		spotifyExact: 0,
		spotifyFallback: 0,
		spotifyHidden: 0,
		appleExact: 0,
		appleFallback: 0,
		appleHidden: 0,
		bandcamp: 0
	};
	const problems: string[] = [];
	const missing: string[] = [];
	const generatedSlugs = new Set(albums.map((a) => a.slug));

	for (const album of albums) {
		const override = manual?.[album.slug];
		if (!override) missing.push(`${label(album)} → add key '${album.slug}'`);
		for (const p of override ? invalidManualUrls(override) : [])
			problems.push(`${label(album)}: ${p}`);
		const links = resolveServiceLinks(album, override);
		if (links.spotify?.status === 'exact') counts.spotifyExact++;
		else if (links.spotify) counts.spotifyFallback++;
		else counts.spotifyHidden++;
		if (links.appleMusic?.status === 'exact') counts.appleExact++;
		else if (links.appleMusic) counts.appleFallback++;
		else counts.appleHidden++;
		if (links.bandcamp) counts.bandcamp++;
	}
	const unknown = Object.keys(manual ?? {}).filter((slug) => !generatedSlugs.has(slug));

	const lines = [
		'',
		'YEAR IN MUSIC — MANUAL OVERRIDES',
		'',
		`Year: ${year}`,
		`Albums: ${albums.length}`,
		manual
			? `Manual file: src/lib/data/years/manual/${year}.ts`
			: `Manual file: none registered in manual/index.ts ${WARN}`,
		'',
		'Spotify:',
		`Exact: ${counts.spotifyExact}`,
		`Search fallback: ${counts.spotifyFallback}`,
		`Not on service (hidden): ${counts.spotifyHidden}`,
		'',
		'Apple Music:',
		`Exact: ${counts.appleExact}`,
		`Search fallback: ${counts.appleFallback}`,
		`Not on service (hidden): ${counts.appleHidden}`,
		'',
		'Bandcamp (optional, exact only):',
		`Linked: ${counts.bandcamp}`,
		'',
		`Invalid manual URLs: ${problems.length} ${problems.length ? FAIL : OK}`,
		`Unknown override slugs: ${unknown.length} ${unknown.length ? FAIL : OK}`,
		`Missing album override entries: ${missing.length} ${missing.length ? WARN : OK}`
	];
	if (problems.length)
		lines.push(
			'',
			'Invalid manual URLs (treated as fallback until fixed):',
			...problems.map((p) => `${FAIL} ${p}`)
		);
	if (unknown.length)
		lines.push(
			'',
			'Override keys that match no album in the generated data:',
			...unknown.map((s) => `${FAIL} '${s}'`)
		);
	if (missing.length)
		lines.push(
			'',
			'Albums without an override entry (fallback links are used):',
			...missing.map((m) => `${WARN} ${m}`)
		);
	const late = (await readLateDiscoveries()).filter((d) => d.releaseYear === year);
	const lateLines = late.length
		? lateReport(late, `Late discoveries filed under ${year}:`)
		: { lines: [], problems: 0 };
	lines.push(...lateLines.lines, '');
	console.log(lines.join('\n'));
	process.exit(problems.length || unknown.length || lateLines.problems ? 1 : 0);
}

main().catch((error: unknown) => {
	console.error(`\n${FAIL} ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
});
