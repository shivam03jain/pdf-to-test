<script lang="ts">
  import { keyState } from '../key/key.svelte'
  import { openJson } from '../export/open.svelte'
  import { testState } from '../test/test.svelte'

  // onpdf: App shows the Preparing screen for this file.
  let { onpdf }: { onpdf: (file: File) => void } = $props()
  let opening = $state(false)
  let message = $state('')

  function choose(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (file) onpdf(file)
  }

  // A saved test goes straight to Choose test: no Preparing, no AI call.
  async function open(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    message = ''
    opening = true
    try {
      await openJson(file)
      testState.screen = 'setup'
    } catch (error) {
      message = (error as Error).message
    }
    opening = false
  }
</script>

{#if keyState.value}
  <p class="muted">A PDF with numbered questions and, ideally, its answer key.</p>
{:else}
  <p class="muted">Add your key first to read a PDF. You can still open a saved test.</p>
{/if}
<div class="row">
  {#if keyState.value}
    <label class="file primary">
      Choose a PDF
      <input type="file" accept=".pdf" onchange={choose} disabled={opening} />
    </label>
  {/if}
  <label class="file">
    Open saved test
    <input type="file" accept=".json" onchange={open} disabled={opening} />
  </label>
</div>
<p class="muted hint">Took a test here before? Open the test file you saved from your report to retake it or see your last report.</p>
<p role="alert">{message}</p>
{#if opening}
  <p class="muted">Opening saved test...</p>
{/if}

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
</style>
