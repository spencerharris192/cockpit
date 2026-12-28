const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const two = (n: number) => String(n).padStart(2, '0')

/** 2:14, or 1:02:14 past an hour. */
export const stopwatch = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}

/** 1h 52m, 12m, under a minute. */
export const span = (ms: number) => {
  if (ms < MINUTE) return 'under a minute'
  const days = Math.floor(ms / DAY)
  const h = Math.floor((ms % DAY) / HOUR)
  const m = Math.floor((ms % HOUR) / MINUTE)

  if (days > 0) return h > 0 ? `${days}d ${h}h` : `${days}d`
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`

  return `${m}m`
}

export const ago = (at: number, now: number) =>
  now - at < MINUTE ? 'now' : `${span(now - at)} ago`

export const clockTime = (at: number) => {
  const d = new Date(at)
  const h = d.getHours()

  return `${h % 12 === 0 ? 12 : h % 12}:${two(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

export const dayName = (at: number) => DAYS[new Date(at).getDay()] ?? ''
export const shortDay = (at: number) => dayName(at).slice(0, 3)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

export const monthDay = (at: number) => {
  const d = new Date(at)

  return `${MONTHS[d.getMonth()] ?? ''} ${d.getDate()}`
}

export const tokens = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
    : n >= 1000
      ? `${Math.round(n / 1000)}k`
      : String(Math.round(n))

export const dollars = (usd: number) =>
  usd > 0 && usd < 0.01 ? '<$0.01' : `$${usd.toFixed(2)}`

export const percent = (n: number) => `${Math.round(n)}%`

export const clip = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, ' ').trim()

  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat
}

/** The name of the scheduled task whose run this message starts; empty for any other message. */
export const routineOf = (message: string) => {
  const [, name = ''] = /^\s*<scheduled-task\s+name="([^"]{1,80})"/.exec(message) ?? []
  const plain = name.replace(/[-_\s]+/g, ' ').trim()

  return plain.charAt(0).toUpperCase() + plain.slice(1)
}

export const fileName = (path: unknown) =>
  typeof path === 'string' ? (path.split(/[\\/]/).pop() ?? '') : ''

const asText = (value: unknown) => (typeof value === 'string' ? value : '')

type ToolLike = { tool: string } & Record<string, unknown>

/** A tool call in everyday words, for when no written description is at hand. */
export const stepOf = (call: ToolLike) => {
  const file = fileName(call.file_path ?? call.notebook_path)

  switch (call.tool) {
    case 'Read':
      return `Reading ${file}`
    case 'Edit':
    case 'Write':
    case 'NotebookEdit':
      return `Editing ${file}`
    case 'Bash':
    case 'PowerShell':
      return clip(asText(call.description) || 'Running a command', 70)
    case 'Grep':
    case 'Glob':
      return 'Searching through the files'
    case 'WebSearch':
    case 'WebFetch':
      return 'Looking something up on the web'
    case 'Agent':
    case 'Task':
      return 'Handing work to a helper'
    case 'AskUserQuestion':
      return 'Asking you a question'
    default:
      return call.tool.startsWith('mcp__')
        ? `Using ${(call.tool.split('__')[1] ?? 'a tool').replace(/[_-]+/g, ' ')}`
        : `Using ${call.tool}`
  }
}

/** What makes two calls the same step, for spotting one that keeps failing. */
export const signatureOf = (call: ToolLike) => {
  const target =
    asText(call.file_path) ||
    asText(call.command).trim().split(/\s+/).slice(0, 3).join(' ') ||
    asText(call.url) ||
    asText(call.pattern)

  return `${call.tool} ${target}`
}

/** claude-opus-5-6 reads as Opus 5.6. */
export const modelName = (id: string) => {
  const [, family = '', major, minor] = /(?:claude-)?([a-z]+)(?:-(\d{1,2}))?(?:-(\d{1,2}))?(?!\d)/.exec(id) ?? []
  if (family === '' || family === 'claude') return ''
  const version = [major, minor].filter(part => part !== undefined).join('.')

  return `${family.charAt(0).toUpperCase()}${family.slice(1)}${version === '' ? '' : ` ${version}`}`
}
