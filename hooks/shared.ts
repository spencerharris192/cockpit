import type { Chat, Today, TodayReply } from '../types'

// What the open chats tell each other, through the one file they share.

const MINUTE = 60_000
/** A chat that waits or is stuck says so each minute; quiet for this long, it is gone. */
const GONE_AFTER = 3 * MINUTE
const FINISHED_FOR = 30 * MINUTE

export const chatsOf = (value: unknown): Chat[] => (Array.isArray(value) ? (value as Chat[]) : [])

const isCurrent = (chat: Chat, now: number) =>
  chat.mood === 'finished' ? now - chat.since < FINISHED_FOR : now - chat.seenAt < GONE_AFTER

/** Puts this chat's news in place of its last, or takes it off the list. */
export const post = (chats: readonly Chat[], id: string, news: Chat | null, now: number): Chat[] => [
  ...chats.filter(chat => chat.id !== id && isCurrent(chat, now)),
  ...(news === null ? [] : [news]),
]

const RANK = { waiting: 0, stuck: 1, finished: 2 } as const

export const othersOf = (chats: readonly Chat[], id: string, now: number): Chat[] =>
  chats
    .filter(chat => chat.id !== id && isCurrent(chat, now))
    .sort((a, b) => RANK[a.mood] - RANK[b.mood] || b.since - a.since)
    // Of finished chats by one name, the newest speaks for all; one that needs the person is never left out.
    .filter(
      (chat, i, all) =>
        chat.mood !== 'finished' || all.findIndex(other => other.mood === 'finished' && other.name === chat.name) === i,
    )
    .slice(0, 5)

const dayOf = (at: number) => {
  const d = new Date(at)

  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

/** Today's replies; those of an earlier day are let go. */
export const todayOf = (value: unknown, now: number): Today => {
  const day = dayOf(now)
  const held = value as Today | null | undefined

  return held !== null && held !== undefined && held.day === day && Array.isArray(held.replies)
    ? held
    : { day, replies: [] }
}

/** Adds a reply once, however often it is reported; a later report can fill in what got done. */
export const record = (today: Today, reply: TodayReply): Today => {
  const before = today.replies.find(known => known.id === reply.id)
  const entry = before === undefined ? reply : { ...before, done: reply.done || before.done }

  return {
    ...today,
    replies: [...today.replies.filter(known => known.id !== reply.id), entry].sort((a, b) => a.at - b.at).slice(-300),
  }
}
