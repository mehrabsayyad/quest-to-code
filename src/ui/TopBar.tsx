import { useCallback, useEffect, useState } from 'react'
import type { SaveState } from '../hooks/useDraft'
import { t } from '../i18n'
import { Crest } from './art/Crest'

export interface TopBarProps {
  saveState: SaveState
  savedAt: number | null
  sealedCount: number
  total: number
  onReset: () => void
}

function saveText(state: SaveState, savedAt: number | null, now: number): string {
  if (state === 'unavailable') return t('autosave.unavailable')
  if (state === 'saving' || savedAt === null) return t('autosave.saving')
  const seconds = Math.max(0, Math.round((now - savedAt) / 1000))
  if (seconds < 8) return t('autosave.justNow')
  if (seconds < 90) return t('autosave.saved', { when: t('time.secondsAgo', { n: seconds }) })
  return t('autosave.saved', { when: t('time.minutesAgo', { n: Math.round(seconds / 60) }) })
}

export function TopBar({
  saveState,
  savedAt,
  sealedCount,
  total,
  onReset,
}: TopBarProps) {
  const [now, setNow] = useState(() => Date.now())
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const handle = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(handle)
  }, [])

  const confirm = useCallback(() => {
    setConfirming(false)
    onReset()
  }, [onReset])

  const cancel = useCallback(() => setConfirming(false), [])

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <Crest className="topbar__crest" />
        <div className="topbar__names">
          <h1 className="topbar__title">{t('app.title')}</h1>
          <p className="topbar__tagline">{t('app.tagline')}</p>
        </div>
      </div>
      <div className="topbar__side">
        <span className="pill">{t('app.seals', { sealed: sealedCount, total })}</span>
        <span className={`save save--${saveState}`} aria-live="polite">
          {saveText(saveState, savedAt, now)}
        </span>
        {confirming ? (
          <div
            className="confirm"
            role="group"
            aria-label={t('topbar.clearConfirmInline')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') cancel()
            }}
          >
            <span className="confirm__text" role="status">
              {t('topbar.clearConfirmInline')}
            </span>
            <button
              type="button"
              className="btn btn--seal btn--small"
              onClick={confirm}
              autoFocus
            >
              {t('topbar.clearYes')}
            </button>
            <button type="button" className="btn btn--quiet btn--small" onClick={cancel}>
              {t('topbar.clearNo')}
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn--quiet" onClick={() => setConfirming(true)}>
            {t('topbar.clear')}
          </button>
        )}
      </div>
    </header>
  )
}
