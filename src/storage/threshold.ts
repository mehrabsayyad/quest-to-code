/**
 * How far the threshold has been walked.
 *
 * Best effort, like the drafts and the progress: a browser may refuse storage,
 * and the bench must go on working when it does. A threshold that cannot be
 * remembered is walked again after a reload, which is a nuisance and not a
 * failure.
 */

const KEY = 'quest-to-code:threshold:v1'
const VERSION = 1

export interface StoredThreshold {
  step: number
  finished: boolean
  savedAt: number
}

let available: boolean | null = null

function storageAvailable(): boolean {
  if (available !== null) return available
  try {
    const probe = '__qtc_threshold_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    available = true
  } catch {
    available = false
  }
  return available
}

export function loadThreshold(): StoredThreshold | null {
  if (!storageAvailable()) return null
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const record = parsed as Record<string, unknown>
    if (record.version !== VERSION) return null
    return {
      step: typeof record.step === 'number' ? record.step : 0,
      finished: record.finished === true,
      savedAt: typeof record.savedAt === 'number' ? record.savedAt : Date.now(),
    }
  } catch {
    return null
  }
}

/** Returns the save timestamp, or null when storage refused the write. */
export function saveThreshold(state: {
  step: number
  finished: boolean
}): number | null {
  if (!storageAvailable()) return null
  const savedAt = Date.now()
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: VERSION,
        savedAt,
        step: state.step,
        finished: state.finished,
      }),
    )
    return savedAt
  } catch {
    // Most often a quota error. Stop pretending the threshold survives.
    available = false
    return null
  }
}
