<script lang="ts">
  import { keyState } from '../key/key.svelte'
  import { testState } from '../test/test.svelte'
  import QuestionReview from './QuestionReview.svelte'
  import ReportSummary from './ReportSummary.svelte'
  import TopicsToRevise from './TopicsToRevise.svelte'
  import { findAllTopics, topicState } from './report.svelte'
  import DownloadJson from '../export/DownloadJson.svelte'
  import DownloadPdf from '../export/DownloadPdf.svelte'
  import { openState } from '../export/open.svelte'
  import { judge, tally } from './score'
  import { duration } from '../test/time'

  // Answers can't change after Submit, so the results are worked out once.
  const results = Object.fromEntries(
    testState.questions.map((question) => [question.id, judge(question.answer, testState.responses[question.id].answer)]),
  )
  let onlyMissed = $state(false)
  const total = tally(testState.questions.map(({ id }) => results[id]))

  const attempt = {
    questionIds: testState.questions.map(({ id }) => id),
    responses: testState.responses,
    startedAt: testState.startedAt,
    endsAt: testState.endsAt,
    endedAt: testState.endedAt,
    timeUp: testState.timeUp,
  }

  // For a PDF, topics start by themselves; the score above doesn't wait for them.
  // For an opened file, only when the student asks (TopicsToRevise), so opening makes no AI call.
  if (!openState.fromFile) findAllTopics(keyState.value)
</script>

<main>
  <h1>Report</h1>
  <section class="card score">
    <div>
      <div class="muted">Marks</div>
      <div class="marks">{total.marks} <span class="muted">/ {total.maxMarks}</span></div>
    </div>
    <div>
      <p>
        Time taken: {duration(testState.endedAt - testState.startedAt)}{testState.endsAt === null
          ? ''
          : ` of ${duration(testState.endsAt - testState.startedAt)}`}
      </p>
      {#if testState.timeUp}
        <p>Time's up: the test was submitted automatically.</p>
      {/if}
    </div>
  </section>
  <div class="buttons">
    <button class="primary" onclick={() => (testState.screen = 'setup')} disabled={topicState.running}>
      {openState.savedReport ? 'Retake the test' : 'New test from this paper'}
    </button>
  </div>
  {#if !openState.savedReport}
    <section class="card">
      <h2>Save your work</h2>
      <p class="muted">This site keeps nothing after you close the tab.</p>
      <div class="save">
        <DownloadJson {attempt} disabled={topicState.running} />
        <DownloadPdf {results} {onlyMissed} disabled={topicState.running} />
      </div>
    </section>
  {/if}
  <section class="card">
    <h2>Summary</h2>
    <ReportSummary {results} />
  </section>
  <section class="card">
    <TopicsToRevise {results} />
  </section>
  <div class="questions-head">
    <h2>Questions</h2>
    <label><input type="checkbox" bind:checked={onlyMissed} /> Only wrong and unattempted</label>
  </div>
  {#each testState.questions as question (question.id)}
    {#if !onlyMissed || results[question.id] === 'wrong' || results[question.id] === 'unattempted'}
      <QuestionReview {question} result={results[question.id]} />
    {/if}
  {/each}
</main>

<style>
  .score {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-6);
  }
  .score p {
    margin: 0;
  }
  .marks {
    font-size: 2.75rem;
    font-weight: 700;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .marks span {
    font-size: 1.5rem;
    font-weight: 400;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-bottom: var(--space-4);
  }
  .save {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: var(--space-4);
  }
  .questions-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
    margin: var(--space-5) 0 var(--space-3);
  }
  .questions-head h2 {
    margin: 0;
  }
</style>
