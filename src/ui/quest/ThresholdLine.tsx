import { useState } from 'react'
import type { CheckResult } from '../../content/quests/types'
import type { ThresholdStep } from '../../content/threshold'
import { t } from '../../i18n'

export interface ThresholdLineProps {
  step: ThresholdStep
  /** This step's number, counting from one. */
  number: number
  total: number
  results: readonly CheckResult[]
  last: boolean
  onNext: () => void
  onSkip: () => void
}

/**
 * The threshold's card, where the quest band stands.
 *
 * The same furniture as a quest — the band, the brief, the marks — without the
 * number or the seal: nothing is awarded here, and the ten quests are still
 * unopened. Remounted per step (see the key in Bench), so a hint read on one
 * step is not open on the next.
 */
export function ThresholdLine({
  step,
  number,
  total,
  results,
  last,
  onNext,
  onSkip,
}: ThresholdLineProps) {
  const [revealed, setRevealed] = useState(false)

  const passed = results.length > 0 && results.every((result) => result.passed)

  return (
    <section className="quest" aria-labelledby="threshold-title">
      <div className="quest__head">
        <p className="quest__step">
          <span>{t('threshold.step', { n: number, total })}</span>
          <span className="quest__seal-name">{t('threshold.before')}</span>
        </p>
        <h2 className="quest__title" id="threshold-title">
          {step.title}
        </h2>
        <p className="quest__concept">{step.concept}</p>
      </div>

      <div className="quest__brief">
        {step.lesson.split('\n\n').map((paragraph, index) => (
          <p className="quest__story" key={index}>
            {paragraph}
          </p>
        ))}
        <p className="quest__task">
          <span className="quest__task-label">{t('quest.taskLabel')}</span>
          {step.task}
        </p>
        {revealed ? <p className="quest__story">{step.hint}</p> : null}
      </div>

      <div className="quest__foot">
        <div className="quest__marks">
          <p className="quest__marks-title" aria-live="polite">
            {t('threshold.mark')}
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
          {revealed ? null : (
            <button
              type="button"
              className="btn btn--quiet btn--small"
              onClick={() => setRevealed(true)}
            >
              {t('quest.askHint')}
            </button>
          )}
          <button type="button" className="btn btn--quiet btn--small" onClick={onSkip}>
            {t('threshold.skip')}
          </button>
          <button
            type="button"
            className="btn btn--seal"
            onClick={onNext}
            disabled={!passed}
            title={passed ? undefined : t('threshold.locked')}
          >
            {last ? t('threshold.finish') : t('threshold.next')}
          </button>
        </div>
      </div>
    </section>
  )
}
