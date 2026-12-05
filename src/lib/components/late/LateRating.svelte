<script lang="ts">
	import Star from '@lucide/svelte/icons/star';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import { LATE_DISCOVERY_RATING } from '#lib/utils/lateDiscoveries.js';

	const t = $derived(locale.t);
	// Every late discovery is rated 5.0, so the line is the same on every one of them.
	const stars = Array.from({ length: LATE_DISCOVERY_RATING });
	const spoken = $derived(
		new Intl.NumberFormat(locale.current, { minimumFractionDigits: 1 }).format(
			LATE_DISCOVERY_RATING
		)
	);
</script>

<!--
	A rating, never a rank: five small stars in the year accent and the value written the way
	the rating distribution writes it. Ranked rows carry a numeral; a late discovery never does.
-->
<p class="mt-2 flex items-center gap-2 text-xs text-ink-muted tabular-nums lg:text-sm">
	<span role="img" aria-label={t.ratingOutOfFive(spoken)} class="flex gap-0.5 text-year">
		{#each stars, i (i)}
			<Star class="size-3 fill-current lg:size-3.5" strokeWidth={1.5} aria-hidden="true" />
		{/each}
	</span>
	<span aria-hidden="true">{LATE_DISCOVERY_RATING.toFixed(1)}</span>
</p>
