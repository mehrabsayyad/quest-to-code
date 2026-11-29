import { useState } from 'react'
import type { CheckResult, Quest } from '../../content/quests/types'
import { t } from '../../i18n'

export interface QuestLineProps {
  quest: Quest
  results: readonly CheckResult[]
  total: number
  sealed: boolean
  sealedCount: number
  onSeal: () => void
  onOpenIndex: () => void
  onOpenMentor: () => void
}

/**
 * The brief: what the quest is, what it asks for, and what the scribe is
 * checking. Remounted on every quest change (see the key in Bench), so the
 * hints revealed for one quest never leak into the next.
 */
export function QuestLine({
  quest,
  results,
  total,
  sealed,
  sealedCount,
  onSeal,
  onOpenIndex,
  onOpenMentor,
}: QuestLineProps) {
  const [revealed, setRevealed] = useState(0)

  const passed = results.filter((result) => result.passed).length
  const allPassed = results.length > 0 && passed === results.length
  const hintsLeft = revealed < quest.hints.length

  return (
    <section className="quest" aria-labelledby="quest-title">
      <div className="quest__head">
        <p className="quest__step">
          <span>{t('quest.step', { n: quest.number, total })}</span>
          <span className="quest__seal-name">{t('quest.sealLabel', { seal: quest.seal })}</span>
        </p>
        <h2 className="quest__title" id="quest-title">
          {quest.title}
        </h2>
        <p className="quest__concept">{quest.concept}</p>
      </div>

      <div className="quest__brief">
        {quest.story.split('\n\n').map((paragraph, index) => (
          <p className="quest__story" key={index}>
            {paragraph}
          </p>
        ))}
        <div className="quest__lesson">
          <h4 className="quest__lesson-title">{t('quest.lessonLabel')}</h4>
          {quest.lesson.split('\n\n').map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <p className="quest__task">
          <span className="quest__task-label">{t('quest.taskLabel')}</span>
          {quest.task}
        </p>
        {revealed > 0 ? (
          <ol className="quest__hints">
            {quest.hints.slice(0, revealed).map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ol>
        ) : null}
      </div>

      <div className="quest__foot">
        <div className="quest__marks">
          <p className="quest__marks-title" aria-live="polite">
            {t('quest.marks', { passed, total: results.length })}
          </p>
          <ul className="checks">
            {results.map((result) => (
              <li key={result.id} className={result.passed ? 'check check--passed' : 'check'}>
                <span className="check__mark" aria-hidden="true">
                  {result.passed ? '✓' : ''}
                </span>
                <span>{result.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="quest__actions">
          {hintsLeft ? (
            <button
              type="button"
              className="btn btn--quiet btn--small"
              onClick={() => setRevealed((count) => count + 1)}
            >
              {t('quest.askHint')}
            </button>
          ) : null}
          <button type="button" className="btn btn--quiet btn--small" onClick={onOpenMentor}>
            {t('quest.openMentor')}
          </button>
          <button type="button" className="btn btn--quiet btn--small" onClick={onOpenIndex}>
            {t('quest.openIndex', { sealed: sealedCount, total })}
          </button>
          {sealed ? (
            <span className="quest__sealed">{t('quest.sealedAction')}</span>
          ) : (
            <button
              type="button"
              className="btn btn--seal"
              onClick={onSeal}
              disabled={!allPassed}
              title={allPassed ? t('quest.sealReady') : t('quest.sealLocked')}
            >
              {t('quest.sealAction')}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
