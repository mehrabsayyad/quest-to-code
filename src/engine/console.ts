import { t } from '../i18n'
import type { ConsoleLevel, FrameMessage, RawConsoleEntry } from './messages'

/**
 * Turns raw failure text into something a beginner can act on. Browser errors
 * are written for people who already know JavaScript; these are written for
 * someone on their first afternoon.
 */

export type EntryKind = 'user' | 'guard' | 'error'

export interface ConsoleEntry {
  id: string
  level: ConsoleLevel
  kind: EntryKind
  text: string
  /** The browser's own words, kept for anyone who wants them. */
  detail?: string
}

let counter = 0

function nextId(): string {
  counter += 1
  return `entry-${counter}`
}

export function fromUser(raw: RawConsoleEntry): ConsoleEntry {
  return {
    id: nextId(),
    level: raw.level,
    kind: 'user',
    text: raw.text,
  }
}

type GuardMessage = Extract<FrameMessage, { type: 'guard' }>

export function fromGuard(message: GuardMessage): ConsoleEntry {
  const text =
    message.reason === 'timers'
      ? t('guard.timers', { count: message.count })
      : message.reason === 'time'
        ? t('guard.time', { ms: message.ms })
        : t('guard.loop', { steps: message.steps })

  return {
    id: nextId(),
    level: message.reason === 'timers' ? 'warn' : 'error',
    kind: 'guard',
    text,
  }
}

/** The phrases a beginner is most likely to meet, in order of specificity. */
const RECURSION = /maximum call stack size exceeded|too much recursion|stack overflow|allocation failed/i
const UNDEFINED_WORD = /^(?:Uncaught (?:ReferenceError: )?)?['"]?([\w$.]+)['"]? is not defined$/i
const UNDEFINED_WORD_SAFARI = /^Can['’]t find variable:\s*([\w$.]+)$/i
const NOT_A_FUNCTION = /^(?:Uncaught (?:TypeError: )?)?['"]?([\w$.]+)['"]? is not a function$/i
const NULLISH =
  /cannot read propert(?:y|ies) of (?:null|undefined)|cannot set propert(?:y|ies) of (?:null|undefined)|null is not an object|undefined is not an object|is null or undefined/i
const SYNTAX =
  /^(?:Uncaught )?SyntaxError|unexpected token|unexpected end of (?:input|script)|invalid or unexpected token|unexpected identifier|unexpected number|illegal character|missing \) after argument list|missing ; before statement|expected expression/i

export function describeFailure(message: string): string {
  const text = message.trim()
  if (RECURSION.test(text)) return t('error.recursion')

  const undefinedWord = UNDEFINED_WORD.exec(text) ?? UNDEFINED_WORD_SAFARI.exec(text)
  if (undefinedWord) return t('error.undefinedWord', { name: undefinedWord[1] ?? '?' })

  const notAFunction = NOT_A_FUNCTION.exec(text)
  if (notAFunction) return t('error.notAFunction', { name: notAFunction[1] ?? '?' })

  if (NULLISH.test(text)) return t('error.nullish')
  if (SYNTAX.test(text)) return t('error.syntax')

  return t('error.generic')
}

export function fromError(message: string, line: number): ConsoleEntry {
  const location = line > 0 ? ` (line ${line})` : ''
  return {
    id: nextId(),
    level: 'error',
    kind: 'error',
    text: describeFailure(message),
    detail: `${message}${location}`,
  }
}

/** A failure we detected ourselves, before any code ran. */
export function fromParseProblem(message: string, line: number): ConsoleEntry {
  return {
    id: nextId(),
    level: 'error',
    kind: 'error',
    text: t('error.syntax'),
    detail: line > 0 ? `${message} (line ${line})` : message,
  }
}

/** Something the sandbox refused to run because it could not be guarded. */
export function fromBlocked(feature: string): ConsoleEntry {
  const text =
    feature === 'timer'
      ? t('blocked.timer')
      : feature === 'url'
        ? t('blocked.url')
        : t('blocked.text')
  return { id: nextId(), level: 'warn', kind: 'guard', text }
}

type DialogMessage = Extract<FrameMessage, { type: 'dialog' }>

/**
 * alert(), confirm() and prompt(), answered in the console.
 *
 * The frame is sandboxed without allow-modals, so the browser would drop these
 * calls in silence. Every tutorial a beginner reads uses alert() early, so the
 * message is reported here rather than swallowed.
 */
export function fromDialog(message: DialogMessage): ConsoleEntry {
  const said = message.message.trim() || '…'
  const text =
    message.kind === 'confirm'
      ? t('dialog.confirm', { message: said })
      : message.kind === 'prompt'
        ? t('dialog.prompt', { message: said })
        : t('dialog.alert', { message: said })
  return { id: nextId(), level: 'info', kind: 'user', text }
}

export function fromNotice(text: string, level: ConsoleLevel = 'info'): ConsoleEntry {
  return { id: nextId(), level, kind: 'user', text }
}
