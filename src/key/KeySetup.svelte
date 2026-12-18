<script lang="ts">
  import { checkKey } from '../ai'
  import KeyGuide from './KeyGuide.svelte'
  import { forgetKey, keyState, setKey } from './key.svelte'

  let input = $state('')
  let remember = $state(true)
  let checking = $state(false)
  let message = $state('')

  async function save(event: SubmitEvent) {
    event.preventDefault()
    const key = input.trim()
    message = ''
    checking = true
    try {
      await checkKey(key)
      setKey(key, remember)
      input = ''
    } catch (error) {
      message = (error as Error).message
    }
    checking = false
  }
</script>

{#if keyState.value}
  <p>Key set <button onclick={forgetKey}>Forget key</button></p>
{:else}
  <form onsubmit={save}>
    <label>
      Gemini API key
      <input type="password" bind:value={input} required />
    </label>
    <label>
      <input type="checkbox" bind:checked={remember} />
      Remember
    </label>
    <button disabled={checking}>{checking ? 'Checking…' : 'Save'}</button>
  </form>
  <p role="alert">{message}</p>
  <KeyGuide />
{/if}
