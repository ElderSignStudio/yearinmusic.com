<script lang="ts">
	import { locale } from '#lib/i18n/locale.svelte.js';

	interface Props {
		/** Whether the section counts its late discoveries. */
		checked?: boolean;
		/** The section's name, so each switch on a page has its own accessible name. */
		section: string;
	}

	let { checked = $bindable(), section }: Props = $props();
	const t = $derived(locale.t);
</script>

<!--
	The one control for "count the late discoveries here", the same in every section that has
	it: a small hairline switch whose dot takes the year accent when on, and a short label.
	It only ever affects the section it sits in.
-->
<label
	class="inline-flex cursor-pointer items-center gap-2.5 text-[0.8125rem] font-medium text-ink-muted transition-colors duration-200 select-none hover:text-ink"
>
	<input
		type="checkbox"
		role="switch"
		bind:checked
		class="peer sr-only"
		aria-label="{t.includeLateDiscoveries}: {section}"
	/>
	<span aria-hidden="true" class="switch"></span>
	<span class="peer-checked:text-ink">{t.includeLateDiscoveries}</span>
</label>

<style>
	.switch {
		position: relative;
		flex: none;
		width: 2rem;
		height: 1.125rem;
		border: 1px solid var(--line-strong);
		border-radius: 999px;
		transition:
			background-color var(--motion-fast) var(--ease-out),
			border-color var(--motion-fast) var(--ease-out);
	}

	.switch::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 0.1875rem;
		width: 0.625rem;
		height: 0.625rem;
		border-radius: 999px;
		background: var(--ink-muted);
		transform: translateY(-50%);
		transition:
			transform var(--motion-fast) var(--ease-out),
			background-color var(--motion-fast) var(--ease-out);
	}

	input:checked + .switch {
		border-color: var(--year-accent);
		background: color-mix(in oklab, var(--year-accent) 20%, transparent);
	}

	input:checked + .switch::after {
		background: var(--year-accent);
		transform: translate(0.875rem, -50%);
	}

	input:focus-visible + .switch {
		outline: 2px solid var(--year-accent);
		outline-offset: 3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.switch,
		.switch::after {
			transition: none;
		}
	}
</style>
