import { useCallback, useState } from 'react'
import {
  EMPTY_MENTOR_SETTINGS,
  forgetSettings,
  loadSettings,
  saveSettings,
  type MentorSettings,
} from '../ai/settings'

export interface MentorSettingsController {
  settings: MentorSettings
  /** False when this browser refused to keep them past the reload. */
  save: (next: MentorSettings) => boolean
  forget: () => void
}

/**
 * The scribe's address, read once when the bench opens and written when the
 * settings sheet is saved. Not a context: it is one screen's worth of state,
 * handed down to the two places that need it.
 */
export function useMentorSettings(): MentorSettingsController {
  const [settings, setSettings] = useState<MentorSettings>(() => loadSettings())

  const save = useCallback((next: MentorSettings) => {
    setSettings(next)
    return saveSettings(next)
  }, [])

  const forget = useCallback(() => {
    forgetSettings()
    setSettings(EMPTY_MENTOR_SETTINGS)
  }, [])

  return { settings, save, forget }
}
