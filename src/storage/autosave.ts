import { FIRST_QUEST_ID } from '../content/quests'
import type { DraftFiles, TabId } from '../content/quests/types'

/**
 * Autosave, one draft per quest.
 *
 * Switching quests must not throw away what was written in the last one, so
 * the three ledgers are kept per quest id. Everything here is best effort: a
 * browser may refuse storage (private mode, full quota, disabled cookies). The
 * app must keep working when it does, so callers get null and the UI says so
 * rather than pretending.
 */

const KEY = 'quest-to-code:draft:v2'
const LEGACY_KEY = 'quest-to-code:draft:v1'
const VERSION = 2

export type DraftMap = Partial<Record<string, DraftFiles>>
export type TabMap = Partial<Record<string, TabId>>

export interface StoredDraft {
  drafts: DraftMap
  tabs: TabMap
  savedAt: number
}

let available: boolean | null = null

export function storageAvailable(): boolean {
  if (available !== null) return available
  try {
    const probe = '__qtc_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    available = true
  } catch {
    available = false
  }
  return available
}

function toTab(value: unknown): TabId {
  return value === 'css' || value === 'js' ? value : 'html'
}

function toFiles(value: unknown): DraftFiles | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  return {
    html: typeof record.html === 'string' ? record.html : '',
    css: typeof record.css === 'string' ? record.css : '',
    js: typeof record.js === 'string' ? record.js : '',
  }
}

function toDrafts(value: unknown): DraftMap {
  if (typeof value !== 'object' || value === null) return {}
  const drafts: DraftMap = {}
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    const files = toFiles(entry)
    if (files) drafts[key] = files
  }
  return drafts
}

function toTabs(value: unknown): TabMap {
  if (typeof value !== 'object' || value === null) return {}
  const tabs: TabMap = {}
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    tabs[key] = toTab(entry)
  }
  return tabs
}

function readCurrent(): StoredDraft | null {
  const raw = window.localStorage.getItem(KEY)
  if (!raw) return null
  const parsed: unknown = JSON.parse(raw)
  if (typeof parsed !== 'object' || parsed === null) return null
  const record = parsed as Record<string, unknown>
  if (record.version !== VERSION) return null
  return {
    drafts: toDrafts(record.drafts),
    tabs: toTabs(record.tabs),
    savedAt: typeof record.savedAt === 'number' ? record.savedAt : Date.now(),
  }
}

/**
 * Stage one kept a single draft, from before there were quests to keep one for.
 * That draft belongs to the first quest, which is the only one it could have
 * been written in.
 */
function readLegacy(): StoredDraft | null {
  const raw = window.localStorage.getItem(LEGACY_KEY)
  if (!raw) return null
  const parsed: unknown = JSON.parse(raw)
  if (typeof parsed !== 'object' || parsed === null) return null
  const record = parsed as Record<string, unknown>
  const files = toFiles(record.files)
  if (!files) return null
  return {
    drafts: { [FIRST_QUEST_ID]: files },
    tabs: { [FIRST_QUEST_ID]: toTab(record.activeTab) },
    savedAt: typeof record.savedAt === 'number' ? record.savedAt : Date.now(),
  }
}

export function loadDraft(): StoredDraft | null {
  if (!storageAvailable()) return null
  try {
    return readCurrent() ?? readLegacy()
  } catch {
    return null
  }
}

/** Returns the save timestamp, or null when storage refused the write. */
export function saveDraft(draft: { drafts: DraftMap; tabs: TabMap }): number | null {
  if (!storageAvailable()) return null
  const savedAt = Date.now()
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: VERSION,
        savedAt,
        drafts: draft.drafts,
        tabs: draft.tabs,
      }),
    )
    return savedAt
  } catch {
    // Most often a quota error. Stop claiming autosave works.
    available = false
    return null
  }
}
