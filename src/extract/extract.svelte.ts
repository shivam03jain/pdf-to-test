import { Blocked, findType, REQUESTS_PER_MINUTE, TOKENS_PER_MINUTE, TryLater } from '../ai'
import { pdfState } from '../pdf/pdf.svelte'
import { chapterNames, cutQuestions, describeQuestions, findWarnings, type CutQuestion } from './cut'
import type { Question } from './question'

// Shared by every component that imports it. message is only set if the PDF can't be cut.
// chapterNames: index = chapter - 1; [] if the headers don't give them. name: the PDF's file name without ".pdf".
export const extractState = $state({
  name: '',
  questions: [] as Question[],
  total: 0,
  warnings: [] as string[],
  message: '',
  chapterNames: [] as string[],
})

export const chapterName = (chapter: number) => extractState.chapterNames[chapter - 1] ?? `Chapter ${chapter}`

// Below this probability, the type is listed as "please check". User test on 2024: none of 48 was below.
export const THRESHOLD = 0.9

// The AI run for the type. tokens: per question id. skipped: ids blocked by Google's safety filters.
export const aiState = $state({
  started: false,
  running: false,
  skipped: [] as string[],
  progress: '',
  message: '',
  summary: [] as string[],
  tokens: {} as Record<string, number>,
})
let run = 0 // goes up when a new PDF is chosen, so an old run stops

export function clearQuestions() {
  run++
  Object.assign(aiState, { started: false, running: false, skipped: [], progress: '', message: '', summary: [], tokens: {} })
  for (const { picture } of extractState.questions) if (picture) URL.revokeObjectURL(picture.url)
  extractState.questions = []
  extractState.total = 0
  extractState.warnings = []
  extractState.message = ''
  extractState.chapterNames = []
  extractState.name = ''
}

// Finds the questions in the rendered pages and cuts out their pictures, adding them one by one.
export async function extractQuestions() {
  const cuts = cutQuestions(pdfState.pages.map((page) => page.positions))
  const withPicture = cuts.filter((cut) => cut.pieces.length > 0).length
  if (withPicture === 0 || withPicture < cuts.length / 2) {
    extractState.message =
      "Can't cut this PDF yet. It needs numbered questions stored as pictures, like the Eduniti papers."
    return
  }

  const questions = describeQuestions(cuts)
  extractState.total = questions.length
  extractState.warnings = findWarnings(questions)
  extractState.chapterNames = chapterNames(pdfState.pages.map((page) => page.positions), cuts)

  // Neighbouring questions are mostly on the same page, so the last page is kept open.
  let pageNumber = 0
  let pageImage: ImageBitmap | undefined
  const openPage = async (number: number) => {
    if (number !== pageNumber || !pageImage) {
      pageImage?.close()
      pageImage = await createImageBitmap(pdfState.pages[number - 1].blob)
      pageNumber = number
    }
    return pageImage
  }

  for (const [i, question] of questions.entries()) {
    const blob = await drawPieces(cuts[i].pieces, openPage)
    if (blob) question.picture = { blob, url: URL.createObjectURL(blob) }
    extractState.questions.push(question)
  }
  pageImage?.close()
}

