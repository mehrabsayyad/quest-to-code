import { useCallback, useEffect, useRef, useState } from 'react'
import { MentorError, streamMentor } from '../ai/mentor'
import type { MentorContext, MentorTurn } from '../ai/prompt'
import { isConfigured, type MentorSettings } from '../ai/settings'
import type { QuestId } from '../content/quests/types'
import { t } from '../i18n'

export type MentorStatus = 'idle' | 'thinking'

export interface MentorFailure {
  message: string
  detail: string | null
}

export interface MentorMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  /** Set when this reply failed; words written before the failure are kept. */
  failure?: MentorFailure
}

export interface MentorController {
  messages: readonly MentorMessage[]
  status: MentorStatus
  configured: boolean
  ask: (question: string, context: MentorContext) => void
  stop: () => void
  clear: () => void
}

type Pages = Partial<Record<string, MentorMessage[]>>

/** The same empty list every time, so an empty quest does not re-render. */
const NO_MESSAGES: MentorMessage[] = []

let counter = 0

function nextId(): string {
  counter += 1
  return `mentor-${counter}`
}

/**
 * The scribe's side of the bench, one conversation per quest.
 *
 * A quest keeps its own page, like its own draft: switching quests must not
 * throw away what was asked in the last one. Nothing is stored, though — a
 * conversation is not worth a key in the browser's storage, and the drafts are.
 */
export function useMentor(settings: MentorSettings, questId: QuestId): MentorController {
  const [pages, setPages] = useState<Pages>({})
  const [status, setStatus] = useState<MentorStatus>('idle')

  const pagesRef = useRef<Pages>(pages)
  pagesRef.current = pages
  const settingsRef = useRef<MentorSettings>(settings)
  settingsRef.current = settings

  const abortRef = useRef<AbortController | null>(null)
  const busyRef = useRef(false)

  const messages = pages[questId] ?? NO_MESSAGES

  const fail = useCallback((page: string, replyId: string, failure: MentorFailure) => {
    setPages((previous) => {
      const list = previous[page]
      if (!list) return previous
      const index = list.findIndex((message) => message.id === replyId)
      if (index < 0) return previous
      const next = list.slice()
      next[index] = { ...next[index], failure }
      return { ...previous, [page]: next }
    })
  }, [])

  /** A reply that was stopped before it said anything leaves no bubble. */
  const drop = useCallback((page: string, replyId: string) => {
    setPages((previous) => {
      const list = previous[page]
      if (!list) return previous
      const next = list.filter((message) => message.id !== replyId)
      if (next.length === list.length) return previous
      return { ...previous, [page]: next }
    })
  }, [])

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const clear = useCallback(() => {
    abortRef.current?.abort()
    setPages((previous) => {
      if (previous[questId] === undefined) return previous
      const next = { ...previous }
      delete next[questId]
      return next
    })
  }, [questId])

  useEffect(() => {
    return () => {
      // The bench is going away: a reply that arrives into nothing is worse
      // than one that never arrives.
      abortRef.current?.abort()
    }
  }, [])

  const ask = useCallback(
    (question: string, context: MentorContext) => {
      const text = question.trim()
      if (!text || busyRef.current) return

      const current = settingsRef.current
      const page = context.quest.id
      const history: MentorTurn[] = (pagesRef.current[page] ?? [])
        .filter((message) => message.failure === undefined && message.text.trim() !== '')
        .map((message) => ({ role: message.role, text: message.text }))

      const asked: MentorMessage = { id: nextId(), role: 'user', text }
      const replyId = nextId()

      setPages((previous) => ({
        ...previous,
        [page]: [...(previous[page] ?? []), asked, { id: replyId, role: 'assistant', text: '' }],
      }))

      if (!isConfigured(current)) {
        fail(page, replyId, { message: t('mentor.error.notConfigured'), detail: null })
        return
      }

      const controller = new AbortController()
      abortRef.current = controller
      busyRef.current = true
      setStatus('thinking')

      let heard = false

      const finish = () => {
        if (abortRef.current === controller) abortRef.current = null
        busyRef.current = false
        setStatus('idle')
      }

      void streamMentor(
        current,
        context,
        history,
        text,
        (delta) => {
          heard = true
          setPages((previous) => {
            const list = previous[page]
            if (!list) return previous
            const index = list.findIndex((message) => message.id === replyId)
            if (index < 0) return previous
            const next = list.slice()
            next[index] = { ...next[index], text: next[index].text + delta }
            return { ...previous, [page]: next }
          })
        },
        controller.signal,
      )
        .then(() => {
          if (!heard) fail(page, replyId, { message: t('mentor.error.empty'), detail: null })
        })
        .catch((error: unknown) => {
          if (error instanceof MentorError) {
            if (error.canceled) {
              if (!heard) drop(page, replyId)
              return
            }
            fail(page, replyId, { message: error.message, detail: error.detail })
            return
          }
          // A bug in the request is still a failure the player must see.
          fail(page, replyId, { message: t('mentor.error.unreachable'), detail: null })
        })
        .finally(finish)
    },
    [drop, fail],
  )

  return {
    messages,
    status,
    configured: isConfigured(settings),
    ask,
    stop,
    clear,
  }
}
