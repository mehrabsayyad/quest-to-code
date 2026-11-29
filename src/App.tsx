import { t } from './i18n'
import { Bench } from './ui/Bench'
import { ErrorBoundary } from './ui/ErrorBoundary'

export function App() {
  return (
    <ErrorBoundary>
      <a className="skip-link" href="#editor-target">
        {t('app.skipToEditor')}
      </a>
      <div className="app">
        <Bench />
      </div>
    </ErrorBoundary>
  )
}
