import { expect, test } from 'vitest'
import { judge, tally } from './score'

test('letters ignore case', () => {
  expect(judge('a', 'A')).toBe('right')
  expect(judge('b', 'c')).toBe('wrong')
})

test('numbers compare as numbers', () => {
  expect(judge('0.20', '.2')).toBe('right')
  expect(judge('5', '5.0')).toBe('right')
  expect(judge('-1', '1')).toBe('wrong')
})

test('key without an answer is not scored', () => {
  expect(judge('', 'a')).toBe('notScored')
  expect(judge('', '')).toBe('notScored')
})

test('no saved answer is unattempted (also when marked for review without an answer)', () => {
  expect(judge('a', '')).toBe('unattempted')
})

test('answered and marked for review is scored like any answer', () => {
  expect(judge('3', '3')).toBe('right')
})

test('tally gives counts and JEE marks', () => {
  expect(tally(['right', 'right', 'right', 'wrong', 'unattempted', 'notScored'])).toEqual({
    right: 3,
    wrong: 1,
    unattempted: 1,
    notScored: 1,
    marks: 11,
    maxMarks: 20,
  })
})
