<script lang="ts">
  import { extractState } from '../extract/extract.svelte'
  import { keyState } from '../key/key.svelte'
  import { toJson, type Attempt } from './json'

  // attempt: null before a test.
  let { attempt, disabled = false }: { attempt: Attempt | null; disabled?: boolean } = $props()
  let busy = $state(false)
  let message = $state('')

  async function download() {
    busy = true
    message = ''
    try {
      const text = await toJson(extractState, attempt, keyState.value)
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `${extractState.name}-test.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message = (error as Error).message
    }
    busy = false
  }
</script>

<div>
  <button onclick={download} disabled={disabled || busy} aria-describedby="json-hint">{busy ? 'Preparing...' : 'Save test file'}</button>
  <p id="json-hint" class="muted hint">
    Open it later on the home page with "Open saved test" to retake this paper or see this report again. No PDF or AI needed.
  </p>
  <p role="alert">{message}</p>
</div>
