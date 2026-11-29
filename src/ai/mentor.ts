import { t } from '../i18n'
import { buildRequest, type MentorContext, type MentorTurn } from './prompt'
import { chatEndpoint, modelsEndpoint, type MentorSettings } from './settings'

/**
 * One request to the scribe's address.
 *
 * There is no server of ours in the middle: the key the player typed is what
 * authenticates the call, straight from this browser. That is why this file is
 * small and careful — it talks to nothing but the address in the settings, sends
 * nothing but the briefing in prompt.ts, keeps no more of the answer than the
 * words it hands back, and turns each way the call can fail into something a
 * beginner can act on.
 *
 * The two failures that look alike are worth naming: a refused CORS preflight
 * and an unreachable host both arrive as the same failed fetch, because the
 * browser does not tell a page which one it was.
 */

export class MentorError extends Error {
  readonly detail: string | null
  /** True when the player pressed Stop; the half-written reply is kept. */
  readonly canceled: boolean

  constructor(message: string, detail: string | null = null, canceled = false) {
    super(message)
    this.name = 'MentorError'
    this.detail = detail
    this.canceled = canceled
  }
}

export interface ProbeResult {
  ok: boolean
  message: string
  detail: string | null
}

/** Long enough for a slow model to wake up, short enough to be noticed. */
const START_TIMEOUT_MS = 45_000
const PROBE_TIMEOUT_MS = 15_000
const MAX_ERROR_DETAIL = 600

interface Guard {
  signal: AbortSignal
  isTimeout: () => boolean
  /** The address has started answering: the deadline is off. */
  stopWaiting: () => void
  dispose: () => void
}

/**
 * The caller's signal, plus a deadline for the wait before the first byte.
 *
 * The deadline covers only that wait: a slow model may stream for a while after
 * it starts, and Stop is the answer to that, not a timeout.
 */
