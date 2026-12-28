import type { SessionPromptCache } from 'claude-code'

import type { Cache } from '../types'

const MINUTE = 60_000
const LIFETIME = { '5m': 5 * MINUTE, '1h': 60 * MINUTE } as const

export const NO_CACHE: Cache = {
  state: 'unknown',
  expiresAt: null,
  lifetime: LIFETIME['1h'],
  left: 0,
  size: null,
  causes: null,
  rebuilds: [],
  reused: null,
  renewedAt: null,
}

const WHY: Record<string, string> = {
  ttl_expired_5m: 'Sat idle for over 5 minutes',
  ttl_expired_1h: 'Sat idle for over an hour',
  model_changed: 'Switched to another model',
  effort_changed: 'Changed the effort level',
  fast_mode_changed: 'Turned fast mode on or off',
  thinking_mode_changed: 'Changed the thinking setting',
  thinking_display_changed: 'Changed the thinking setting',
  auto_mode_changed: 'Changed the permission mode',
  tools_changed: "Claude's tools changed",
  defer_loading_changed: "Claude's tools changed",
  system_prompt_changed: "Claude's instructions changed",
  messages_rewritten: 'Earlier messages were condensed or edited',
  overage_changed: 'Moved on or off extra usage',
  likely_server_side: "Dropped on Anthropic's side",
}

const whyOf = (causes: string) =>
  causes
    .split(',')
    .map(cause => WHY[cause])
    .find(words => words !== undefined) ?? 'Reason not known'

/** Where the cache stands at `now`; amber for the last sixth of its life. */
export const judge = (cache: Cache, now: number): Cache => {
  if (cache.state === 'unknown') return cache
  const left = cache.expiresAt === null ? 0 : cache.expiresAt - now

  return {
    ...cache,
    state: left <= 0 ? 'cold' : left <= cache.lifetime / 6 ? 'cooling' : 'warm',
    left: Math.min(100, Math.max(0, Math.round((left / cache.lifetime) * 100))),
  }
}

/**
 * Takes in a fresh reading, and notes a rebuild when the cache had gone cold
 * or the engine names a new cause. A loose reading ignores a move under half a
 * minute, so the panel is not redrawn at every step.
 */
export const take = (
  was: Cache,
  reading: SessionPromptCache | undefined,
  now: number,
  isLoose = false,
): Cache => {
  if (reading === undefined) return judge(was, now)
  // A refresh from the panel's own button may not show in the engine's figure.
  const renewed = was.renewedAt === null ? 0 : was.renewedAt + LIFETIME[reading.ttl]
  const expiresAt = Math.max(reading.isWarm ? (reading.expiresAt ?? 0) : 0, renewed) || null
  const isSmall =
    isLoose &&
    expiresAt !== null &&
    was.expiresAt !== null &&
    was.expiresAt > now &&
    Math.abs(expiresAt - was.expiresAt) < MINUTE / 2
  const causes = (reading.lastMissCauses ?? []).join(',')
  const next = judge(
    {
      ...was,
      state: 'warm',
      expiresAt: isSmall ? was.expiresAt : expiresAt,
      lifetime: LIFETIME[reading.ttl],
      size: reading.recacheTokens ?? was.size,
      causes,
    },
    now,
  )
  const isNewCause = was.causes !== null && causes !== '' && causes !== was.causes
  const wokeUp = was.state === 'cold' && next.state !== 'cold'
  if (!isNewCause && !wokeUp) return next

  return { ...next, rebuilds: [...was.rebuilds, { at: now, why: whyOf(causes) }].slice(-20) }
}

/** The cache was just read again, so its life starts over. */
export const renew = (was: Cache, now: number): Cache =>
  judge({ ...was, state: 'warm', renewedAt: now, expiresAt: now + was.lifetime }, now)
