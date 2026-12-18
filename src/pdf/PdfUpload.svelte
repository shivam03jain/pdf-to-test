<script lang="ts">
  import { clearQuestions, extractQuestions, extractState } from '../extract/extract.svelte'
  import ReadQuestions from '../extract/ReadQuestions.svelte'
  import { keyState } from '../key/key.svelte'
  import { openJson, openState } from '../export/open.svelte'
  import { pdfState, renderPages } from './pdf.svelte'

  let busy = $state(false)
  let opening = $state(false)
  let message = $state('')

  async function choose(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    message = ''
    clearQuestions()
    Object.assign(openState, { fromFile: false, attempt: null })
    extractState.name = file.name.replace(/\.pdf$/i, '')
    busy = true
    try {
      await renderPages(file)
      await extractQuestions()
    } catch (error) {
      message = (error as Error).message
    }
    busy = false
  }

  async function open(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    message = ''
    busy = true
    opening = true
    try {
      await openJson(file)
    } catch (error) {
      message = (error as Error).message
    }
    busy = false
    opening = false
  }
</script>

{#if keyState.value}
  <label>
    Choose a PDF
    <input type="file" accept=".pdf" onchange={choose} disabled={busy} />
  </label>
{/if}
<label>
  Open saved test (.json)
  <input type="file" accept=".json" onchange={open} disabled={busy} />
</label>
<p role="alert">{message}</p>
{#if opening}
  <p>Opening saved test...</p>
{/if}

{#if busy && pdfState.pages.length < pdfState.total}
  <p>Rendering page {pdfState.pages.length + 1} of {pdfState.total}</p>
{/if}

<ReadQuestions />

{#each pdfState.pages as page, i}
  <p>Page {i + 1}</p>
  <img src={page.url} alt="Page {i + 1}" />
{/each}
