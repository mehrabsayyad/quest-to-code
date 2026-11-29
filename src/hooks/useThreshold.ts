import { useCallback, useEffect, useState } from 'react'
import { THRESHOLD } from '../content/threshold'
import { loadThreshold, saveThreshold } from '../storage/threshold'

export interface ThresholdController {
  /** True while the bench is showing a step instead of a quest. */
  active: boolean
  step: number
  total: number
  /** The step after this one, or the first quest after the last one. */
  next: () => void
  skip: () => void
  /** Walk it again, from the first step: the page written there is kept. */
  reopen: () => void
}

interface State {
  step: number
  finished: boolean
}

function clampStep(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  const step = Math.trunc(value)
  if (step < 0) return 0
  return step >= THRESHOLD.length ? THRESHOLD.length - 1 : step
}

/**
 * Where the player is in the threshold, and whether it is behind them.
 *
 * A threshold that has been finished — or skipped — stays behind them: this is
 * what stands between the ten quests and a player who has opened the page for
 * the first time, so it is remembered once and not asked again.
 */
export function useThreshold(): ThresholdController {
  const [stored] = useState(() => loadThreshold())
  const [state, setState] = useState<State>(() => ({
    step: clampStep(stored?.step ?? 0),
    finished: stored?.finished ?? false,
  }))

  useEffect(() => {
    saveThreshold(state)
  }, [state])

  const next = useCallback(() => {
    setState((previous) => {
      if (previous.finished) return previous
      if (previous.step + 1 < THRESHOLD.length) {
        return { step: previous.step + 1, finished: false }
      }
      return { step: previous.step, finished: true }
    })
  }, [])

  const skip = useCallback(() => {
    setState((previous) => ({ ...previous, finished: true }))
  }, [])

  const reopen = useCallback(() => {
    setState({ step: 0, finished: false })
  }, [])

  return {
    active: !state.finished,
    step: state.step,
    total: THRESHOLD.length,
    next,
    skip,
    reopen,
  }
}