function guardedSignal(outside: AbortSignal, timeoutMs: number): Guard {
  const controller = new AbortController()
  let timedOut = false

  const onOutsideAbort = () => controller.abort()
  if (outside.aborted) controller.abort()
  else outside.addEventListener('abort', onOutsideAbort, { once: true })

  const timer = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  return {
    signal: controller.signal,
    isTimeout: () => timedOut,
    stopWaiting: () => window.clearTimeout(timer),
    dispose: () => {
      window.clearTimeout(timer)
      outside.removeEventListener('abort', onOutsideAbort)
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function detailOf(error: unknown): string | null {
  if (error instanceof Error && error.message) return error.message
  return null
}

function canceled(): MentorError {
  return new MentorError('', null, true)
}

function countModels(payload: unknown): number {
  if (!isRecord(payload)) return 0
  if (Array.isArray(payload.data)) return payload.data.length
  if (Array.isArray(payload.models)) return payload.models.length
  return 0
}

/** The text of a complete, non-streamed answer. */
function readMessageText(payload: unknown): string {
  if (!isRecord(payload)) return ''
  if (!Array.isArray(payload.choices)) return ''
  const first: unknown = payload.choices[0]
  if (!isRecord(first) || !isRecord(first.message)) return ''
  const content = first.message.content
  return typeof content === 'string' ? content : ''
}

/** The words of one streamed event, which is usually a few characters. */
function readDelta(payload: unknown): string {
  if (!isRecord(payload)) return ''
  if (!Array.isArray(payload.choices)) return ''
  const first: unknown = payload.choices[0]
  if (!isRecord(first) || !isRecord(first.delta)) return ''
  const content = first.delta.content
  return typeof content === 'string' ? content : ''
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

/** The address's own complaint, in its own words, as far as it says any. */
async function readErrorDetail(response: Response): Promise<string | null> {
  try {
    const text = await response.text()
    const clipped = text.length > MAX_ERROR_DETAIL ? text.slice(0, MAX_ERROR_DETAIL) : text
    try {
      const parsed: unknown = JSON.parse(clipped)
      if (isRecord(parsed) && isRecord(parsed.error) && typeof parsed.error.message === 'string') {
        return parsed.error.message
      }
      if (isRecord(parsed) && typeof parsed.message === 'string') return parsed.message
    } catch {
      // Not JSON: the clipped text is itself the best description there is.
    }
    const plain = clipped.trim()
    return plain === '' ? null : plain
  } catch {
    return null
  }
}

function failureFor(status: number, detail: string | null, model: string): string {
  if (status === 401 || status === 403) return t('mentor.error.unauthorized')
  if (status === 429) return t('mentor.error.rate')
  if (status >= 500) return t('mentor.error.server')
  if (status === 404) return t('mentor.error.notFound')
  // A wrong model is the most common 400, and the address often says so.
  if (detail !== null && /model/i.test(detail)) return t('mentor.error.model', { name: model })
  return t('mentor.error.refused', { status })
}

/** One server-sent event: its data lines, until [DONE]. */
function emitEvent(event: string, onDelta: (text: string) => void): boolean {
  for (const rawLine of event.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line.startsWith('data:')) continue
    const payload = line.slice('data:'.length).trim()
    if (payload === '[DONE]') return true
    if (!payload) continue

    let parsed: unknown
    try {
      parsed = JSON.parse(payload) as unknown
    } catch {
      continue
    }
    const delta = readDelta(parsed)
    if (delta) onDelta(delta)
  }
  return false
}

async function readEventStream(
  body: ReadableStream<Uint8Array>,
  onDelta: (text: string) => void,
  guard: Guard,
  outside: AbortSignal,
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finished = false

  try {
    while (!finished) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      // Events are separated by a blank line, never by a single one: a JSON
      // body is one line long, and splitting on lines would cut it in half.
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ''
      for (const event of events) {
        if (emitEvent(event, onDelta)) {
          finished = true
          break
        }
      }
    }
    if (!finished && buffer.trim() !== '') emitEvent(buffer, onDelta)
  } catch (error) {
    if (guard.isTimeout()) throw new MentorError(t('mentor.error.timeout'))
    if (outside.aborted) throw canceled()
    throw new MentorError(t('mentor.error.unreachable'), detailOf(error))
  } finally {
    try {
      await reader.cancel()
    } catch {
      // The stream has ended, or the connection is already gone.
    }
  }
}

/**
 * The request itself, and the one place where two failures look alike.
 *
 * A refused CORS preflight and a host that never answers both arrive here as
 * one failed fetch, and the browser tells a page nothing about which it was.
 * The error says both, because guessing would send a beginner to the wrong fix.
 */
async function send(
  address: string,
  headers: Record<string, string>,
  body: string,
  guard: Guard,
  outside: AbortSignal,
): Promise<Response> {
  try {
    return await fetch(address, { method: 'POST', headers, body, signal: guard.signal })
  } catch (error) {
    const timedOut = guard.isTimeout()
    guard.dispose()
    if (timedOut) throw new MentorError(t('mentor.error.timeout'))
    if (outside.aborted) throw canceled()
    throw new MentorError(t('mentor.error.unreachable'), detailOf(error))
  }
}

/**
 * Ask the scribe, streaming its words to `onDelta` as they arrive.
 *
 * Resolves when the answer is complete, and throws a MentorError otherwise —
 * including one marked `canceled` when the player pressed Stop.
 */
export async function streamMentor(
  settings: MentorSettings,
  context: MentorContext,
  history: readonly MentorTurn[],
  question: string,
  onDelta: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  if (!settings.baseUrl || !settings.model) {
    throw new MentorError(t('mentor.error.notConfigured'))
  }

  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (settings.apiKey) headers.authorization = `Bearer ${settings.apiKey}`

  const body = JSON.stringify({
    model: settings.model,
    messages: buildRequest(context, history, question),
    stream: true,
  })

  const guard = guardedSignal(signal, START_TIMEOUT_MS)
  const response = await send(chatEndpoint(settings.baseUrl), headers, body, guard, signal)
  guard.stopWaiting()

  try {
    if (!response.ok) {
      const detail = await readErrorDetail(response)
      throw new MentorError(failureFor(response.status, detail, settings.model), detail)
    }

    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('text/event-stream') && response.body) {
      // The deadline covered the wait; the stream has no deadline of its own.
      await readEventStream(response.body, onDelta, guard, signal)
      return
    }

    // An address that ignored `stream` answers with one complete message.
    const text = readMessageText(await readBody(response))
    if (!text.trim()) throw new MentorError(t('mentor.error.empty'))
    onDelta(text)
  } finally {
    guard.dispose()
  }
}

/**
 * Ask the address whether it answers at all.
 *
 * A model list is the cheapest proof: no token is spent, and a refusal or a
 * wrong address is caught in the settings screen rather than after a silence a
 * beginner cannot explain.
 */
export async function probeMentor(
  settings: MentorSettings,
  signal: AbortSignal,
): Promise<ProbeResult> {
  const headers: Record<string, string> = { accept: 'application/json' }
  if (settings.apiKey) headers.authorization = `Bearer ${settings.apiKey}`

  const guard = guardedSignal(signal, PROBE_TIMEOUT_MS)
  try {
    const response = await fetch(modelsEndpoint(settings.baseUrl), {
      method: 'GET',
      headers,
      signal: guard.signal,
    })

    if (response.status === 401 || response.status === 403) {
      const detail = await readErrorDetail(response)
      return { ok: false, message: t('mentor.error.unauthorized'), detail }
    }
    if (response.status === 404) {
      // Not every address lists its models. Answering at all is the proof.
      return { ok: true, message: t('mentor.checkOkNoList'), detail: null }
    }
    if (!response.ok) {
      const detail = await readErrorDetail(response)
      return {
        ok: false,
        message: failureFor(response.status, detail, settings.model),
        detail,
      }
    }

    const count = countModels(await readBody(response))
    return {
      ok: true,
      message: count > 0 ? t('mentor.checkOkModels', { count }) : t('mentor.checkOk'),
      detail: null,
    }
  } catch (error) {
    if (guard.isTimeout() || signal.aborted) {
      return { ok: false, message: t('mentor.error.timeout'), detail: null }
    }
    return { ok: false, message: t('mentor.error.unreachable'), detail: detailOf(error) }
  } finally {
    guard.dispose()
  }
}
