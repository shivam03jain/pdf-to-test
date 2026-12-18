// Scoring rules (NTA, JEE Main 2026): right +4, wrong -1, unattempted 0. A key without an answer isn't scored.
export type Result = 'right' | 'wrong' | 'unattempted' | 'notScored'

// key: the answer key's answer, '' if none. given: the saved answer, '' if none (marked without answer too).
export function judge(key: string, given: string): Result {
  if (!key.trim()) return 'notScored'
  if (!given.trim()) return 'unattempted'
  const a = Number(key)
  const b = Number(given)
  // Numbers compare as numbers (0.20 = .2), anything else ignores case (a = A).
  const same = Number.isFinite(a) && Number.isFinite(b) ? a === b : key.trim().toLowerCase() === given.trim().toLowerCase()
  return same ? 'right' : 'wrong'
}

export function tally(results: Result[]) {
  const count = (result: Result) => results.filter((r) => r === result).length
  const right = count('right')
  const wrong = count('wrong')
  const unattempted = count('unattempted')
  const notScored = count('notScored')
  return { right, wrong, unattempted, notScored, marks: 4 * right - wrong, maxMarks: 4 * (results.length - notScored) }
}
