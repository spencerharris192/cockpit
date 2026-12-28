import type { Want } from '../types'
import { clip, fileName } from './words'

// What a permission request would do, and how closely to look before saying yes.
// The level comes from the fixed rules here. A model may raise it, never lower it.

type Level = Want['level']
type Ask = { tool: string; input: Record<string, unknown> }

const SHELLS = new Set(['Bash', 'PowerShell'])
/** Tools whose own word that a call only reads is good enough; others send or hand on. */
const READERS = new Set(['Read', 'Glob', 'Grep', 'LS', 'WebSearch', 'WebFetch', ...SHELLS])

const CAREFUL: readonly [RegExp, string][] = [
  [/\b(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod)\b[\s\S]*(\|\s*(sudo\s+)?(ba|z)?sh\b|\biex\b|invoke-expression|\|\s*(python|node)\b)/i, 'Runs code straight from the internet'],
  [/\b(shutdown|restart-computer|stop-computer|diskpart|mkfs|format-volume|clear-disk)\b|\bdd\s+if=|\bformat\s+[a-z]:/i, 'Can affect your whole PC'],
  [/\bgit\b[^|;&]*\bpush\b[^|;&]*(--force|\s-f\b|\s\+\S)/i, 'Overwrites work online'],
  [/\bgit\b[^|;&]*\b(reset\s+--hard|clean\s+-\w*f|checkout\s+(--|\.)|restore\b|branch\s+-D|stash\s+(drop|clear))/i, 'Throws away unsaved work'],
  [/(?<!-)\b(rm|rmdir|unlink|shred|del|erase|rd|ri|remove-item|clear-content)\b|\s-delete\b|\brimraf\b/i, 'Deletes files'],
  [/\b(drop\s+(table|database|schema)|truncate\s+table|delete\s+from)\b/i, 'Deletes data'],
  [/\bgit\b[^|;&]*\bpush\b|\b(npm|pnpm|yarn|cargo)\s+publish\b|\bgh\s+(pr|issue|release|repo|gist)\s+(create|edit|merge|comment|delete|close)|\bgh\s+api\b/i, 'Sends something online'],
  [/\b(curl|iwr|irm|invoke-webrequest|invoke-restmethod)\b[\s\S]*(\s-(d|F|T)\b|--data|--form|--upload|-X\s*(POST|PUT|PATCH|DELETE)|-Method\s+(post|put|patch|delete)|-Body\b|-InFile\b)|\b(scp|sftp|rsync)\b/i, 'Sends data to another computer'],
  [/\b(sudo|runas|set-executionpolicy|reg\s+(add|delete|import)|regedit|(new|set|remove)-itemproperty|schtasks|netsh|icacls|takeown|setx|sc(\.exe)?\s+(create|delete|config|stop)|(stop|set|remove)-service|bcdedit|systemctl)\b|-verb\s+runas/i, 'Changes how your PC is set up'],
  [/\b(taskkill|stop-process|pkill|killall|kill)\b/i, 'Closes running programs'],
]
const SECRET = /(^|[\\/\s"'=])(\.env(\.\w+)?|id_(rsa|ed25519|ecdsa)|\.ssh|\.aws|\.npmrc|\.netrc|credentials(\.\w+)?|[\w-]+\.(pem|pfx|key))\b/i
const INSTALL = /\b(npm|pnpm|yarn|bun)\s+(i|install|add|ci)\b|\b(pip3?|uv|cargo|gem|go|dotnet\s+tool|brew|apt(-get)?|winget|choco|scoop)\s+(-\S+\s+)*(install|add|get)\b|\bnpx\b|\binstall-(module|package)\b/i
const ACTS = /(send|post|create|update|delete|remove|publish|share|invite|write|edit|move|merge|upload|submit|pay|order|book)/i

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export const judgeAsk = ({ tool, input }: Ask, isReadOnly: boolean): { level: Level; why: string } => {
  const file = text(input.file_path) || text(input.notebook_path) || text(input.path)
  if (SHELLS.has(tool)) {
    const command = text(input.command)
    const found = CAREFUL.find(([pattern]) => pattern.test(command))
    if (found !== undefined) return { level: 'careful', why: found[1] }
    if (SECRET.test(command)) return { level: 'careful', why: 'Touches passwords or keys' }
    if (INSTALL.test(command)) return { level: 'change', why: 'Installs software' }
  }
  if (SECRET.test(file)) return { level: 'careful', why: 'Touches passwords or keys' }
  if (tool.startsWith('mcp__')) {
    return ACTS.test(tool.split('__').slice(2).join(' '))
      ? { level: 'careful', why: 'Acts in another service' }
      : { level: 'change', why: 'Uses another service' }
  }
  if (READERS.has(tool) && (isReadOnly || !SHELLS.has(tool))) return { level: 'look', why: '' }

  return { level: 'change', why: 'Makes changes' }
}

/** What makes a request and the call behind it the same one: the whole of what would run. */
export const askKey = ({ tool, input }: Ask) =>
  `${tool} ${text(input.command) || text(input.file_path) || text(input.notebook_path) || text(input.url) || text(input.pattern)}`

/** The request in a few words, before any model has read it. */
export const nameAsk = ({ tool, input }: Ask): string => {
  const file = fileName(input.file_path ?? input.notebook_path)

  switch (tool) {
    case 'Read':
      return `Read ${file}`
    case 'Edit':
    case 'NotebookEdit':
      return `Change ${file}`
    case 'Write':
      return `Create or replace ${file}`
    case 'Bash':
    case 'PowerShell':
      return clip(text(input.description) || 'Run a command', 90)
    case 'Grep':
    case 'Glob':
      return 'Search through files'
    case 'WebSearch':
      return 'Search the web'
    case 'WebFetch':
      return 'Read a web page'
    case 'ExitPlanMode':
      return 'Start on the plan it just showed you'
    default:
      return tool.startsWith('mcp__')
        ? `Use ${(tool.split('__')[1] ?? 'another service').replace(/[_-]+/g, ' ')}`
        : `Use ${tool}`
  }
}

const RANK = { look: 0, change: 1, careful: 2 } as const

/** Takes in a model's reading: its words, and its level only where that is the stricter one. */
export const raise = (want: Want, seen: { what: string; level: Level; why: string }): Want => {
  const isHigher = RANK[seen.level] > RANK[want.level]

  return {
    ...want,
    what: seen.what || want.what,
    level: isHigher ? seen.level : want.level,
    why: isHigher ? seen.why || (seen.level === 'careful' ? 'Hard to undo' : 'Makes changes') : want.why,
  }
}

export const adviceFor = ({ level, why }: Want) =>
  level === 'look'
    ? 'Only looks, changes nothing'
    : level === 'change'
      ? `${why}. Fine if you asked for it`
      : `${why}. Look closely first`
