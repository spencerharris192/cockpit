export type Phase = 'ready' | 'working' | 'finished' | 'stopped' | 'error'

export type Live = {
  phase: Phase
  /** When the reply under way began; null between replies. */
  turnStartedAt: number | null
  /** Time spent on finished replies in this chat. */
  workedMs: number
  lastMs: number
  /** The plain-language line about the work. */
  note: string
  waitingFor: string | null
  stuck: string | null
  /** The scheduled task this reply is a run of, by name; empty for a message of the person's. */
  routine?: string
}

export type Meter = { percent: number; resetsAt: number | null }
export type ContextMeter = { percent: number; tokens: number; window: number }

export type Meters = {
  five: Meter | null
  week: Meter | null
  context: ContextMeter | null
  cost: number | null
  /** Where each needle stood before the last move, so it can glide from there. */
  from: { five: number; week: number; context: number }
  movedAt: number
}

export type Sample = {
  at: number
  five: number | null
  week: number | null
  fiveReset: number | null
  weekReset: number | null
}

export type Reply = {
  id: string
  label: string
  usd: number | null
  five: number | null
  ms: number
}

export type Slice = { name: string; tokens: number }

export type Helper = {
  id: string
  label: string
  startedAt: number
  isRunning: boolean
}

export type Save = { at: number; subject: string }
export type Git = { isRepo: boolean; unsaved: number; saves: Save[] }

export type Rebuild = { at: number; why: string }

/** Claude's stored copy of this chat, which it reuses while it is warm. */
export type Cache = {
  state: 'unknown' | 'warm' | 'cooling' | 'cold'
  expiresAt: number | null
  /** How long it lives after each use, in milliseconds. */
  lifetime: number
  /** Whole percent of that life still ahead. */
  left: number
  /** Tokens to read again once it is cold. */
  size: number | null
  /** The engine's words for the last rebuild; null before the first reading. */
  causes: string | null
  rebuilds: Rebuild[]
  /** Percent of the last reply's input that came from the cache. */
  reused: number | null
  /** When the Keep warm button last refreshed it. */
  renewedAt: number | null
}

export type Todo = { kind: 'answer' | 'do' | 'check'; text: string }

/** What the small model read out of the last reply. */
export type Brief = {
  topic: string
  todos: Todo[]
  next: { label: string; ask: string } | null
  /** The task just marked done, kept a moment so that can be undone. */
  ticked: { todo: Todo; place: number; at: number } | null
  /** The idea just hidden, kept a moment for the same reason. */
  waved?: { idea: { label: string; ask: string }; at: number } | null
}

export type LastReply = { id: string; ask: string; answer: string }

export type Explained = { gist: string; terms: { term: string; meaning: string }[] }
export type Explain = { state: 'none' | 'busy' | 'failed' } | ({ state: 'ready' | 'closed' } & Explained)

/** Something Claude asks permission for: what it would do, and how closely to look. */
export type Want = { id: number; what: string; level: 'look' | 'change' | 'careful'; why: string }

/** The parts of the panel a person can turn off; one that is missing is on. */
export type PartId =
  | 'short'
  | 'turn'
  | 'next'
  | 'chats'
  | 'asks'
  | 'week'
  | 'cache'
  | 'saves'
  | 'trend'
  | 'replies'
  | 'context'
  | 'today'
export type Shown = { [K in PartId]?: boolean }

/** News from one open chat, for the others to show. */
export type Chat = {
  id: string
  name: string
  mood: 'waiting' | 'stuck' | 'finished'
  since: number
  seenAt: number
}

export type TodayReply = { id: string; at: number; ms: number; usd: number; done: string }
export type Today = { day: string; replies: TodayReply[] }

export type Warming = 'none' | 'busy' | 'failed'
export type Wrap = 'none' | 'asked' | 'busy' | 'done'

export type SectionId = 'trend' | 'replies' | 'cache' | 'context' | 'helpers' | 'saves' | 'today' | 'help' | 'show'
export type OpenSections = { [K in SectionId]?: boolean }

export type SaveRequest = 'none' | 'asked' | 'saving'

declare module 'claude-code' {
  interface PluginState {
    cockpit: {
      live: Shaped<Live>
      meters: Shaped<Meters>
      history: Shaped<Sample[]>
      replies: Shaped<Reply[]>
      slices: Shaped<Slice[]>
      helpers: Shaped<Helper[]>
      git: Shaped<Git | null>
      cache: Shaped<Cache>
      warming: Shaped<Warming>
      wrap: Shaped<Wrap>
      model: Shaped<string>
      brief: Shaped<Brief>
      last: Shaped<LastReply | null>
      explain: Shaped<Explain>
      wants: Shaped<Want[]>
      shown: Shaped<Shown>
      chats: Shaped<Chat[]>
      /** News already waved off here: a chat's id, and when that news began. */
      hidden: Shaped<{ [id: string]: number }>
      today: Shaped<Today | null>
      open: Shaped<OpenSections>
      saveRequest: Shaped<SaveRequest>
      minute: Shaped<number>
    }
  }
}
