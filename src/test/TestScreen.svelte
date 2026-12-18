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
</script>

<div class="test">
  <header>
    <b>PDF to Test</b>
    <div class="timer"><Timer /></div>
  </header>
  {#if sections.length > 1}
    <nav>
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
    <QuestionView {question} />
    <AnswerInput {question} />
    <NavBar />
  </section>
  <aside>
    <Palette />
  </aside>
</div>
{#if testState.confirming}
  <SubmitSummary />
{/if}

<style>
  .test {
    display: grid;
    grid-template-columns: 1fr 19rem;
    grid-template-areas: 'header header' 'nav nav' 'question palette';
    gap: 0.5rem;
    padding: 0.5rem;
  }
  header {
    grid-area: header;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #1f4e79;
    color: white;
    padding: 0.5rem;
  }
  .timer {
    min-width: 8rem;
    min-height: 1.5rem;
  }
  nav {
    grid-area: nav;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  nav .current {
    background: #1f4e79;
    color: white;
  }
  .question {
    grid-area: question;
    min-width: 0;
  }
  aside {
    grid-area: palette;
  }
  @media (max-width: 700px) {
    .test {
      grid-template-columns: 1fr;
      grid-template-areas: 'header' 'nav' 'question' 'palette';
    }
  }
</style>
