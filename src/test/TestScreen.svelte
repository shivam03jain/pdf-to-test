<script lang="ts">
  import AnswerInput from './AnswerInput.svelte'
  import NavBar from './NavBar.svelte'
  import Palette from './Palette.svelte'
  import QuestionView from './QuestionView.svelte'
  import SubmitSummary from './SubmitSummary.svelte'
  import Timer from './Timer.svelte'
  import { chosenGroups, go, testState } from './test.svelte'

  const question = $derived(testState.questions[testState.current])
  // The chosen chapters or parts become section tabs, only if there is more than one.
  const sections = chosenGroups()
  // Narrow screens: the palette is an overlay, opened by the "Questions" button.
  let paletteOpen = $state(false)
  // Phones: the tab row scrolls sideways, so keep the current section's tab in view.
  let tabs: HTMLElement | undefined = $state()
  $effect(() => {
    void question
    tabs?.querySelector('.current')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
</script>

<!-- The screen is exactly one window high: only the picture area and the palette numbers scroll,
     so the answer area and the buttons stay put whatever the picture's height. -->
<div class="test">
  <header>
    <b class="brand">PDF to Test</b>
    <div class="timer"><Timer /></div>
    <button class="open" onclick={() => (paletteOpen = true)}>Questions</button>
  </header>
  {#if sections.length > 1}
    <nav bind:this={tabs}>
      {#each sections as section}
        <button
          class:current={section.questions.includes(question)}
          onclick={() => go(testState.questions.indexOf(section.questions[0]))}
        >
          {section.name}
        </button>
      {/each}
    </nav>
  {/if}
  <section class="question">
    <div class="picture">
      <QuestionView {question} />
    </div>
    <footer>
      <AnswerInput {question} />
      <NavBar />
    </footer>
  </section>
  <aside class:open={paletteOpen}>
    <button class="close" onclick={() => (paletteOpen = false)}>Close</button>
    <Palette onjump={() => (paletteOpen = false)} />
  </aside>
</div>
{#if testState.confirming}
  <SubmitSummary />
{/if}

<style>
  .test {
    box-sizing: border-box;
    height: 100dvh;
    display: grid;
    grid-template-columns: 1fr 19rem;
    grid-template-rows: auto auto 1fr;
    grid-template-areas: 'header header' 'nav nav' 'question palette';
    gap: var(--space-2);
    padding: var(--space-2);
    overflow: hidden;
  }
  header {
    grid-area: header;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-3);
  }
  header b {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .brand {
    color: var(--primary-dark);
  }
  .open {
    justify-self: end;
    visibility: hidden;
  }
  nav {
    grid-area: nav;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  nav button {
    padding: var(--space-1) var(--space-3);
    border-radius: 999px;
    border-color: var(--border);
    font-size: 0.9rem;
  }
  nav .current {
    background: var(--selected);
    border-color: var(--selected);
    color: var(--on-primary);
  }
  .question,
  aside {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: var(--space-3);
  }
  .question {
    grid-area: question;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .picture {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  footer {
    padding-top: var(--space-3);
    border-top: 1px solid var(--border);
  }
  aside {
    grid-area: palette;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .close {
    display: none;
  }
  @media (max-width: 700px) {
    .test {
      grid-template-columns: 1fr;
      grid-template-areas: 'header' 'nav' 'question';
    }
    nav {
      flex-wrap: nowrap;
      overflow-x: auto;
    }
    nav button {
      flex: none;
      min-height: 44px;
    }
    .question {
      padding: var(--space-2);
    }
    .timer {
      font-size: 0.8rem;
    }
    .open {
      visibility: visible;
    }
    aside {
      display: none;
    }
    aside.open {
      display: flex;
      position: fixed;
      inset: 0 0 0 auto;
      width: min(19rem, 90vw);
      box-sizing: border-box;
      border-radius: var(--radius) 0 0 var(--radius);
      box-shadow: var(--shadow);
    }
    .close {
      display: block;
      align-self: end;
      margin-bottom: var(--space-2);
    }
  }
</style>
