<script lang="ts">
	import type { YearData } from '#lib/types/year.js';
	import { yearMeta } from '#lib/seo.js';
	import PageMeta from './PageMeta.svelte';
	import YearHero from './YearHero.svelte';
	import YearStats from './YearStats.svelte';
	import AlbumRanking from './AlbumRanking.svelte';
	import LateDiscoveriesSection from './late/LateDiscoveriesSection.svelte';
	import Playlist from './Playlist.svelte';
	import SpecialEditionCallout from './special/SpecialEditionCallout.svelte';
	import Archive from './Archive.svelte';
	import { lateDiscoveriesFor } from '#lib/data/lateDiscoveries.js';
	import { specialEditionsEndingIn } from '#lib/data/specialEditions.js';

	let { data }: { data: YearData } = $props();
	const meta = $derived(yearMeta(data));
	// Albums found after this year's list was published; the list itself is never touched.
	const lateDiscoveries = $derived(lateDiscoveriesFor(data.year));
</script>

<PageMeta {meta} />

<YearHero {data} />
<!-- Keyed so the statistics' own switch starts off again on every year. -->
{#key data.year}
	<YearStats {data} lateDiscoveryCount={lateDiscoveries.length} />
{/key}
<AlbumRanking {data} />
{#if lateDiscoveries.length}
	<LateDiscoveriesSection year={data.year} discoveries={lateDiscoveries} />
{/if}
{#if data.spotifyPlaylistUrl}
	<Playlist {data} url={data.spotifyPlaylistUrl} />
{/if}
{#each specialEditionsEndingIn(data.year) as edition (edition.slug)}
	<SpecialEditionCallout {edition} />
{/each}
<Archive currentYear={data.year} />
