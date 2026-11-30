import type { RefObject } from 'react'
import type { PreviewStatus } from '../../hooks/usePreview'
import knightImage from '../../assets/knight-at-work.jpeg'
import { t } from '../../i18n'

export interface PreviewPanelProps {
  frameRef: RefObject<HTMLIFrameElement | null>
  status: PreviewStatus
  onBreak: () => void
}

export function PreviewPanel({ frameRef, status, onBreak }: PreviewPanelProps) {
  const idle = status === 'idle'
  const frozen = status === 'frozen'

  return (
    <section className="panel preview" aria-labelledby="preview-heading">
      <header className="panel__head">
        <h3 className="panel__title" id="preview-heading">
          {t('preview.title')}
        </h3>
        <span className="pill pill--quiet">
          {status === 'running' ? t('preview.running') : t('preview.subtitle')}
        </span>
      </header>
      <div className="preview__stage">
        <iframe
          ref={frameRef}
          className="preview__frame"
          title={t('preview.frameLabel')}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
        />
        {idle ? (
          <div className="preview__veil">
            <img className="preview__knight" src={knightImage} alt="" aria-hidden="true" />
            <p className="preview__empty">{t('preview.empty')}</p>
          </div>
        ) : null}
        {frozen ? (
          <div className="preview__veil preview__veil--alert" role="alert">
            <h4 className="preview__alert-title">{t('preview.frozen.title')}</h4>
            <p className="preview__alert-body">{t('preview.frozen.body')}</p>
            <button type="button" className="btn btn--seal" onClick={onBreak}>
              {t('preview.frozen.action')}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
