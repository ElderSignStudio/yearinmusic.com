<script lang="ts">
	import { lateDiscoveries } from '#lib/data/lateDiscoveries.js';
	import { newestYear } from '#lib/data/years/index.js';
	import { lateDiscoveriesMeta } from '#lib/seo.js';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import LateDiscoveriesPage from '#lib/components/late/LateDiscoveriesPage.svelte';

	const meta = lateDiscoveriesMeta(newestYear.rankedAlbums[0]?.artwork);
</script>

<PageMeta {meta} />

<LateDiscoveriesPage discoveries={lateDiscoveries} />
