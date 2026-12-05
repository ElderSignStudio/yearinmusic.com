<script lang="ts">
	/** Says what a section counts while its late discoveries are switched on. */
	let { text }: { text: string } = $props();
</script>

<p class="mt-6 max-w-content text-sm text-pretty text-ink-muted">{text}</p>
