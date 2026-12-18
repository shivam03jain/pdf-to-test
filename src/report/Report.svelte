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
  import { judge } from './score'
  import { duration } from '../test/time'

  // Answers can't change after Submit, so the results are worked out once.
  const results = Object.fromEntries(
    testState.questions.map((question) => [question.id, judge(question.answer, testState.responses[question.id].answer)]),
  )
  let onlyMissed = $state(false)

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
  <p>
    Time taken: {duration(testState.endedAt - testState.startedAt)}{testState.endsAt === null
      ? ''
      : ` of ${duration(testState.endsAt - testState.startedAt)}`}
  </p>
  {#if testState.timeUp}
    <p>Time's up: the test was submitted automatically.</p>
  {/if}
  <DownloadJson {attempt} disabled={topicState.running} />
  <DownloadPdf {results} {onlyMissed} disabled={topicState.running} />
  <ReportSummary {results} />
  <TopicsToRevise {results} />
  <h2>Questions</h2>
  <label><input type="checkbox" bind:checked={onlyMissed} /> Only wrong and unattempted</label>
  {#each testState.questions as question (question.id)}
    {#if !onlyMissed || results[question.id] === 'wrong' || results[question.id] === 'unattempted'}
      <QuestionReview {question} result={results[question.id]} />
    {/if}
  {/each}
</main>
