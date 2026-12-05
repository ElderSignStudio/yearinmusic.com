<script lang="ts">
	interface Props {
		/** What the years mean ("Release year"); also names the group for assistive technology. */
		label: string;
		/** The label of the option that clears the filter. */
		allLabel: string;
		years: readonly number[];
		/** The chosen year; undefined shows every year. */
		value?: number;
	}

	let { label, allLabel, years, value = $bindable() }: Props = $props();

	// The language switch's vocabulary: quiet text buttons, the chosen one underlined in the accent.
	const optionClass =
		'cursor-pointer px-1 py-1.5 text-sm tabular-nums quiet-link underline-offset-[6px] aria-pressed:text-ink aria-pressed:underline aria-pressed:decoration-year aria-pressed:decoration-2';
</script>

<div role="group" aria-label={label} class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
	<span class="mr-2 kicker text-ink-muted">{label}</span>
	<button
		type="button"
		aria-pressed={value === undefined}
		onclick={() => (value = undefined)}
		class={optionClass}
	>
		{allLabel}
	</button>
	{#each years as year (year)}
		<button
			type="button"
			aria-pressed={value === year}
			onclick={() => (value = year)}
			class={optionClass}
		>
			{year}
		</button>
	{/each}
</div>
