import { useCallback, useEffect, useRef, useState } from 'react'
import type { DraftFiles, Quest, TabId } from '../content/quests/types'
import {
  loadDraft,
  saveDraft,
  storageAvailable,
  type DraftMap,
  type StoredDraft,
  type TabMap,
} from '../storage/autosave'

export type SaveState = 'idle' | 'saving' | 'saved' | 'unavailable'

export interface DraftController {
  files: DraftFiles
  activeTab: TabId
  saveState: SaveState
  savedAt: number | null
  restored: boolean
  setFile: (tab: TabId, value: string) => void
  setActiveTab: (tab: TabId) => void
  /** Put the open quest back to its starter, discarding its draft. */
  resetQuest: () => void
}

const DEBOUNCE_MS = 300
const RESTORED_NOTE_MS = 9000

/** True when a stored draft differs from the quest's untouched starter. */
function differs(saved: DraftFiles | undefined, starter: DraftFiles): boolean {
  if (!saved) return false
  return saved.html !== starter.html || saved.css !== starter.css || saved.js !== starter.js
}

/** A copy of the map without one quest's entry. */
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
 * The three ledgers, held per quest.
 *
 * The open quest is not state here: it is handed in, so the hook cannot fall
 * out of step with the quest the bench is showing. A quest with no draft yet
 * simply shows its starter, which is why nothing has to be seeded on a switch.
 */
export function useDraft(quest: Quest): DraftController {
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
    const saved = initial ? initial.drafts[quest.id] : undefined
    return differs(saved, quest.starter) ? quest.id : null
  })

  const files: DraftFiles = drafts[quest.id] ?? quest.starter
  const activeTab: TabId = tabs[quest.id] ?? 'html'
  const restored = restoredFor === quest.id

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
        const base = previous[quest.id] ?? quest.starter
        if (base[tab] === value) return previous
        return { ...previous, [quest.id]: { ...base, [tab]: value } }
      })
    },
    [quest],
  )

  const changeTab = useCallback(
    (tab: TabId) => {
      setTabs((previous) => {
        if (previous[quest.id] === tab) return previous
        return { ...previous, [quest.id]: tab }
      })
    },
    [quest.id],
  )

  const resetQuest = useCallback(() => {
    const questId = quest.id
    setDrafts((previous) => withoutDraft(previous, questId))
    setTabs((previous) => withoutTab(previous, questId))
    setSavedAt(null)
    setRestoredFor(null)
    setSaveState(storageAvailable() ? 'idle' : 'unavailable')
  }, [quest.id])

  return {
    files,
    activeTab,
    saveState,
    savedAt,
    restored,
    setFile,
    setActiveTab: changeTab,
    resetQuest,
  }
}
