/**
 * Social-card cache busting: metadata points at `/social/{name}.jpg?v={hash of the file}`,
 * the manifest matches the cards on disk byte for byte, and page URLs stay clean.
 */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { contentVersion } from '../scripts/lib/contentVersion.ts';
import manifest from '../src/lib/data/socialCards.json' with { type: 'json' };
import { siteModules, type SiteModules } from '../scripts/lib/siteModules.ts';

type SeoModule = typeof import('../src/lib/seo.ts');
type YearsModule = typeof import('../src/lib/data/years/index.ts');
type SpecialModule = typeof import('../src/lib/data/specialEditions.ts');

const SOCIAL_DIR = new URL('../static/social/', import.meta.url);
const ORIGIN = 'https://yearinmusic.com';
const versions: Record<string, string> = manifest;

let site: SiteModules;
let seo: SeoModule;
let years: YearsModule;
let special: SpecialModule;

before(async () => {
	site = await siteModules();
	seo = await site.load<SeoModule>('/src/lib/seo.ts');
	years = await site.load<YearsModule>('/src/lib/data/years/index.ts');
	special = await site.load<SpecialModule>('/src/lib/data/specialEditions.ts');
});

after(() => site?.close());

test('the content version is a deterministic 10-character hash that follows the bytes', () => {
	const bytes = new Uint8Array([1, 2, 3, 4, 5]);
	assert.match(contentVersion(bytes), /^[0-9a-f]{10}$/);
	assert.equal(contentVersion(bytes), contentVersion(new Uint8Array([1, 2, 3, 4, 5])));
	assert.notEqual(contentVersion(bytes), contentVersion(new Uint8Array([1, 2, 3, 4, 6])));
});

test('every manifest version matches the card on disk (run generate:social after editing a card)', async () => {
	for (const [file, version] of Object.entries(versions)) {
		const bytes = await readFile(new URL(file, SOCIAL_DIR));
		assert.equal(version, contentVersion(bytes), `${file} changed without regenerating`);
	}
});

test('every card on disk is in the manifest, and every page has both formats', async () => {
	const onDisk = (await readdir(SOCIAL_DIR)).filter((f) => f.endsWith('.jpg')).sort();
	assert.deepEqual(Object.keys(versions).sort(), onDisk);
	const pages = [
		...years.years.map((y) => String(y.year)),
		...special.specialEditions.map((e) => e.slug),
		'stats',
		'late-discoveries'
	];
	for (const name of pages) {
		assert.ok(versions[`${name}.jpg`], `${name}.jpg missing`);
		assert.ok(versions[`${name}-square.jpg`], `${name}-square.jpg missing`);
	}
});

test('year metadata versions both images and keeps the page URL clean', () => {
	for (const data of years.years) {
		const meta = seo.yearMeta(data);
		const name = String(data.year);
		assert.equal(
			meta.image,
			`${ORIGIN}/social/${name}-square.jpg?v=${versions[`${name}-square.jpg`]}`
		);
		assert.equal(meta.twitterImage, `${ORIGIN}/social/${name}.jpg?v=${versions[`${name}.jpg`]}`);
		assert.deepEqual([meta.imageWidth, meta.imageHeight], [1200, 1200]);
		assert.equal(meta.url, `${ORIGIN}/${name}`);
	}
});

test('stats, late-discoveries and special-edition metadata are versioned the same way', () => {
	const stats = seo.statsMeta({ yearCount: years.years.length }, undefined);
	assert.equal(stats.image, `${ORIGIN}/social/stats-square.jpg?v=${versions['stats-square.jpg']}`);
	assert.equal(stats.twitterImage, `${ORIGIN}/social/stats.jpg?v=${versions['stats.jpg']}`);
	assert.equal(stats.url, `${ORIGIN}/stats`);
	const late = seo.lateDiscoveriesMeta(undefined);
	assert.equal(
		late.image,
		`${ORIGIN}/social/late-discoveries-square.jpg?v=${versions['late-discoveries-square.jpg']}`
	);
	assert.equal(
		late.twitterImage,
		`${ORIGIN}/social/late-discoveries.jpg?v=${versions['late-discoveries.jpg']}`
	);
	assert.equal(late.url, `${ORIGIN}/late-discoveries`);
	for (const edition of special.specialEditions) {
		const meta = seo.specialEditionMeta(edition);
		const name = edition.slug;
		assert.equal(
			meta.image,
			`${ORIGIN}/social/${name}-square.jpg?v=${versions[`${name}-square.jpg`]}`
		);
		assert.equal(meta.twitterImage, `${ORIGIN}/social/${name}.jpg?v=${versions[`${name}.jpg`]}`);
		assert.equal(meta.url, `${ORIGIN}/${name}`);
	}
});
