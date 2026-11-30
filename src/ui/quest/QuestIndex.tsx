import { useEffect, useRef } from 'react'
import { QUESTS } from '../../content/quests'
import type { QuestId } from '../../content/quests/types'
import { useSheetFocus } from '../../hooks/useSheetFocus'
import { t } from '../../i18n'

export interface QuestIndexProps {
  current: QuestId
  sealed: readonly QuestId[]
  onSelect: (id: QuestId) => void
  /** Walk the threshold again, from the first step. */
  onOpenThreshold: () => void
  onClose: () => void
}

/**
 * All ten quests, in a sheet over the bench.
 *
 * Not a native <dialog>: the app avoids native dialogs entirely, because a
 * sandboxed page and some in-app browsers drop them without a word.
 */
export function QuestIndex({
  current,
  sealed,
  onSelect,
  onOpenThreshold,
  onClose,
}: QuestIndexProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)

  useSheetFocus(panelRef, onClose)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  return (
    <div
      className="quests"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quests-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="quests__panel" ref={panelRef}>
        <div className="quests__head">
          <div>
            <h2 className="quests__title" id="quests-title">
              {t('quest.indexTitle')}
            </h2>
            <p className="quests__lead">{t('quest.indexLead')}</p>
          </div>
          <button
            type="button"
            ref={closeRef}
            className="btn btn--quiet btn--small"
            onClick={onClose}
          >
            {t('quest.close')}
          </button>
        </div>

        <ul className="quests__list">
          {QUESTS.map((quest) => {
            const isSealed = sealed.includes(quest.id)
            const isCurrent = quest.id === current
            return (
              <li key={quest.id}>
                <button
                  type="button"
                  className={isCurrent ? 'quests__item quests__item--current' : 'quests__item'}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => onSelect(quest.id)}
                >
                  <span className="quests__num" aria-hidden="true">
                    {quest.number}
                  </span>
                  <span className="quests__text">
                    <span className="quests__name">{quest.title}</span>
                    <span className="quests__concept">{quest.concept}</span>
                  </span>
                  <span className={isSealed ? 'quests__seal quests__seal--earned' : 'quests__seal'}>
                    {isSealed ? t('quest.sealedMark') : quest.seal}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="quests__foot">
          <button type="button" className="btn btn--quiet btn--small" onClick={onOpenThreshold}>
            {t('threshold.reopen')}
          </button>
        </div>
      </div>
    </div>
  )
}
