import {
  clearMentorSettings,
  loadMentorSettings,
  saveMentorSettings,
} from '../storage/mentor'

/**
 * Where the scribe lives, and what it is called.
 *
 * There is no server behind this app, so the address is the player's own: any
 * endpoint that answers the OpenAI chat API. The request carries the player's
 * key, from this browser, to that address and to nothing else — which is why
 * the address is normalised and checked here rather than trusted from a field.
 */

export interface MentorSettings {
  /** Without a trailing slash, e.g. https://api.openai.com/v1 */
  baseUrl: string
  model: string
  apiKey: string
  remembered: boolean
}

export const EMPTY_MENTOR_SETTINGS: MentorSettings = {
  baseUrl: '',
  model: '',
  apiKey: '',
  remembered: false,
}

const CHAT_SUFFIX = '/chat/completions'
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i
const LOCAL_HOST = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i

function isLocalHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === '[::1]'
  )
}

/**
 * What the player typed, as an address the bench can call — or null.
 *
 * A bare host is given https, because that is what every hosted service uses;
 * a bare localhost is given http, because that is what a model on the player's
 * own machine uses. Anything else is refused: plain http to a remote host
 * would be blocked by the browser anyway, and a wrong address should be
 * caught in the settings screen rather than after a silence.
 */
export function normaliseBaseUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  let address = trimmed
  if (!SCHEME.test(address)) {
    address = LOCAL_HOST.test(address) ? `http://${address}` : `https://${address}`
  }

  let url: URL
  try {
    url = new URL(address)
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.protocol === 'http:' && !isLocalHost(url.hostname)) return null

  const path = url.pathname.replace(/\/+$/, '')
  return `${url.origin}${path}`
}

export function chatEndpoint(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '')
  return base.endsWith(CHAT_SUFFIX) ? base : `${base}${CHAT_SUFFIX}`
}

/** The address's own list of models, used only to check that it answers. */
export function modelsEndpoint(baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, '')
  return base.endsWith(CHAT_SUFFIX)
    ? `${base.slice(0, base.length - CHAT_SUFFIX.length)}/models`
    : `${base}/models`
}

export function isConfigured(settings: MentorSettings): boolean {
  return settings.baseUrl !== '' && settings.model !== ''
}

export function loadSettings(): MentorSettings {
  const stored = loadMentorSettings()
  return {
    baseUrl: normaliseBaseUrl(stored.baseUrl) ?? '',
    model: stored.model,
    apiKey: stored.apiKey,
    remembered: stored.remembered,
  }
}

export function saveSettings(settings: MentorSettings): boolean {
  return saveMentorSettings({
    baseUrl: settings.baseUrl,
    model: settings.model,
    apiKey: settings.apiKey,
    remembered: settings.remembered,
  })
}

export function forgetSettings(): void {
  clearMentorSettings()
}
