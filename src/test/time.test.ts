import { expect, test } from 'vitest'
import { clock, defaultMinutes, duration } from './time'

test('default minutes: 2.4 per question, rounded to 5, 5 to 999', () => {
  expect(defaultMinutes(75)).toBe(180)
  expect(defaultMinutes(50)).toBe(120)
  expect(defaultMinutes(35)).toBe(85)
  expect(defaultMinutes(200)).toBe(480)
  expect(defaultMinutes(406)).toBe(975)
  expect(defaultMinutes(1)).toBe(5)
  expect(defaultMinutes(450)).toBe(999)
})

test('clock is HH:MM:SS and never negative', () => {
  expect(clock(3 * 3600_000)).toBe('03:00:00')
  expect(clock(61_500)).toBe('00:01:02')
  expect(clock(-5)).toBe('00:00:00')
})

test('duration in hours and minutes', () => {
  expect(duration(72 * 60_000)).toBe('1 h 12 min')
  expect(duration(45 * 60_000)).toBe('45 min')
  expect(duration(180 * 60_000)).toBe('3 h')
})
