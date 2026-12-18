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
  <p class="set"><span class="ok">✓</span> Key set <button class="link" onclick={forgetKey}>Forget key</button></p>
{:else}
  <form onsubmit={save}>
    <label class="key">
      Gemini API key
      <input type="password" bind:value={input} required />
    </label>
    <div class="row">
      <label><input type="checkbox" bind:checked={remember} /> Remember on this device</label>
      <button class="primary" disabled={checking}>{checking ? 'Checking…' : 'Save'}</button>
    </div>
  </form>
  <p role="alert">{message}</p>
  <KeyGuide />
{/if}

<style>
  .set {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
  }
  .ok {
    color: var(--right);
    font-weight: 700;
  }
  .set button {
    margin-left: auto;
  }
  .key {
    display: grid;
    gap: var(--space-1);
    font-weight: 600;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin: var(--space-3) 0;
  }
  form {
    margin-bottom: var(--space-2);
  }
</style>
