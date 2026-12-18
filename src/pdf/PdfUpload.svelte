<script lang="ts">
  import { clearQuestions, extractQuestions } from '../extract/extract.svelte'
  import ReadQuestions from '../extract/ReadQuestions.svelte'
  import { keyState } from '../key/key.svelte'
  import { pdfState, renderPages } from './pdf.svelte'

  let busy = $state(false)
  let message = $state('')

  async function choose(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    message = ''
    clearQuestions()
    busy = true
    try {
      await renderPages(file)
      await extractQuestions()
    } catch (error) {
      message = (error as Error).message
    }
    busy = false
  }
</script>

{#if keyState.value}
  <label>
    Choose a PDF
    <input type="file" accept=".pdf" onchange={choose} disabled={busy} />
  </label>
  <p role="alert">{message}</p>

  {#if busy && pdfState.pages.length < pdfState.total}
    <p>Rendering page {pdfState.pages.length + 1} of {pdfState.total}</p>
  {/if}

  <ReadQuestions />

  {#each pdfState.pages as page, i}
    <p>Page {i + 1}</p>
    <img src={page.url} alt="Page {i + 1}" />
  {/each}
{/if}
