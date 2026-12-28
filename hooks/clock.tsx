import type { ClientModule } from 'claude-code'

import { stopwatch } from './words'

type ClockProps = {
  /** Counts up from here; null while nothing runs. */
  since: number | null
  /** Milliseconds already on the clock before that. */
  base: number
  /** Counts down to here instead, when set. */
  until: number | null
  isLarge: boolean
}

const Clock: ClientModule<ClockProps, number> = (props, surface) => {
  const { Text } = surface.elements

  if (surface.state === undefined && (props.since !== null || props.until !== null)) {
    surface.setState(Date.now())
    surface.every(1000, () => surface.setState(Date.now()))
  }

  const now = surface.state ?? Date.now()
  const text =
    props.until !== null
      ? `${stopwatch(Math.max(0, props.until - now))} left`
      : stopwatch(props.base + (props.since === null ? 0 : Math.max(0, now - props.since)))

  return props.isLarge ? (
    <Text tabular size="heading">
      {text}
    </Text>
  ) : (
    <Text tabular size="footnote" dimColor>
      {text}
    </Text>
  )
}

export default Clock
