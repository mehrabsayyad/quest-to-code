import type { QuestId } from '../content/quests/types'

/**
 * Which quest is open and which seals have been earned.
 *
 * Best effort, like the draft autosave: a browser may refuse storage, and the
 * bench must go on working when it does. Progress just stops outliving the tab.
 */

const KEY = 'quest-to-code:progress:v1'
const VERSION = 1

export interface StoredProgress {
  currentQuest: QuestId
  sealed: QuestId[]
  savedAt: number
}

let available: boolean | null = null

function storageAvailable(): boolean {
  if (available !== null) return available
  try {
    const probe = '__qtc_progress_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    available = true
  } catch {
    available = false
  }
  return available
}

function toIds(value: unknown): QuestId[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is QuestId => typeof item === 'string') as QuestId[]
}

export function loadProgress(): StoredProgress | null {
  if (!storageAvailable()) return null
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const record = parsed as Record<string, unknown>
    if (record.version !== VERSION) return null
    if (typeof record.currentQuest !== 'string') return null
    return {
      currentQuest: record.currentQuest as QuestId,
      sealed: toIds(record.sealed),
      savedAt: typeof record.savedAt === 'number' ? record.savedAt : Date.now(),
    }
  } catch {
    return null
  }
}

/** Returns the save timestamp, or null when storage refused the write. */
export function saveProgress(progress: {
  currentQuest: QuestId
  sealed: readonly QuestId[]
}): number | null {
  if (!storageAvailable()) return null
  const savedAt = Date.now()
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: VERSION,
        savedAt,
        currentQuest: progress.currentQuest,
        sealed: progress.sealed,
      }),
    )
    return savedAt
  } catch {
    // Most often a quota error. Stop pretending progress survives.
    available = false
    return null
  }
}
