import type { Question } from '../extract/question'
import type { Response } from '../test/test.svelte'

export type SavedQuestion = Omit<Question, 'picture'> & {
  picture: string | null // "data:image/jpeg;base64,..."; null if none was found
}
export type Attempt = {
  questionIds: string[] // testState.questions, paper order
  responses: Record<string, Response> // by id
  startedAt: number
  endsAt: number | null // null = no time limit
  endedAt: number
  timeUp: boolean
}
export type TestFile = {
  app: 'pdf-to-test'
  version: 1
  savedAt: string
  name: string // PDF file name without ".pdf"
  chapterNames: string[] // index = chapter - 1
  questions: SavedQuestion[] // all questions of the paper
  attempt: Attempt | null // null when saved before a test
}
type Paper = { name: string; chapterNames: string[]; questions: Question[] }

const BAD_FILE = "This isn't a PDF to Test file, or it's from a newer version."

async function toDataUrl(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return `data:${blob.type || 'image/jpeg'};base64,${btoa(binary)}`
}

// The whole paper and, after a test, the attempt. Built field by field so nothing unexpected gets in.
// Throws if the text would contain the API key.
export async function toJson(paper: Paper, attempt: Attempt | null, key: string): Promise<string> {
  const questions: SavedQuestion[] = []
  for (const q of paper.questions) {
    questions.push({
      id: q.id,
      chapter: q.chapter,
      number: q.number,
      picture: q.picture ? await toDataUrl(q.picture.blob) : null,
      pieces: q.pieces,
      type: q.type,
      typeIsSure: q.typeIsSure,
      labels: [...q.labels],
      answer: q.answer,
      note: q.note,
      topic: q.topic,
      typeProbability: q.typeProbability,
    })
  }
  const file: TestFile = {
    app: 'pdf-to-test',
    version: 1,
    savedAt: new Date().toISOString(),
    name: paper.name,
    chapterNames: [...paper.chapterNames],
    questions,
    attempt: attempt && {
      questionIds: [...attempt.questionIds],
      responses: Object.fromEntries(
        Object.entries(attempt.responses).map(([id, { answer, marked, visited }]) => [id, { answer, marked, visited }]),
      ),
      startedAt: attempt.startedAt,
      endsAt: attempt.endsAt,
      endedAt: attempt.endedAt,
      timeUp: attempt.timeUp,
    },
  }
  const text = JSON.stringify(file)
  if (key && text.includes(key)) throw new Error('Not saved: the file would contain your API key')
  return text
}

// Reads a file made by toJson, copying only known fields with the right types. Pictures become { blob, url } again.
// Anything else throws BAD_FILE.
export async function fromJson(text: string): Promise<Paper & { attempt: Attempt | null }> {
  try {
    return read(JSON.parse(text))
  } catch {
    throw new Error(BAD_FILE)
  }
}

function check<T>(value: T, ok: boolean): T {
  if (!ok) throw new Error(BAD_FILE)
  return value
}
const str = (v: any): string => check(v, typeof v === 'string')
const num = (v: any): number => check(v, typeof v === 'number')
const bool = (v: any): boolean => check(v, typeof v === 'boolean')
const strings = (v: any): string[] => check(v, Array.isArray(v) && v.every((x) => typeof x === 'string'))

function toPicture(v: any) {
  if (v === null) return null
  const match = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]*)$/.exec(str(v))
  check(v, match !== null)
  const blob = new Blob([Uint8Array.from(atob(match![2]), (c) => c.charCodeAt(0))], { type: match![1] })
  return { blob, url: '' } // url is made in read, once every check passed
}

function read(file: any): Paper & { attempt: Attempt | null } {
  check(file, file?.app === 'pdf-to-test' && file.version === 1 && Array.isArray(file.questions))
  const questions: Question[] = file.questions.map((q: any) => ({
    id: str(q.id),
    chapter: num(q.chapter),
    number: num(q.number),
    picture: toPicture(q.picture),
    pieces: num(q.pieces),
    type: check(q.type, q.type === 'options' || q.type === 'number'),
    typeIsSure: bool(q.typeIsSure),
    labels: strings(q.labels),
    answer: str(q.answer),
    note: str(q.note),
    topic: str(q.topic),
    typeProbability: q.typeProbability === null ? null : num(q.typeProbability),
  }))
  const a = file.attempt
  const attempt: Attempt | null =
    a === null
      ? null
      : {
          questionIds: strings(a.questionIds),
          responses: Object.fromEntries(
            Object.entries(check(a.responses, typeof a.responses === 'object' && a.responses !== null)).map(
              ([id, r]: [string, any]) => [id, { answer: str(r.answer), marked: bool(r.marked), visited: bool(r.visited) }],
            ),
          ),
          startedAt: num(a.startedAt),
          endsAt: a.endsAt === null ? null : num(a.endsAt),
          endedAt: num(a.endedAt),
          timeUp: bool(a.timeUp),
        }
  const ids = new Set(questions.map(({ id }) => id))
  check(attempt, !attempt || attempt.questionIds.every((id) => ids.has(id) && Object.hasOwn(attempt.responses, id)))
  const name = str(file.name)
  const names = strings(file.chapterNames)
  for (const { picture } of questions) if (picture) picture.url = URL.createObjectURL(picture.blob)
  return { name, chapterNames: names, questions, attempt }
}
