// Pure time helpers for the timer (#11).

// NTA pace: 180 min for 75 questions = 2.4 min each, rounded to 5 min, 5 to 999.
export const defaultMinutes = (count: number) => Math.min(999, Math.max(5, Math.round((count * 2.4) / 5) * 5))

// "HH:MM:SS"; whole seconds rounded up, so a countdown shows 00:00:00 only at zero. Never negative.
export function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return [s / 3600, (s % 3600) / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':')
}

// "1 h 12 min", "3 h", "45 min".
export function duration(ms: number) {
  const m = Math.round(ms / 60000)
  const h = Math.floor(m / 60)
  if (h === 0) return `${m} min`
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`
}
