import type { Meter, Sample } from '../types'
import { clockTime, dayName, span } from './words'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

export const WINDOW = { five: 5 * HOUR, week: 7 * 24 * HOUR } as const
export type WindowId = keyof typeof WINDOW

export type Forecast = {
  text: string
  isShort: boolean
  /** Percent per millisecond, or null while it is too early to say. */
  rate: number | null
  runsOutAt: number | null
}

// The same window's reset time can come back a little different each reading.
const isSameWindow = (a: number | null, b: number | null) =>
  a !== null && b !== null && Math.abs(a - b) < 10 * MINUTE

export type Point = { at: number; percent: number }

export const pointsOf = (id: WindowId, meter: Meter, history: readonly Sample[]): Point[] =>
  history.flatMap(sample => {
    const value = id === 'five' ? sample.five : sample.week
    const reset = id === 'five' ? sample.fiveReset : sample.weekReset

    return value !== null && isSameWindow(reset, meter.resetsAt)
      ? [{ at: sample.at, percent: value }]
      : []
  })

/** How fast the limit is going: the last hour where known, else the whole window. */
const rateOf = (id: WindowId, meter: Meter, points: readonly Point[], now: number) => {
  if (meter.resetsAt === null) return null
  const start = meter.resetsAt - WINDOW[id]

  if (id === 'five') {
    const since = now - HOUR
    const before = points.filter(p => p.at <= since).pop() ?? points[0]
    const from = before === undefined ? null : Math.max(before.at, since)

    if (before !== undefined && from !== null && now - from >= 15 * MINUTE) {
      return Math.max(0, meter.percent - before.percent) / (now - from)
    }
  }

  const elapsed = now - start
  const enough = id === 'five' ? 15 * MINUTE : 12 * HOUR

  return elapsed < enough ? null : meter.percent / elapsed
}

export const forecast = (
  id: WindowId,
  meter: Meter | null,
  history: readonly Sample[],
  now: number,
): Forecast => {
  const none = { isShort: false, rate: null, runsOutAt: null }
  if (meter === null) return { ...none, text: 'No reading yet' }
  if (meter.resetsAt === null) return { ...none, text: 'Just reset' }
  if (meter.percent >= 100) return { ...none, isShort: true, text: 'Used up' }

  const rate = rateOf(id, meter, pointsOf(id, meter, history), now)
  if (rate === null) return { ...none, text: 'Too early to judge pace' }

  const runsOutAt = rate > 0 ? now + (100 - meter.percent) / rate : null
  if (runsOutAt === null || runsOutAt >= meter.resetsAt) {
    return { isShort: false, rate, runsOutAt: null, text: 'On pace to last' }
  }
  const when =
    id === 'five'
      ? `around ${clockTime(runsOutAt)}`
      : runsOutAt - now < 24 * HOUR
        ? `in ${span(runsOutAt - now)}`
        : dayName(runsOutAt)

  return { isShort: true, rate, runsOutAt, text: `Runs out ${when}` }
}

const WEEK_KEPT = 8 * 24 * HOUR
const MOST_KEPT = 1500

/** Adds a reading: nothing for a repeat, in place of one under a minute old. */
export const remember = (history: readonly Sample[], sample: Sample): Sample[] => {
  const last = history[history.length - 1]
  if (last !== undefined) {
    const isRepeat =
      last.five === sample.five &&
      last.week === sample.week &&
      (last.fiveReset === sample.fiveReset || isSameWindow(last.fiveReset, sample.fiveReset))
    if (isRepeat) return [...history]
  }
  const rest =
    last !== undefined && sample.at - last.at < MINUTE && isSameWindow(last.fiveReset, sample.fiveReset)
      ? history.slice(0, -1)
      : history

  return [...rest, sample].filter(s => sample.at - s.at < WEEK_KEPT).slice(-MOST_KEPT)
}
