import { useEffect, useRef, useState } from 'react'
import { isConfigured, type MentorSettings } from '../../ai/settings'
import type { MentorMessage, MentorStatus } from '../../hooks/useMentor'
import { useSheetFocus } from '../../hooks/useSheetFocus'
import { t } from '../../i18n'

export interface MentorPanelProps {
  settings: MentorSettings
  messages: readonly MentorMessage[]
  status: MentorStatus
  onAsk: (question: string) => void
  onStop: () => void
  onClear: () => void
  onOpenSettings: () => void
  onClose: () => void
}

/**
 * The scribe, in a sheet over the bench.
 *
 * A sheet rather than a third column: the bench already gives the editor and the
 * preview every rem of the screen, and a narrow column of prose would cost the
 * player the very code the scribe is talking about.
 *
 * The answer is shown as text, never as markup: the words come from a stranger's
 * address, and the bench renders none of it as HTML.
 */
export function MentorPanel({
  settings,
  messages,
  status,
  onAsk,
  onStop,
  onClear,
  onOpenSettings,
  onClose,
}: MentorPanelProps) {
  const [question, setQuestion] = useState('')
  const fieldRef = useRef<HTMLTextAreaElement | null>(null)
  const logRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  useSheetFocus(panelRef, onClose)

  const configured = isConfigured(settings)
  const thinking = status === 'thinking'
  const canSend = configured && !thinking && question.trim() !== ''

  useEffect(() => {
    fieldRef.current?.focus({ preventScroll: true })
  }, [])

  // The list is new on every streamed delta, so this follows the words as they
  // arrive rather than only when a turn is added.
  useEffect(() => {
    const node = logRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages])

  const send = () => {
    if (!canSend) return
    onAsk(question.trim())
    setQuestion('')
  }

  return (
    <div
      className="sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scribe-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="sheet__panel" ref={panelRef}>
        <header className="sheet__head">
          <div>
            <h2 className="sheet__title" id="scribe-title">
              {t('mentor.title')}
            </h2>
            <p className="sheet__lead">{t('mentor.lead')}</p>
          </div>
          <div className="sheet__actions">
            {configured ? <span className="pill pill--quiet">{settings.model}</span> : null}
            <button type="button" className="btn btn--quiet btn--small" onClick={onOpenSettings}>
              {t('mentor.settings')}
            </button>
            {messages.length > 0 ? (
              <button type="button" className="btn btn--quiet btn--small" onClick={onClear}>
                {t('mentor.clear')}
              </button>
            ) : null}
            <button type="button" className="btn btn--quiet btn--small" onClick={onClose}>
              {t('mentor.close')}
            </button>
          </div>
        </header>

        {configured ? null : (
          <div className="scribe__setup">
            <p className="scribe__setup-title">{t('mentor.setupTitle')}</p>
            <p className="scribe__setup-body">{t('mentor.setupBody')}</p>
            <button type="button" className="btn btn--ink btn--small" onClick={onOpenSettings}>
              {t('mentor.setupAction')}
            </button>
          </div>
        )}

        <div className="scribe__log" ref={logRef}>
          {messages.length === 0 ? <p className="scribe__empty">{t('mentor.empty')}</p> : null}
          {messages.map((message) => {
            const waiting = message.role === 'assistant' && !message.text && !message.failure
            return (
              <div key={message.id} className={`scribe__turn scribe__turn--${message.role}`}>
                <span className="scribe__who">
                  {message.role === 'user' ? t('mentor.youLabel') : t('mentor.scribeLabel')}
                </span>
                {message.text ? <p className="scribe__text">{message.text}</p> : null}
                {waiting && thinking ? (
                  <p className="scribe__text scribe__waiting">{t('mentor.thinking')}</p>
                ) : null}
                {message.failure ? (
                  <div className="scribe__failure" role="alert">
                    <p className="scribe__failure-text">{message.failure.message}</p>
                    {message.failure.detail ? (
                      <span className="scribe__detail">{message.failure.detail}</span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>

        <p className="sr-only" aria-live="polite">
          {thinking ? t('mentor.thinking') : ''}
        </p>

        <form
          className="scribe__composer"
          onSubmit={(event) => {
            event.preventDefault()
            send()
          }}
        >
          <label className="sr-only" htmlFor="scribe-question">
            {t('mentor.placeholder')}
          </label>
          <textarea
            id="scribe-question"
            ref={fieldRef}
            className="scribe__field"
            rows={2}
            value={question}
            placeholder={t('mentor.placeholder')}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                send()
              }
            }}
          />
          <div className="scribe__composer-foot">
            <p className="scribe__hint">{t('mentor.composerHint')}</p>
            {thinking ? (
              <button type="button" className="btn btn--quiet btn--small" onClick={onStop}>
                {t('mentor.stop')}
              </button>
            ) : (
              <button type="submit" className="btn btn--ink btn--small" disabled={!canSend}>
                {t('mentor.send')}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
