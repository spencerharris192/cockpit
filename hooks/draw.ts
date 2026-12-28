import type { Point } from './pace'
import { clockTime, monthDay, percent, shortDay } from './words'

export type Mood = 'ready' | 'working' | 'waiting' | 'finished' | 'stuck' | 'stopped' | 'error'
export type Tone = 'accent' | 'warn' | 'bad' | 'dim'

// Every drawing carries both looks and follows the app's light or dark mode.
const INK = `:root{color-scheme:light dark}
svg{--ink:#182226;--dim:#5a676c;--track:#e3e8ea;--accent:#0f8390;--warn:#a86400;--bad:#c0392b}
@media (prefers-color-scheme:dark){svg{--ink:#e9eff1;--dim:#9caab0;--track:#343d41;--accent:#4cc1cc;--warn:#eeb04c;--bad:#f27b6c}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
text{font-family:"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;fill:var(--dim)}`

const svg = (width: number, height: number, style: string, body: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${extra}><style>${INK}${style}</style>${body}</svg>`

const round = (n: number) => Math.round(n * 10) / 10
const clamp = (n: number) => Math.min(100, Math.max(0, n))

export const toneOf = (value: number): Tone => (value >= 90 ? 'bad' : value >= 75 ? 'warn' : 'accent')

// ---- The status light and the line under it ----

const LAMP: Record<Mood, { color: string; ring: string }> = {
  ready: { color: 'var(--dim)', ring: '' },
  working: { color: 'var(--accent)', ring: '2.4s ease-out infinite' },
  waiting: { color: 'var(--warn)', ring: '1.2s ease-out infinite' },
  stuck: { color: 'var(--bad)', ring: '1.2s ease-out infinite' },
  finished: { color: 'var(--accent)', ring: '1.1s ease-out 3' },
  stopped: { color: 'var(--dim)', ring: '' },
  error: { color: 'var(--bad)', ring: '1.1s ease-out 3' },
}

export const lamp = (mood: Mood) => {
  const { color, ring } = LAMP[mood]

  return svg(
    18,
    18,
    `@keyframes r{from{r:4px;opacity:.6}to{r:9px;opacity:0}}.r{opacity:0;${ring && `animation:r ${ring}`}}`,
    `<circle class="r" cx="9" cy="9" r="4" fill="${color}"/><circle cx="9" cy="9" r="4" fill="${color}"/>`,
  )
}

const pulse = (color: string) => ({
  style: '@keyframes s{50%{opacity:.35}}.s{animation:s 1.6s ease-in-out infinite}',
  body: `<rect class="s" width="1000" height="2" fill="${color}"/>`,
})

const STRIP: Record<Mood, { style: string; body: string }> = {
  ready: { style: '', body: '' },
  stopped: { style: '', body: '' },
  working: {
    style: '@keyframes s{from{transform:translateX(-300px)}to{transform:translateX(1000px)}}.s{animation:s 2.6s cubic-bezier(.45,.05,.55,.95) infinite}',
    body: '<rect class="s" width="300" height="2" fill="var(--accent)"/>',
  },
  waiting: pulse('var(--warn)'),
  stuck: pulse('var(--bad)'),
  finished: {
    style: '@keyframes s{from{transform:scaleX(0)}}.s{transform-origin:500px 0;animation:s .9s cubic-bezier(.2,.8,.2,1)}',
    body: '<rect class="s" width="1000" height="2" fill="var(--accent)"/>',
  },
  error: { style: '', body: '<rect width="1000" height="2" fill="var(--bad)"/>' },
}

/** Drawn across whatever width it is given. */
export const strip = (mood: Mood) =>
  svg(
    1000,
    2,
    STRIP[mood].style,
    `<rect width="1000" height="2" fill="var(--track)"/>${STRIP[mood].body}`,
    ' preserveAspectRatio="none"',
  )

// ---- The slim ring ----

const RING = 84
const RING_R = 38

export const ring = (value: number | null, from: number, isMoving: boolean) => {
  const mid = RING / 2
  const circle = `cx="${mid}" cy="${mid}" r="${RING_R}" fill="none" stroke-width="4"`
  const used = clamp(value ?? 0)
  const moves = isMoving && Math.abs(from - used) >= 0.5
  const style = moves
    ? `@keyframes a{from{stroke-dasharray:${round(clamp(from))} 200}}.a{animation:a .9s cubic-bezier(.2,.8,.2,1)}`
    : ''
  const fill =
    used <= 0
      ? ''
      : `<circle class="a" ${circle} pathLength="100" stroke="var(--${toneOf(used)})" stroke-linecap="round" stroke-dasharray="${round(used)} 200" transform="rotate(-90 ${mid} ${mid})"/>`
  const words =
    value === null
      ? `<text x="${mid}" y="${mid + 7}" font-size="20" text-anchor="middle">–</text>`
      : `<text x="${mid}" y="${mid + 8}" font-size="24" font-weight="400" text-anchor="middle" style="fill:var(--ink)">${Math.round(value)}<tspan font-size="13" dx="1" style="fill:var(--dim)">%</tspan></text>`

  return svg(RING, RING, style, `<circle ${circle} stroke="var(--track)"/>${fill}${words}`)
}

// ---- A hairline level, as wide as the panel ----

export const LEVEL_HEIGHT = 3

export const level = (value: number, tone: Tone = 'accent', from = value, isMoving = false) => {
  const line = (end: number, color: string, extra = '') =>
    `<path${extra} d="M5 1.5H${round(end)}" stroke="var(--${color})" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`
  const at = (share: number) => 5 + 9.9 * clamp(share)
  const moves = isMoving && value > 0 && Math.abs(from - value) >= 0.5
  const style = moves
    ? `@keyframes b{from{transform:scaleX(${round((at(from) / at(value)) * 100) / 100})}}.b{animation:b .9s cubic-bezier(.2,.8,.2,1)}`
    : ''

  return svg(
    1000,
    LEVEL_HEIGHT,
    style,
    line(995, 'track') + (value <= 0 ? '' : line(at(value), tone, ' class="b"')),
    ' preserveAspectRatio="none"',
  )
}

export const chevron = (isOpen: boolean) =>
  svg(
    12,
    12,
    '',
    `<path d="${isOpen ? 'M2.5 4.5L6 8L9.5 4.5' : 'M4.5 2.5L8 6L4.5 9.5'}" fill="none" stroke="var(--dim)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  )

// ---- One limit over its window ----

const VIEW = { width: 340, height: 124 } as const
// Drawn larger than its view, so it widens with the panel.
const SCALE = 2

const TOP = 20
const BOTTOM = 102

export type TrendInput = {
  start: number
  end: number
  now: number
  current: number
  points: readonly Point[]
  rate: number | null
  /** The pace in words, set beside the point where the limit is reached. */
  verdict: string
  label: (at: number) => string
  /** The label for one reading, shown while the pointer is on it. */
  tip: (at: number) => string
}

type Spot = { x: number; y: number }

/** A smooth curve through every spot that never dips or overshoots between two. */
const curve = (spots: readonly Spot[]) => {
  const slopes = spots.slice(1).map((b, i) => {
    const a = spots[i] ?? b

    return b.x === a.x ? 0 : (b.y - a.y) / (b.x - a.x)
  })
  const lean = spots.map((_, i) => {
    const before = slopes[i - 1]
    const after = slopes[i]
    if (before === undefined || after === undefined || before * after <= 0) return 0

    return (2 * before * after) / (before + after)
  })

  return spots
    .map((b, i) => {
      const a = spots[i - 1]
      if (a === undefined) return `M${round(b.x)} ${round(b.y)}`
      const third = (b.x - a.x) / 3

      return `C${round(a.x + third)} ${round(a.y + third * (lean[i - 1] ?? 0))} ${round(b.x - third)} ${round(b.y - third * (lean[i] ?? 0))} ${round(b.x)} ${round(b.y)}`
    })
    .join('')
}

export const trend = (t: TrendInput) => {
  const length = t.end - t.start
  const inset = 5
  const x = (at: number) =>
    round(inset + ((Math.min(t.end, Math.max(t.start, at)) - t.start) / length) * (VIEW.width - 2 * inset))
  const y = (value: number) => round(BOTTOM - (clamp(value) / 100) * (BOTTOM - TOP))

  // Readings closer together than the eye can part count as one.
  const readings = [...t.points, { at: t.now, percent: t.current }].filter(
    (p, i, all) => i === all.length - 1 || x((all[i + 1] ?? p).at) - x(p.at) >= 2,
  )
  // A limit stands still between readings, so hold level until shortly before the next.
  const ramp = length / 24
  const held = readings.flatMap((p, i): Point[] => {
    const before = readings[i - 1]

    return before !== undefined && p.at - before.at > ramp
      ? [{ at: p.at - ramp, percent: before.percent }, p]
      : [p]
  })
  const spots = held.map((p): Spot => ({ x: x(p.at), y: y(p.percent) }))
  const first = spots[0] ?? { x: x(t.now), y: y(t.current) }
  const here = { x: x(t.now), y: y(t.current) }
  const line = curve(spots)
  const area = spots.length < 2 ? '' : `<path d="${line}V${BOTTOM}H${first.x}Z" fill="url(#g)"/>`
  // Before the first reading nothing was recorded; a faint line joins it to the start.
  const lead =
    first.x - x(t.start) < 2
      ? ''
      : `<path d="M${x(t.start)} ${BOTTOM}L${first.x} ${first.y}" stroke="var(--accent)" stroke-width="1.5" opacity=".3" stroke-linecap="round"><title>Not recorded</title></path>`

  const ahead = (() => {
    if (t.rate === null || t.current >= 100) return { path: '', words: '', isShort: false }
    const hitsAt = t.rate > 0 ? t.now + (100 - t.current) / t.rate : Infinity
    const isShort = hitsAt < t.end
    const end = Math.min(t.end, hitsAt)
    const value = Math.min(100, t.current + t.rate * (end - t.now))
    const stop = { x: x(end), y: y(value) }
    const color = isShort ? 'var(--warn)' : 'var(--dim)'
    const path = `<path d="M${here.x} ${here.y}L${stop.x} ${stop.y}" stroke="${color}" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/>`
    if (isShort) {
      const wide = 68

      return {
        path,
        isShort,
        words: `<text x="${Math.min(VIEW.width - wide, Math.max(wide, stop.x))}" y="${TOP - 7}" font-size="11.5" text-anchor="middle" style="fill:var(--warn)">${t.verdict}</text>`,
      }
    }

    // Close under the limit line there is no room above the dots, so the figure goes below them.
    const isLow = stop.y < TOP + 24

    return {
      path,
      isShort,
      words: `<text x="${VIEW.width}" y="${isLow ? Math.max(stop.y + 18, TOP + 24) : stop.y - 9}" font-size="11.5" text-anchor="end">${percent(value)}</text>`,
    }
  })()
  const hits = readings
    .map(
      p =>
        `<circle class="h" cx="${x(p.at)}" cy="${y(p.percent)}" r="8"><title>${percent(p.percent)} at ${t.tip(p.at)}</title></circle>`,
    )
    .join('')
  const hasRoom = here.x > 80 && here.x < VIEW.width - 80

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.width * SCALE}" height="${VIEW.height * SCALE}" viewBox="0 0 ${VIEW.width} ${VIEW.height}">` +
    `<style>${INK}.h{fill:var(--accent);opacity:0}.h:hover{opacity:.25}</style>` +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.24"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>' +
    `<path d="M0 ${TOP}H${VIEW.width}M0 ${BOTTOM}H${VIEW.width}" stroke="var(--track)" stroke-width="1"/>` +
    (ahead.isShort ? '' : `<text x="0" y="${TOP - 7}" font-size="11.5">Limit</text>`) +
    `<g fill="none">${area}${lead}<path d="${line}" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${ahead.path}</g>` +
    `<circle cx="${here.x}" cy="${here.y}" r="3.5" fill="var(--accent)"/>${ahead.words}${hits}` +
    `<text x="0" y="${BOTTOM + 17}" font-size="11.5">${t.label(t.start)}</text>` +
    (hasRoom ? `<text x="${here.x}" y="${BOTTOM + 17}" font-size="11.5" text-anchor="middle">Now</text>` : '') +
    `<text x="${VIEW.width}" y="${BOTTOM + 17}" font-size="11.5" text-anchor="end">${t.label(t.end)}</text></svg>`
  )
}

export const timeLabel = clockTime
export const dayLabel = monthDay
export const dayAndTime = (at: number) => `${shortDay(at)} ${clockTime(at)}`
