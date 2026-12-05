<script lang="ts">
	import type { LateDiscovery } from '#lib/types/lateDiscovery.js';
	import { getYear } from '#lib/data/years/index.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import AlbumListItem from '../AlbumListItem.svelte';
	import LateRating from './LateRating.svelte';

	interface Props {
		discoveries: readonly LateDiscovery[];
		/**
		 * Label each album with its release year, linked to that year's page and lit in that
		 * year's accent. For the page that mixes years; an annual page already says the year.
		 */
		showReleaseYear?: boolean;
	}

	let { discoveries, showReleaseYear = false }: Props = $props();
	const t = $derived(locale.t);
</script>

<!--
	The same compact album entry as the ranking's 06+ and bonus rows, with no number: a late
	discovery is never ranked. It is rated, always 5.0, which the stars say; the discovery
	year and Dan's remark appear only when he gave them.
-->
<ul
	aria-label={t.lateListLabel}
	class="grid grid-cols-1 gap-x-5 gap-y-12 xs:grid-cols-2 md:grid-cols-3 md:gap-x-8 lg:block lg:border-t lg:border-line"
>
	{#each discoveries as discovery (discovery.slug)}
		{@const accent = showReleaseYear ? getYear(discovery.releaseYear)?.theme.accent : undefined}
		<li style={accent ? `--year-accent: ${accent}` : undefined}>
			<AlbumListItem
				album={discovery}
				label={showReleaseYear ? String(discovery.releaseYear) : undefined}
				labelHref={showReleaseYear
					? locale.href(`/${discovery.releaseYear}#late-discoveries`)
					: undefined}
				labelTitle={showReleaseYear ? t.openYear(discovery.releaseYear) : undefined}
			>
				<LateRating />
				{#if discovery.discoveredYear !== undefined}
					<p class="mt-2.5 text-xs text-ink-muted tabular-nums lg:text-sm">
						{t.discoveredIn(discovery.discoveredYear)}
					</p>
				{/if}
				{#if discovery.comment}
					<p
						class="mt-2.5 max-w-[34rem] font-display text-[0.9375rem] leading-snug text-pretty text-ink/85 lg:text-[1.0625rem]"
					>
						{locale.pick(discovery.comment)}
					</p>
				{/if}
			</AlbumListItem>
		</li>
	{/each}
</ul>
