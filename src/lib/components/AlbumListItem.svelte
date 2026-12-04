<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { AlbumEntry } from '#lib/types/year.js';
	import { formatRank } from '#lib/utils/format.js';
	import AlbumArtwork from './AlbumArtwork.svelte';
	import AlbumLinks from './AlbumLinks.svelte';
	import Genres from './Genres.svelte';

	interface Props {
		album: AlbumEntry;
		/** Position in the Top N. Omitted for unranked entries (bonus albums, late discoveries). */
		rank?: number;
		/** Small accent label that takes the numeral's place when there is no rank. */
		label?: string;
		/** Turns the label into an internal link (a late discovery's release year → its annual page). */
		labelHref?: string;
		/** Accessible name for the label link, when the label alone does not say where it goes. */
		labelTitle?: string;
		/** Extra lines under the genres (a late discovery's discovery year and remark). */
		children?: Snippet;
	}

	let { album, rank, label, labelHref, labelTitle, children }: Props = $props();
	const lead = $derived(rank !== undefined || label !== undefined);
</script>

<!--
	Mobile: a compact artwork-led tile that sits in a 1–2 column grid.
	Desktop (lg+): a single row — rank · cover · text · links.
	Without a rank the numeral slot carries a small kicker instead (bonus selections), and
	with neither rank nor label the row simply starts at the cover.
-->
<article
	class="lg:grid lg:items-center lg:gap-x-7 lg:border-b lg:border-line lg:py-5 {lead
		? 'lg:grid-cols-[3.25rem_8rem_minmax(0,1fr)_auto]'
		: 'lg:grid-cols-[8rem_minmax(0,1fr)_auto]'}"
>
	{#if rank !== undefined}
		<p
			class="mb-2 rank-numeral text-[2.25rem] lg:mb-0 lg:self-start lg:pt-1 lg:text-[1.75rem]"
			aria-hidden="true"
		>
			{formatRank(rank)}
		</p>
	{:else if label !== undefined}
		<p class="mb-4 kicker whitespace-nowrap text-year lg:mb-0 lg:self-start lg:pt-2.5">
			{#if labelHref}
				<a
					href={labelHref}
					aria-label={labelTitle}
					class="tabular-nums transition-colors duration-200 hover:text-ink"
				>
					{label}
				</a>
			{:else}
				{label}
			{/if}
		</p>
	{/if}
	<AlbumArtwork {album} sizes="(min-width: 1024px) 128px, (min-width: 768px) 33vw, 50vw" />
	<div class="mt-3 min-w-0 lg:mt-0">
		<p class="kicker text-ink-muted">
			{#if rank !== undefined}<span class="sr-only">#{rank} · </span>{/if}{album.artist}
		</p>
		<h3
			class="mt-1.5 font-display text-lg leading-[1.15] font-medium tracking-tight text-balance [overflow-wrap:anywhere] lg:text-[1.375rem]"
		>
			{album.album}
		</h3>
		<Genres genres={album.primaryGenres} class="mt-1.5 text-xs lg:text-sm" />
		{@render children?.()}
	</div>
	<AlbumLinks {album} class="mt-3 lg:mt-0 lg:justify-self-end" />
</article>
