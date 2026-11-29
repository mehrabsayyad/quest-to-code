/**
 * The parent/frame message protocol.
 *
 * The preview frame has an opaque origin, so anything it posts could have been
 * produced by the player's own code. Every field is therefore validated here
 * before the UI touches it: wrong nonce, unknown type, wrong shape or oversized
 * payloads are dropped. Nothing from the frame is ever used as HTML.
 */

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error' | 'debug'

export interface RawConsoleEntry {
  level: ConsoleLevel
  text: string
}

export type FrameMessage =
  | { type: 'ready' }
  | { type: 'done' }
  | { type: 'pong'; seq: number }
  | { type: 'console'; entries: RawConsoleEntry[] }
  | {
      type: 'guard'
      reason: 'loop' | 'time' | 'timers'
      steps: number
      ms: number
      count: number
    }
  | { type: 'error'; message: string; line: number; column: number }
  | { type: 'blocked'; feature: string }
  | { type: 'dialog'; kind: 'alert' | 'confirm' | 'prompt'; message: string }

export interface PingMessage {
  qtc: true
  nonce: string
  type: 'ping'
  seq: number
}

const LEVELS: readonly string[] = ['log', 'info', 'warn', 'error', 'debug']
const MAX_TEXT = 4000
const MAX_ENTRIES = 40
const MAX_MESSAGE = 4000

function clip(text: string, limit: number): string {
  return text.length > limit ? text.slice(0, limit) : text
}

function toCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.max(0, Math.min(Math.trunc(value), 1_000_000_000))
}

function toLevel(value: unknown): ConsoleLevel {
  return typeof value === 'string' && LEVELS.includes(value) ? (value as ConsoleLevel) : 'log'
}

/**
 * Accept a message from the preview frame, or return null. `nonce` is unique
 * per run, so a stale frame — or code that tries to talk to us — cannot pass.
 */
export function parseFrameMessage(data: unknown, nonce: string): FrameMessage | null {
  if (typeof data !== 'object' || data === null) return null
  const record = data as Record<string, unknown>
  if (record.qtc !== true) return null
  if (typeof record.nonce !== 'string' || record.nonce !== nonce || !nonce) return null
  if (typeof record.type !== 'string') return null

  switch (record.type) {
    case 'ready':
      return { type: 'ready' }
    case 'done':
      return { type: 'done' }
    case 'pong':
      return { type: 'pong', seq: toCount(record.seq) }
    case 'console': {
      const raw = Array.isArray(record.entries) ? record.entries.slice(0, MAX_ENTRIES) : []
      const entries: RawConsoleEntry[] = []
      for (const item of raw) {
        if (typeof item !== 'object' || item === null) continue
        const entry = item as Record<string, unknown>
        if (typeof entry.text !== 'string') continue
        const text = clip(entry.text, MAX_TEXT)
        if (!text) continue
        entries.push({ level: toLevel(entry.level), text })
      }
      return entries.length > 0 ? { type: 'console', entries } : null
    }
    case 'guard': {
      const reason =
        record.reason === 'time' ? 'time' : record.reason === 'timers' ? 'timers' : 'loop'
      return {
        type: 'guard',
        reason,
        steps: toCount(record.steps),
        ms: toCount(record.ms),
        count: toCount(record.count),
      }
    }
    case 'error':
      return {
        type: 'error',
        message:
          typeof record.message === 'string'
            ? clip(record.message, MAX_MESSAGE)
            : 'Unknown error',
        line: toCount(record.line),
        column: toCount(record.column),
      }
    case 'blocked':
      return {
        type: 'blocked',
        feature: typeof record.feature === 'string' ? clip(record.feature, 40) : 'text',
      }
    case 'dialog': {
      const kind =
        record.kind === 'confirm' ? 'confirm' : record.kind === 'prompt' ? 'prompt' : 'alert'
      return {
        type: 'dialog',
        kind,
        message: typeof record.message === 'string' ? clip(record.message, MAX_TEXT) : '',
      }
    }
    default:
      return null
  }
}

export function postPing(target: Window, nonce: string, seq: number): void {
  const message: PingMessage = { qtc: true, nonce, type: 'ping', seq }
  try {
    target.postMessage(message, '*')
  } catch {
    /* a torn-down frame throws; the watchdog will notice the silence */
  }
}

/** A nonce that cannot collide between runs. */
export function createNonce(): string {
  const bytes = new Uint8Array(12)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256)
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
