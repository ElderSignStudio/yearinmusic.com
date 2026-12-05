<script lang="ts">
	import type { Snippet } from 'svelte';
	import LateSwitch from './LateSwitch.svelte';

	interface Props {
		id?: string;
		kicker: string;
		/** Visible display heading. */
		title?: string;
		/** Screen-reader-only heading when the content carries its own visual headline. */
		srTitle?: string;
		/**
		 * Whether this section's statistics count the late discoveries. Bind it to give the
		 * section its own switch, shown beside the heading while `lateApplies` is true.
		 */
		includeLate?: boolean;
		/** True only when counting the late discoveries changes what this section shows. */
		lateApplies?: boolean;
		children: Snippet;
		class?: string;
	}

	let {
		id,
		kicker,
		title,
		srTitle,
		includeLate = $bindable(),
		lateApplies = false,
		children,
		class: className = ''
	}: Props = $props();
	const showSwitch = $derived(lateApplies && includeLate !== undefined);
</script>

{#snippet lateSwitch()}
	<LateSwitch bind:checked={includeLate} section={title ?? srTitle ?? kicker} />
{/snippet}

<section {id} class="scroll-mt-16 border-t border-line {className}">
	<div
		class="mx-auto max-w-wide px-5 py-14 sm:px-8 md:py-20 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-x-12"
	>
		<p class="mb-6 kicker text-year lg:mb-0 lg:pt-2">{kicker}</p>
		<div class="min-w-0">
			<!-- The switch follows the heading: beside it where there is room, beneath it where not. -->
			{#if title}
				<div class={showSwitch ? 'flex flex-wrap items-end gap-x-8 gap-y-4' : ''}>
					<h2 class="font-display text-3xl leading-[1.05] font-medium tracking-tight md:text-5xl">
						{title}
					</h2>
					{#if showSwitch}
						<div class="md:pb-1.5">{@render lateSwitch()}</div>
					{/if}
				</div>
			{:else}
				{#if srTitle}
					<h2 class="sr-only">{srTitle}</h2>
				{/if}
				{#if showSwitch}
					<div class="mb-8 lg:pt-1">{@render lateSwitch()}</div>
				{/if}
			{/if}
			{@render children()}
		</div>
	</div>
</section>