// Draws the pieces below each other as one JPEG. Returns null if there are none.
async function drawPieces(pieces: CutQuestion['pieces'], openPage: (number: number) => Promise<ImageBitmap>) {
  if (pieces.length === 0) return null
  const scale = (await openPage(pieces[0].page)).width / 1000 // positions use a page width of 1000
  const parts = pieces.map(({ page, x, y, width, height }) => ({
    page,
    x: Math.round(x * scale),
    y: Math.round(y * scale),
    width: Math.ceil(width * scale),
    height: Math.ceil(height * scale),
  }))

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(...parts.map((part) => part.width))
  canvas.height = parts.reduce((sum, part) => sum + part.height, 0)
  const context = canvas.getContext('2d')!
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)

  let top = 0
  for (const { page, x, y, width, height } of parts) {
    context.drawImage(await openPage(page), x, y, width, height, 0, top, width, height)
    top += height
  }
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Asks Decision 2 about every question whose type the key doesn't settle, within the per-minute limits:
// the first request alone to measure the tokens, then as many per minute as both limits allow, 10 at a time.
// "Try again" calls it again: only questions without an AI answer are sent.
export async function findTypes(key: string) {
  const myRun = run
  const todo = extractState.questions.filter(
    (question) => !question.typeIsSure && question.picture && question.typeProbability === null,
  )
  const started = Date.now()
  Object.assign(aiState, { started: true, running: true, skipped: [], message: '', summary: [] })
  let queue = [...todo]
  let asked = 0
  let tokens = 0 // highest seen
  let minuteStart = started
  let sent = 0 // this minute
  let tooFastInARow = 0 // groups in a row with a 429 or 5xx; the run stops at 3, so after 2 retries
  let failedMessage = ''

  // Waits until `until`, counting down on screen.
  const wait = async (until: number, busy = false) => {
    while (Date.now() < until && myRun === run) {
      const seconds = Math.ceil((until - Date.now()) / 1000)
      aiState.progress = busy
        ? `Google is busy. Trying again in ${seconds} s`
        : `Asked ${asked} of ${todo.length}, next batch in ${seconds} s`
      await sleep(Math.min(1000, until - Date.now()))
    }
  }

  const ask = async (question: Question) => {
    const result = await findType(key, question.picture!.blob)
    if (myRun !== run) return
    question.type = result.type
    if (result.type === 'number') question.labels = []
    question.typeProbability = result.probability
    aiState.tokens[question.id] = result.tokens
    tokens = Math.max(tokens, result.tokens)
    asked++
    aiState.progress = `Asked ${asked} of ${todo.length}`
  }

  try {
    while (queue.length > 0 && myRun === run) {
      const limit = tokens === 0 ? 1 : Math.min(REQUESTS_PER_MINUTE, Math.floor(TOKENS_PER_MINUTE / tokens))
      if (sent >= limit) {
        await wait(minuteStart + 60_000)
        minuteStart = Date.now()
        sent = 0
        continue
      }
      const batch = queue.splice(0, limit - sent)
      sent += batch.length
      for (let i = 0; i < batch.length && myRun === run; i += 10) {
        const group = batch.slice(i, i + 10)
        const results = await Promise.allSettled(group.map(ask))
        const failed: Question[] = []
        let retryDelay = 0
        let busy = false
        for (const [j, result] of results.entries()) {
          if (result.status === 'fulfilled') continue
          if (result.reason instanceof Blocked) {
            aiState.skipped.push(group[j].id)
            continue
          }
          if (!(result.reason instanceof TryLater)) throw result.reason
          failed.push(group[j])
          failedMessage = result.reason.message
          retryDelay = Math.max(retryDelay, result.reason.retryDelay)
          busy ||= result.reason.busy
        }
        // Too many requests or busy: stop this batch, wait as long as Google says, then start a new minute
        // with the failed ones first. The rest of the batch wasn't sent yet.
        tooFastInARow = failed.length > 0 ? tooFastInARow + 1 : 0
        if (tooFastInARow === 3) throw new Error(failedMessage)
        if (failed.length > 0) {
          queue = [...failed, ...batch.slice(i + 10), ...queue]
          await wait(Date.now() + retryDelay, busy)
          minuteStart = Date.now()
          sent = 0
          break
        }
      }
    }
  } catch (error) {
    if (myRun === run) Object.assign(aiState, { message: (error as Error).message, progress: '', running: false })
    return
  }
  if (myRun !== run) return
  aiState.running = false

  const manyChapters = extractState.questions.some((question) => question.chapter > 1)
  const names = (questions: Question[]) =>
    questions.map((question) => (manyChapters ? question.id : question.number)).join(', ') || 'none'
  const seconds = Math.round((Date.now() - started) / 1000)
  const answered = todo.filter((question) => question.typeProbability !== null)
  const average = Math.round(answered.reduce((sum, { id }) => sum + aiState.tokens[id], 0) / Math.max(answered.length, 1))
  aiState.progress = ''
  aiState.summary = [
    `AI says number: ${names(answered.filter((question) => question.type === 'number'))}`,
    `AI below 90%: ${names(answered.filter((question) => question.typeProbability! < THRESHOLD))}`,
    `${todo.length} questions in ${Math.floor(seconds / 60)} min ${seconds % 60} s, ${average} tokens per picture on average`,
  ]
}
