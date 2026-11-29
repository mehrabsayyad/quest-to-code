import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import {
  fromBlocked,
  fromDialog,
  fromError,
  fromGuard,
  fromNotice,
  fromParseProblem,
  fromUser,
  type ConsoleEntry,
} from '../engine/console'
import { createNonce, parseFrameMessage, postPing } from '../engine/messages'
import { BLANK_SRCDOC, buildSandboxDocument, type SourceFiles } from '../engine/sandbox'

export type PreviewStatus = 'idle' | 'running' | 'ready' | 'frozen'

export interface RunOptions {
  /** Guarding is off for exactly one development scenario. */
  guardLoops?: boolean
}

export interface PreviewController {
  frameRef: RefObject<HTMLIFrameElement | null>
  status: PreviewStatus
  entries: ConsoleEntry[]
  run: (files: SourceFiles, options?: RunOptions) => void
  stop: () => void
  clear: () => void
  notice: (text: string) => void
}

const HEARTBEAT_MS = 500
const STALL_PINGS = 3
const MAX_ENTRIES = 300

/**
 * Owns the preview frame: builds its document, validates everything it says,
 * and watches for silence.
 *
 * The loop guard inside the frame is what actually stops runaway code; this
 * heartbeat is the backstop for the case where code swallows the guard's error
 * and keeps spinning. If the frame goes quiet, the UI says so and offers a way
 * to tear it down.
 */
export function usePreview(): PreviewController {
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const [status, setStatus] = useState<PreviewStatus>('idle')
  const [entries, setEntries] = useState<ConsoleEntry[]>([])

  const nonceRef = useRef('')
  const pingSeqRef = useRef(0)
  const pongSeqRef = useRef(0)
  const watchdogRef = useRef<number | null>(null)
  const statusRef = useRef<PreviewStatus>('idle')

  const applyStatus = useCallback((next: PreviewStatus) => {
    statusRef.current = next
    setStatus(next)
  }, [])

  const append = useCallback((items: ConsoleEntry[]) => {
    if (items.length === 0) return
    setEntries((previous) => {
      const next = [...previous, ...items]
      return next.length > MAX_ENTRIES ? next.slice(next.length - MAX_ENTRIES) : next
    })
  }, [])

  const stopWatchdog = useCallback(() => {
    if (watchdogRef.current !== null) {
      window.clearInterval(watchdogRef.current)
      watchdogRef.current = null
    }
  }, [])

  const startWatchdog = useCallback(() => {
    stopWatchdog()
    pingSeqRef.current = 0
    pongSeqRef.current = 0
    watchdogRef.current = window.setInterval(() => {
      const frame = frameRef.current
      const nonce = nonceRef.current
      if (!frame || !nonce) return

      pingSeqRef.current += 1
      const target = frame.contentWindow
      if (target) postPing(target, nonce, pingSeqRef.current)

      // Count unanswered pings rather than comparing wall-clock time. A
      // backgrounded tab has its timers throttled by the browser, so elapsed
      // time says nothing about the frame; but a healthy frame answers every
      // ping however slowly the clock ticks, and a stuck one answers none.
      if (pingSeqRef.current - pongSeqRef.current > STALL_PINGS) {
        applyStatus('frozen')
        stopWatchdog()
      }
    }, HEARTBEAT_MS)
  }, [applyStatus, stopWatchdog])

  const notice = useCallback(
    (text: string) => {
      append([fromNotice(text)])
    },
    [append],
  )

  const run = useCallback(
    (files: SourceFiles, options?: RunOptions) => {
      const frame = frameRef.current
      const nonce = createNonce()
      nonceRef.current = nonce
      pingSeqRef.current = 0
      pongSeqRef.current = 0

      const built = buildSandboxDocument(files, { nonce, guardLoops: options?.guardLoops })
      if (built.parseError) {
        append([fromParseProblem(built.parseError.message, built.parseError.line)])
      }
      if (built.blockedUrls > 0) {
        append([fromBlocked('url')])
      }
      if (!frame) return

      applyStatus('running')
      // Assigning srcdoc navigates the frame; the parent stays responsive while
      // the browser tears the old document down.
      frame.srcdoc = built.srcdoc
      startWatchdog()
    },
    [append, applyStatus, startWatchdog],
  )

  const stop = useCallback(() => {
    stopWatchdog()
    const frame = frameRef.current
    if (frame) {
      frame.srcdoc = BLANK_SRCDOC
    }
    nonceRef.current = ''
    applyStatus('idle')
  }, [applyStatus, stopWatchdog])

  const clear = useCallback(() => setEntries([]), [])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current
      if (!frame || event.source !== frame.contentWindow) return

      const message = parseFrameMessage(event.data, nonceRef.current)
      if (!message) return

      switch (message.type) {
        case 'ready':
          applyStatus('ready')
          break
        case 'pong':
          pongSeqRef.current = Math.max(pongSeqRef.current, message.seq)
          break
        case 'done':
          if (statusRef.current === 'running') applyStatus('ready')
          break
        case 'console':
          append(message.entries.map(fromUser))
          break
        case 'guard':
          append([fromGuard(message)])
          applyStatus('ready')
          break
        case 'error':
          append([fromError(message.message, message.line)])
          break
        case 'blocked':
          append([fromBlocked(message.feature)])
          break
        case 'dialog':
          append([fromDialog(message)])
          break
        default:
          break
      }
    }

    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      stopWatchdog()
    }
  }, [append, applyStatus, stopWatchdog])

  return { frameRef, status, entries, run, stop, clear, notice }
}
