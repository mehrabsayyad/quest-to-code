import { useCallback, useEffect, useRef, useState } from 'react'
import type { DraftFiles, TabId } from '../content/quests/types'
import {
  loadDraft,
  saveDraft,
  storageAvailable,
  type DraftMap,
  type StoredDraft,
  type TabMap,
} from '../storage/autosave'

export type SaveState = 'idle' | 'saving' | 'saved' | 'unavailable'

/**
 * What the bench can open: a quest, or the threshold before the quests.
 *
 * Everything the editor needs from either is an id, so that a draft has
 * somewhere to live, and the code it starts from.
 */
export interface DraftTarget {
  id: string
  starter: DraftFiles
}

export interface DraftController {
  files: DraftFiles
  activeTab: TabId
  saveState: SaveState
  savedAt: number | null
  restored: boolean
  setFile: (tab: TabId, value: string) => void
  setActiveTab: (tab: TabId) => void
  /** Put the open target back to its starter, discarding its draft. */
  resetDraft: () => void
}

const DEBOUNCE_MS = 300
const RESTORED_NOTE_MS = 9000

/** True when a stored draft differs from the target's untouched starter. */
function differs(saved: DraftFiles | undefined, starter: DraftFiles): boolean {
  if (!saved) return false
  return saved.html !== starter.html || saved.css !== starter.css || saved.js !== starter.js
}

/** A copy of the map without one target's entry. */
function withoutDraft(drafts: DraftMap, id: string): DraftMap {
  const next: DraftMap = {}
  for (const key of Object.keys(drafts)) {
    if (key === id) continue
    next[key] = drafts[key]
  }
  return next
}

function withoutTab(tabs: TabMap, id: string): TabMap {
  const next: TabMap = {}
  for (const key of Object.keys(tabs)) {
    if (key === id) continue
    next[key] = tabs[key]
  }
  return next
}

/**
 * The three ledgers, held per target.
 *
 * The open target is not state here: it is handed in, so the hook cannot fall
 * out of step with what the bench is showing. A target with no draft yet simply
 * shows its starter, which is why nothing has to be seeded on a switch.
 *
 * The five steps of the threshold hand in one id, which is what makes their
 * draft a single page that grows from step to step instead of five pages that
 * each begin again.
 */
export function useDraft(target: DraftTarget): DraftController {
  const [initial] = useState<StoredDraft | null>(() => loadDraft())
  const [drafts, setDrafts] = useState<DraftMap>(() => initial?.drafts ?? {})
  const [tabs, setTabs] = useState<TabMap>(() => initial?.tabs ?? {})
  const [saveState, setSaveState] = useState<SaveState>(() =>
    storageAvailable() ? 'idle' : 'unavailable',
  )
  const [savedAt, setSavedAt] = useState<number | null>(() => initial?.savedAt ?? null)
  // Only worth saying "your draft was restored" if the draft is not simply the
  // starter we wrote there ourselves the last time this page ran.
  const [restoredFor, setRestoredFor] = useState<string | null>(() => {
    const saved = initial ? initial.drafts[target.id] : undefined
    return differs(saved, target.starter) ? target.id : null
  })

  const files: DraftFiles = drafts[target.id] ?? target.starter
  const activeTab: TabId = tabs[target.id] ?? 'html'
  const restored = restoredFor === target.id

  // Latest values, so the pagehide flush never writes stale code.
  const draftsRef = useRef(drafts)
  draftsRef.current = drafts
  const tabsRef = useRef(tabs)
  tabsRef.current = tabs

  const writeNow = useCallback(() => {
    if (!storageAvailable()) return null
    return saveDraft({ drafts: draftsRef.current, tabs: tabsRef.current })
  }, [])

  // Debounced autosave after every edit and tab change.
  useEffect(() => {
    if (!storageAvailable()) {
      setSaveState('unavailable')
      return
    }
    setSaveState('saving')
    const handle = window.setTimeout(() => {
      const stamp = saveDraft({ drafts, tabs })
      if (stamp === null) {
        setSaveState('unavailable')
        return
      }
      setSavedAt(stamp)
      setSaveState('saved')
    }, DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [drafts, tabs])

  // A freeze or a reload cannot wait for the debounce: flush synchronously when
  // the page is being hidden or torn down.
  useEffect(() => {
    const onPageHide = () => {
      writeNow()
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') writeNow()
    }
    window.addEventListener('pagehide', onPageHide)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      writeNow()
    }
  }, [writeNow])

  useEffect(() => {
    if (restoredFor === null) return undefined
    const handle = window.setTimeout(() => setRestoredFor(null), RESTORED_NOTE_MS)
    return () => window.clearTimeout(handle)
  }, [restoredFor])

  const setFile = useCallback(
    (tab: TabId, value: string) => {
      setDrafts((previous) => {
        const base = previous[target.id] ?? target.starter
        if (base[tab] === value) return previous
        return { ...previous, [target.id]: { ...base, [tab]: value } }
      })
    },
    [target],
  )

  const changeTab = useCallback(
    (tab: TabId) => {
      setTabs((previous) => {
        if (previous[target.id] === tab) return previous
        return { ...previous, [target.id]: tab }
      })
    },
    [target.id],
  )

  const resetDraft = useCallback(() => {
    const id = target.id
    setDrafts((previous) => withoutDraft(previous, id))
    setTabs((previous) => withoutTab(previous, id))
    setSavedAt(null)
    setRestoredFor(null)
    setSaveState(storageAvailable() ? 'idle' : 'unavailable')
  }, [target.id])

  return {
    files,
    activeTab,
    saveState,
    savedAt,
    restored,
    setFile,
    setActiveTab: changeTab,
    resetDraft,
  }
}
