<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import type { LateDiscovery } from '#lib/types/lateDiscovery.js';
	import { locale } from '#lib/i18n/locale.svelte.js';
	import Section from '../Section.svelte';
	import LateDiscoveryList from './LateDiscoveryList.svelte';

	/** A year's late discoveries, shown on its annual page below the original selections. */
	let { discoveries }: { discoveries: readonly LateDiscovery[] } = $props();
	const t = $derived(locale.t);
</script>

<Section id="late-discoveries" kicker={t.lateKicker} title={t.lateTitle}>
	<p class="mt-4 max-w-content text-lg text-pretty text-ink-muted">{t.lateYearIntro}</p>
	<div class="mt-12 md:mt-16">
		<LateDiscoveryList {discoveries} />
	</div>
	<p class="mt-14">
		<a
			href={locale.href('/late-discoveries')}
			class="inline-flex items-center gap-1.5 text-sm quiet-link"
		>
			{t.allLateDiscoveries}
			<ArrowRight class="size-4" aria-hidden="true" />
		</a>
	</p>
</Section>
