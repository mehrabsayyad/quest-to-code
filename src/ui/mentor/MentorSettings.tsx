import { useEffect, useRef, useState } from 'react'
import { probeMentor, type ProbeResult } from '../../ai/mentor'
import { normaliseBaseUrl, type MentorSettings as Settings } from '../../ai/settings'
import { useSheetFocus } from '../../hooks/useSheetFocus'
import { t } from '../../i18n'

export interface MentorSettingsProps {
  settings: Settings
  /** False when this browser refused to keep them. */
  onSave: (next: Settings) => boolean
  onForget: () => void
  onClose: () => void
}

/**
 * The address, the model and the key, in a sheet of their own.
 *
 * Nothing is saved until Save: a half-typed address must not become the one the
 * scribe is asked at. "Check the address" is the exception — it spends no
 * token, and it is the only way to tell an address that will not answer from
 * an answer that is slow.
 */
export function MentorSettings({ settings, onSave, onForget, onClose }: MentorSettingsProps) {
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl)
  const [model, setModel] = useState(settings.model)
  const [apiKey, setApiKey] = useState(settings.apiKey)
  const [remembered, setRemembered] = useState(settings.remembered)
  const [problem, setProblem] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [probe, setProbe] = useState<ProbeResult | null>(null)
  const [checking, setChecking] = useState(false)
  const [forgetting, setForgetting] = useState(false)

  const urlRef = useRef<HTMLInputElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  useSheetFocus(panelRef, onClose)

  useEffect(() => {
    urlRef.current?.focus({ preventScroll: true })
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  /** The three fields as settings, or null when one of them cannot be used. */
  const read = (): Settings | null => {
    const address = normaliseBaseUrl(baseUrl)
    if (!address) {
      setProblem(t('mentor.problem.baseUrl'))
      return null
    }
    const name = model.trim()
    if (!name) {
      setProblem(t('mentor.problem.model'))
      return null
    }
    return { baseUrl: address, model: name, apiKey: apiKey.trim(), remembered }
  }

  const save = () => {
    setNote(null)
    setProbe(null)
    const next = read()
    if (!next) return
    const kept = onSave(next)
    setBaseUrl(next.baseUrl)
    setModel(next.model)
    setApiKey(next.apiKey)
    setProblem(null)
    setNote(kept ? t('mentor.saved') : t('mentor.problem.storage'))
  }

  const check = () => {
    setProbe(null)
    const next = read()
    if (!next) return
    setProblem(null)

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setChecking(true)

    void probeMentor(next, controller.signal)
      .then((result) => setProbe(result))
      .catch(() => setProbe(null))
      .finally(() => {
        if (abortRef.current === controller) abortRef.current = null
        setChecking(false)
      })
  }

  const forget = () => {
    setForgetting(false)
    onForget()
    setBaseUrl('')
    setModel('')
    setApiKey('')
    setRemembered(false)
    setProblem(null)
    setNote(null)
    setProbe(null)
  }

  return (
    <div
      className="sheet sheet--setup"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="sheet__panel" ref={panelRef}>
        <header className="sheet__head">
          <div>
            <h2 className="sheet__title" id="setup-title">
              {t('mentor.settingsTitle')}
            </h2>
            <p className="sheet__lead">{t('mentor.settingsLead')}</p>
          </div>
          <div className="sheet__actions">
            <button type="button" className="btn btn--quiet btn--small" onClick={onClose}>
              {t('mentor.close')}
            </button>
          </div>
        </header>

        <form
          className="setup"
          onSubmit={(event) => {
            event.preventDefault()
            save()
          }}
        >
          <div className="setup__field">
            <label className="setup__label" htmlFor="setup-url">
              {t('mentor.baseUrlLabel')}
            </label>
            <input
              id="setup-url"
              ref={urlRef}
              className="setup__input"
              type="text"
              inputMode="url"
              value={baseUrl}
              placeholder="https://api.openai.com/v1"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => setBaseUrl(event.target.value)}
            />
            <p className="setup__help">{t('mentor.baseUrlHelp')}</p>
          </div>

          <div className="setup__field">
            <label className="setup__label" htmlFor="setup-model">
              {t('mentor.modelLabel')}
            </label>
            <input
              id="setup-model"
              className="setup__input"
              type="text"
              value={model}
              placeholder="gpt-4o-mini"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(event) => setModel(event.target.value)}
            />
            <p className="setup__help">{t('mentor.modelHelp')}</p>
          </div>

          <div className="setup__field">
            <label className="setup__label" htmlFor="setup-key">
              {t('mentor.apiKeyLabel')}
            </label>
            <input
              id="setup-key"
              className="setup__input"
              type="password"
              value={apiKey}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setApiKey(event.target.value)}
            />
            <p className="setup__help">{t('mentor.apiKeyHelp')}</p>
          </div>

          <label className="setup__check">
            <input
              type="checkbox"
              checked={remembered}
              onChange={(event) => setRemembered(event.target.checked)}
            />
            <span>{t('mentor.remember')}</span>
          </label>
          <p className="setup__help">{t('mentor.rememberHelp')}</p>

          {problem ? (
            <p className="setup__note setup__problem" role="alert">
              {problem}
            </p>
          ) : null}
          {note ? <p className="setup__note">{note}</p> : null}
          {probe ? (
            <div
              className={
                probe.ok ? 'setup__note setup__answer' : 'setup__note setup__problem'
              }
              role="status"
            >
              <p>{probe.message}</p>
              {probe.detail ? <span className="setup__detail">{probe.detail}</span> : null}
            </div>
          ) : null}

          <div className="setup__foot">
            {forgetting ? (
              <div
                className="confirm"
                role="group"
                aria-label={t('mentor.forgetConfirm')}
                onKeyDown={(event) => {
                  if (event.key !== 'Escape') return
                  // The question, not the sheet: Escape answers the smaller one.
                  event.preventDefault()
                  setForgetting(false)
                }}
              >
                <span className="confirm__text">{t('mentor.forgetConfirm')}</span>
                <button type="button" className="btn btn--seal btn--small" onClick={forget}>
                  {t('mentor.forgetYes')}
                </button>
                <button
                  type="button"
                  className="btn btn--quiet btn--small"
                  onClick={() => setForgetting(false)}
                >
                  {t('mentor.forgetNo')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn--quiet btn--small"
                onClick={() => setForgetting(true)}
              >
                {t('mentor.forget')}
              </button>
            )}

            <button
              type="button"
              className="btn btn--small"
              onClick={check}
              disabled={checking}
            >
              {checking ? t('mentor.checking') : t('mentor.check')}
            </button>
            <button type="submit" className="btn btn--ink btn--small">
              {t('mentor.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
