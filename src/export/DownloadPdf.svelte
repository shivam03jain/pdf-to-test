<script lang="ts">
  import { chapterName, extractState } from '../extract/extract.svelte'
  import { names, topicGroups } from '../report/report.svelte'
  import { tally, type Result } from '../report/score'
  import { chosenGroups, testState } from '../test/test.svelte'
  import { duration } from '../test/time'
  import { buildReportPdf } from './reportPdf'

  // onlyMissed: the report's "Only wrong and unattempted" checkbox.
  let { results, onlyMissed, disabled = false }: { results: Record<string, Result>; onlyMissed: boolean; disabled?: boolean } =
    $props()
  let busy = $state(false)
  let message = $state('')

  const labels: Record<Result, string> = { right: 'Right', wrong: 'Wrong', unattempted: 'Unattempted', notScored: 'Not scored' }
  const isMissed = (id: string) => results[id] === 'wrong' || results[id] === 'unattempted'

  async function download() {
    busy = true
    message = ''
    try {
      const count = (questions: { id: string }[]) => tally(questions.map(({ id }) => results[id]))
      const total = count(testState.questions)
      const lines = [
        `Test taken ${new Date(testState.endedAt).toLocaleDateString('en-GB')}`,
        `Time taken: ${duration(testState.endedAt - testState.startedAt)}${testState.endsAt === null ? '' : ` of ${duration(testState.endsAt - testState.startedAt)}`}`,
        ...(testState.timeUp ? ["Time's up: the test was submitted automatically."] : []),
        `Marks: ${total.marks} / ${total.maxMarks}`,
      ]
      // Same rows as ReportSummary on the screen.
      const cells = (name: string, row: ReturnType<typeof count>) =>
        [name, row.right, row.wrong, row.unattempted, row.notScored, `${row.marks} / ${row.maxMarks}`].map(String)
      const table = {
        head: ['Section', 'Right', 'Wrong', 'Unattempted', 'Not scored', 'Marks'],
        rows: [...chosenGroups().map((group) => cells(group.name, count(group.questions))), cells('Total', total)],
      }
      const groups = topicGroups(testState.questions.filter(({ id }) => isMissed(id)), false)
      const topics = groups.length
        ? groups.map((group) => `${group.topic || 'No topic found'} (${group.questions.length}): ${names(group.questions)}`)
        : [
            total.notScored === testState.questions.length
              ? 'No question in this test can be scored: the answer key has no answers for them.'
              : 'Nothing to revise: every scored question is right.',
          ]
      const manyChapters = extractState.questions.some(({ chapter }) => chapter > 1)
      const questions = await Promise.all(
        testState.questions
          .filter(({ id }) => !onlyMissed || isMissed(id))
          .map(async (question) => ({
            heading: `Question ${question.number}${manyChapters ? ` (${chapterName(question.chapter)})` : ''}: ${labels[results[question.id]]}`,
            picture: question.picture ? new Uint8Array(await question.picture.blob.arrayBuffer()) : null,
            lines: [
              `Your answer: ${testState.responses[question.id].answer || '-'}   Correct answer: ${question.answer || 'not in key'}`,
              ...(question.topic ? [`Topic: ${question.topic}`] : []),
              ...(question.note ? [`Note in the answer key: ${question.note}`] : []),
            ],
          })),
      )
      const blob = await buildReportPdf({ title: extractState.name, lines, table, topics, questions })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${extractState.name}-report.pdf`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      message = (error as Error).message
    }
    busy = false
  }
</script>

<div>
  <button onclick={download} disabled={disabled || busy} aria-describedby="pdf-hint">{busy ? 'Preparing PDF...' : 'Download report (PDF)'}</button>
  <p id="pdf-hint" class="muted hint">
    A printable copy of your score, topics to revise and every question with your answers. To retake the test, use the test file.
  </p>
  <p role="alert">{message}</p>
</div>
