import { chapterName, clearQuestions, extractState } from '../extract/extract.svelte'
import { openState } from '../export/open.svelte'
import { clearPages } from '../pdf/pdf.svelte'
import type { Question } from '../extract/question'
import type { Attempt } from '../export/json'

export type Response = {
  answer: string // saved answer: a label from `labels` or the number as typed; '' if none
  marked: boolean // marked for review
  visited: boolean
}
export type Status = 'notVisited' | 'notAnswered' | 'answered' | 'marked' | 'answeredMarked'
export type Group = { name: string; questions: Question[] }

// Shared by every test component. Only Save & Next and Mark for Review & Next save `draft` (NTA rule).
export const testState = $state({
  screen: 'off' as 'off' | 'preparing' | 'setup' | 'instructions' | 'test' | 'submitted',
  questions: [] as Question[], // the chosen groups' questions, same objects as in extractState, paper order; [] = not chosen yet
  minutes: null as number | null, // the chosen time; null = no time limit
  current: 0, // index in testState.questions
  draft: '', // what the input shows; saved only by Save & Next or Mark for Review & Next
  confirming: false, // submit summary open
  responses: {} as Record<string, Response>, // by question id; filled for every question in the test at begin
  startedAt: 0, // Date.now() at "I am ready to begin"
  endsAt: null as number | null, // startedAt + minutes; null = no time limit
  endedAt: 0, // Date.now() at submit
  timeUp: false, // true if the timer submitted
})

// What the student can choose: chapters, or parts of 50 if the paper has one chapter.
export function groups(): Group[] {
  const all = extractState.questions
  const chapters = [...new Set(all.map(({ chapter }) => chapter))]
  if (chapters.length > 1) {
    return chapters.map((chapter) => ({ name: chapterName(chapter), questions: all.filter((q) => q.chapter === chapter) }))
  }
  const parts: Group[] = []
  for (let i = 0; i < all.length; i += 50) {
    const questions = all.slice(i, i + 50)
    parts.push({ name: `Questions ${questions[0].number}–${questions.at(-1)!.number}`, questions })
  }
  return parts
}

// The groups in the test; tabs, palette and summary use them.
export const chosenGroups = () => groups().filter((group) => testState.questions.includes(group.questions[0]))

// "Choose another PDF": drops the paper and the last choice, back to the home screen.
export function home() {
  clearQuestions()
  clearPages()
  Object.assign(openState, { fromFile: false, attempt: null, savedReport: false })
  Object.assign(testState, { questions: [], minutes: null, screen: 'off' })
}

// Choose test -> Next: keeps the choice, so Back from the instructions and "New test from this paper" start from it.
export function choose(chosen: Group[], minutes: number | null) {
  Object.assign(testState, { questions: chosen.flatMap((group) => group.questions), minutes, screen: 'instructions' })
}

// "I am ready to begin": a fresh attempt on the chosen questions.
export function begin() {
  openState.savedReport = false
  testState.startedAt = Date.now()
  testState.endsAt = testState.minutes === null ? null : testState.startedAt + testState.minutes * 60_000
  Object.assign(testState, { current: 0, draft: '', confirming: false, endedAt: 0, timeUp: false })
  testState.responses = Object.fromEntries(
    testState.questions.map(({ id }) => [id, { answer: '', marked: false, visited: false }]),
  )
  testState.screen = 'test'
  go(0)
}

// Submit -> Yes (timeUp false) and the timer at zero (true). The unsaved draft is dropped (NTA).
export function submit(timeUp: boolean) {
  const endedAt = timeUp ? testState.endsAt! : Date.now() // a late tick in a hidden tab doesn't add time
  Object.assign(testState, { confirming: false, screen: 'submitted', endedAt, timeUp })
}

// "See last report": the report of the attempt saved in an opened file.
export function showReport(attempt: Attempt) {
  const { questionIds, responses, startedAt, endsAt, endedAt, timeUp } = attempt
  const questions = questionIds.map((id) => extractState.questions.find((question) => question.id === id)!)
  const minutes = endsAt === null ? null : Math.round((endsAt - startedAt) / 60_000)
  Object.assign(testState, { questions, minutes, responses, startedAt, endsAt, endedAt, timeUp, screen: 'submitted' })
  openState.savedReport = true
}

// Opens question i without saving the current draft.
export function go(i: number) {
  const response = testState.responses[testState.questions[i].id]
  response.visited = true
  testState.current = i
  testState.draft = response.answer
}

function save(marked: boolean) {
  const question = testState.questions[testState.current]
  const response = testState.responses[question.id]
  // Number answers need a digit: "-" or "." alone is no answer.
  response.answer = question.type === 'number' && !/\d/.test(testState.draft) ? '' : testState.draft
  response.marked = marked
  go(Math.min(testState.current + 1, testState.questions.length - 1))
}

export const saveNext = () => save(false)
export const markNext = () => save(true)
export const back = () => go(Math.max(testState.current - 1, 0))
export const next = () => go(Math.min(testState.current + 1, testState.questions.length - 1))

export function clear() {
  testState.draft = ''
  testState.responses[testState.questions[testState.current].id].answer = ''
}

// The "switch to number / options" link. Options get the labels of an options question in the same chapter,
// else in the paper, else 1-4.
export function switchType(question: Question) {
  if (question.type === 'options') {
    question.type = 'number'
    question.labels = []
  } else {
    const options = extractState.questions.filter((other) => other.type === 'options')
    const model = options.find((other) => other.chapter === question.chapter) ?? options[0]
    question.labels = [...(model?.labels ?? ['1', '2', '3', '4'])]
    question.type = 'options'
  }
  clear()
}

export function status(question: Question): Status {
  const { answer, marked, visited } = testState.responses[question.id]
  if (!visited) return 'notVisited'
  if (marked) return answer ? 'answeredMarked' : 'marked'
  return answer ? 'answered' : 'notAnswered'
}

export function counts(questions: Question[]) {
  const result: Record<Status, number> = { notVisited: 0, notAnswered: 0, answered: 0, marked: 0, answeredMarked: 0 }
  for (const question of questions) result[status(question)]++
  return result
}
