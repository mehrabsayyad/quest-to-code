/**
 * The scribe's address, its model, and the key that opens the door.
 *
 * Best effort, like the drafts and the progress: a browser may refuse storage,
 * and the bench must go on working when it does. `saveMentorSettings` returns
 * false and the settings screen says so, rather than pretending.
 *
 * The key is the one secret here. It is kept in sessionStorage — gone when the
 * tab closes — unless the player asks for it to outlive the tab, when a copy is
 * written to localStorage as well. A key in a browser's plain storage is
 * readable by anything else that runs on this origin, so the settings screen
 * says that plainly and leaves the choice with the player.
 */

const KEY = 'quest-to-code:mentor:v1'
const KEY_SESSION = 'quest-to-code:mentor-key:v1'
const VERSION = 1

export interface StoredMentorSettings {
  /** Normalised by the settings screen; empty until one is given. */
  baseUrl: string
  model: string
  /** True only when the player asked the key to outlive this tab. */
  remembered: boolean
  apiKey: string
}

export const EMPTY_MENTOR: StoredMentorSettings = {
  baseUrl: '',
  model: '',
  remembered: false,
  apiKey: '',
}

function readRecord(): Record<string, unknown> | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const record = parsed as Record<string, unknown>
    if (record.version !== VERSION) return null
    return record
  } catch {
    return null
  }
}

function readSessionKey(): string {
  try {
    return window.sessionStorage.getItem(KEY_SESSION) ?? ''
  } catch {
    return ''
  }
}

export function loadMentorSettings(): StoredMentorSettings {
  const record = readRecord()
  const sessionKey = readSessionKey()
  if (!record) {
    // The address may have been refused a home while the key's session copy
    // was not. A key with nowhere to go is still worth keeping until reload.
    return sessionKey ? { ...EMPTY_MENTOR, apiKey: sessionKey } : EMPTY_MENTOR
  }

  const remembered = record.remembered === true
  const keptKey = remembered && typeof record.apiKey === 'string' ? record.apiKey : ''
  return {
    baseUrl: typeof record.baseUrl === 'string' ? record.baseUrl : '',
    model: typeof record.model === 'string' ? record.model : '',
    remembered,
    apiKey: sessionKey || keptKey,
  }
}

/** Returns false when this browser refused to keep the settings. */
export function saveMentorSettings(settings: StoredMentorSettings): boolean {
  let kept = true
  try {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        version: VERSION,
        baseUrl: settings.baseUrl,
        model: settings.model,
        remembered: settings.remembered,
        // Only a key the player asked to keep is written where it outlives
        // the tab; otherwise it never touches localStorage at all.
        apiKey: settings.remembered ? settings.apiKey : '',
      }),
    )
  } catch {
    kept = false
  }

  try {
    if (settings.apiKey && !settings.remembered) {
      window.sessionStorage.setItem(KEY_SESSION, settings.apiKey)
    } else {
      window.sessionStorage.removeItem(KEY_SESSION)
    }
  } catch {
    // A refused session store is only a lost convenience: the local copy, when
    // there is one, still holds what the player asked to keep.
  }

  return kept
}

export function clearMentorSettings(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // Nothing was stored, or the browser refuses to say so.
  }
  try {
    window.sessionStorage.removeItem(KEY_SESSION)
  } catch {
    // Same.
  }
}
