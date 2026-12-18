import { expect, test, vi } from 'vitest'
import type { Question } from '../extract/question'
import { fromJson, toJson, type Attempt } from './json'

const bytes = new Uint8Array(100_000).map((_, i) => (i * 7) % 256) // bigger than one 32 KB chunk
const blob = new Blob([bytes], { type: 'image/jpeg' })

const questions: Question[] = [
  {
    id: '1-1', chapter: 1, number: 1, picture: { blob, url: 'blob:x' }, pieces: 1, type: 'options', typeIsSure: true,
    labels: ['a', 'b', 'c', 'd'], answer: 'b', note: '', topic: 'Optics', typeProbability: null,
  },
  {
    id: '2-5', chapter: 2, number: 5, picture: null, pieces: 0, type: 'number', typeIsSure: false,
    labels: [], answer: '', note: 'Bonus', topic: '', typeProbability: 0.95,
  },
]
const paper = { name: 'Paper 2024', chapterNames: ['Mechanics', 'Optics'], questions }
const attempt: Attempt = {
  questionIds: ['1-1'],
  responses: { '1-1': { answer: 'b', marked: true, visited: true } },
  startedAt: 1000, endsAt: null, endedAt: 5000, timeUp: false,
}

test('paper and attempt round-trip', async () => {
  const back = await fromJson(await toJson(paper, attempt, 'AIzaKEY'))
  expect(back.name).toBe(paper.name)
  expect(back.chapterNames).toEqual(paper.chapterNames)
  expect(back.attempt).toEqual(attempt)
  for (const [i, q] of back.questions.entries()) {
    const { picture, ...rest } = q
    const { picture: original, ...expected } = questions[i]
    expect(rest).toEqual(expected)
    expect(picture === null).toBe(original === null)
  }
  const picture = back.questions[0].picture!
  expect(picture.blob.type).toBe('image/jpeg')
  expect(new Uint8Array(await picture.blob.arrayBuffer())).toEqual(bytes)
})

test('attempt null round-trips', async () => {
  expect((await fromJson(await toJson(paper, null, ''))).attempt).toBeNull()
})

test('bad files are rejected', async () => {
  const message = "This isn't a PDF to Test file, or it's from a newer version."
  const good = JSON.parse(await toJson(paper, null, ''))
  await expect(fromJson('not json')).rejects.toThrow(message)
  await expect(fromJson(JSON.stringify({ ...good, app: 'other' }))).rejects.toThrow(message)
  await expect(fromJson(JSON.stringify({ ...good, version: 2 }))).rejects.toThrow(message)
})

test('a file that would contain the key is not made', async () => {
  const leaky = { ...paper, questions: [{ ...questions[1], note: 'key AIzaSECRET123' }] }
  await expect(toJson(leaky, null, 'AIzaSECRET123')).rejects.toThrow('API key')
})

test('extra fields on a question are not saved', async () => {
  const extra = { ...questions[1], secret: 'x' } as Question
  const text = await toJson({ ...paper, questions: [extra] }, null, '')
  expect(Object.keys(JSON.parse(text).questions[0])).not.toContain('secret')
  expect(text).not.toContain('secret')
})

test('unsafe or malformed files are rejected', async () => {
  const message = "This isn't a PDF to Test file, or it's from a newer version."
  const good = JSON.parse(await toJson(paper, attempt, ''))
  const withQuestion = (change: object) => JSON.stringify({ ...good, questions: [{ ...good.questions[1], ...change }] })
  await expect(fromJson(withQuestion({ picture: 'http://example.com/a.jpg' }))).rejects.toThrow(message)
  await expect(fromJson(withQuestion({ labels: 'a' }))).rejects.toThrow(message)
  await expect(fromJson(JSON.stringify({ ...good, questions: {} }))).rejects.toThrow(message)
})

test('extra fields in a file are dropped', async () => {
  const good = JSON.parse(await toJson(paper, attempt, ''))
  good.questions[1].secret = 'x'
  good.attempt.secret = 'x'
  good.attempt.responses['1-1'].secret = 'x'
  const back = await fromJson(JSON.stringify(good))
  expect(back.questions[1]).not.toHaveProperty('secret')
  expect(back.attempt).toEqual(attempt)
})

test('a bad file makes no picture URL', async () => {
  const good = JSON.parse(await toJson(paper, null, ''))
  good.questions = [good.questions[0], { ...good.questions[1], chapter: 'x' }]
  const spy = vi.spyOn(URL, 'createObjectURL')
  await expect(fromJson(JSON.stringify(good))).rejects.toThrow("This isn't a PDF to Test file")
  expect(spy).toHaveBeenCalledTimes(0)
  spy.mockRestore()
})

test('an attempt with an unknown id or no response is rejected', async () => {
  const message = "This isn't a PDF to Test file, or it's from a newer version."
  const good = JSON.parse(await toJson(paper, attempt, ''))
  const withIds = (questionIds: string[]) => JSON.stringify({ ...good, attempt: { ...good.attempt, questionIds } })
  await expect(fromJson(withIds(['9-9']))).rejects.toThrow(message)
  await expect(fromJson(withIds(['1-1', '2-5']))).rejects.toThrow(message)
})
