<script lang="ts">
  import KeySetup from './key/KeySetup.svelte'
  import PdfUpload from './pdf/PdfUpload.svelte'
  import Preparing from './extract/Preparing.svelte'
  import ChooseTest from './test/ChooseTest.svelte'
  import Instructions from './test/Instructions.svelte'
  import TestScreen from './test/TestScreen.svelte'
  import Report from './report/Report.svelte'
  import { testState } from './test/test.svelte'

  let file: File | null = $state(null) // the PDF being prepared

  // Answers live in memory only, so leaving the page asks first.
  function warn(event: BeforeUnloadEvent) {
    if (testState.screen !== 'off') event.preventDefault()
  }
</script>

<svelte:window onbeforeunload={warn} />

{#if testState.screen === 'off'}
  <main class="home">
    <h1>PDF to Test</h1>
    <p class="muted tagline">Turn a question paper PDF into a timed, NTA-style practice test, right in your browser.</p>
    <section class="card">
      <h2><span class="step">1</span> Your Gemini key</h2>
      <KeySetup />
    </section>
    <section class="card">
      <h2><span class="step">2</span> Your question paper</h2>
      <PdfUpload onpdf={(chosen) => ((file = chosen), (testState.screen = 'preparing'))} />
    </section>
  </main>
{:else if testState.screen === 'preparing'}
  <Preparing file={file!} />
{:else if testState.screen === 'setup'}
  <ChooseTest />
{:else if testState.screen === 'instructions'}
  <Instructions />
{:else if testState.screen === 'test'}
  <TestScreen />
{:else}
  <Report />
{/if}

<style>
  .home {
    max-width: 640px;
  }
  h1 {
    font-size: 2.25rem;
    margin-top: var(--space-5);
  }
  .tagline {
    font-size: 1.1rem;
    margin-bottom: var(--space-5);
  }
  .step {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    margin-right: var(--space-2);
    border-radius: 50%;
    background: var(--primary);
    color: var(--on-primary);
    font-size: 0.95rem;
  }
</style>
