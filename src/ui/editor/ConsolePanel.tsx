import { useEffect, useRef } from 'react'
import type { ConsoleEntry } from '../../engine/console'
import type { ConsoleLevel } from '../../engine/messages'
import { t } from '../../i18n'

const MARKS: Record<ConsoleLevel, string> = {
  log: '›',
  info: 'i',
  warn: '!',
  error: '×',
  debug: '·',
}

export interface ConsolePanelProps {
  entries: readonly ConsoleEntry[]
  onClear: () => void
}

export function ConsolePanel({ entries, onClear }: ConsolePanelProps) {
  const logRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const node = logRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [entries.length])

  const hasError = entries.some((entry) => entry.level === 'error')

  return (
    <section className="panel console" aria-labelledby="console-heading">
      <header className="panel__head">
        <h3 className="panel__title" id="console-heading">
          {t('console.title')}
        </h3>
        <button type="button" className="btn btn--quiet" onClick={onClear}>
          {t('console.clear')}
        </button>
      </header>
      <div
        className="console__log"
        role="log"
        aria-live="polite"
        aria-label={t('console.logLabel')}
        ref={logRef}
      >
        {entries.length === 0 ? (
          <p className="console__empty">{t('console.empty')}</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className={`console__row console__row--${entry.level}`}>
              <span className="console__mark" aria-hidden="true">
                {MARKS[entry.level]}
              </span>
              <span className="console__body">
                <span className="console__text">{entry.text}</span>
                {entry.detail ? <span className="console__detail">{entry.detail}</span> : null}
              </span>
            </div>
          ))
        )}
      </div>
      {hasError ? <p className="console__hint">{t('console.hint')}</p> : null}
    </section>
  )
}
