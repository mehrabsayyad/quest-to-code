import { t } from './i18n'
import { Bench } from './ui/Bench'

export function App() {
  return (
    <>
      <a className="skip-link" href="#editor-target">
        {t('app.skipToEditor')}
      </a>
      <div className="app">
        <Bench />
      </div>
    </>
  )
}
