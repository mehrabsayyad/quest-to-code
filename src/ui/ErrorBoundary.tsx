import { Component, type ErrorInfo, type ReactNode } from 'react'
import { t } from '../i18n'

/** Every key this app owns starts here; the scribe's key is kept apart. */
const PREFIX = 'quest-to-code:'
const SCRIBE = 'quest-to-code:mentor'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  failed: boolean
}

/**
 * The last resort: a page that failed.
 *
 * A white page is the one failure a beginner cannot report and cannot leave:
 * there is nothing to read, nothing to press, and no way to know that a reload
 * would help. This turns any thrown render into paper with two ways out.
 *
 * A class, because a boundary is the one thing React has no hook for.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Worth a line for whoever is working on the bench; the player gets the
    // paper below instead of this.
    console.error('The bench came apart', error, info.componentStack)
  }

  /** Erase the drafts, the progress and the threshold, but not the scribe. */
  private erase = () => {
    try {
      const stale: string[] = []
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index)
        if (key && key.startsWith(PREFIX) && !key.startsWith(SCRIBE)) stale.push(key)
      }
      for (const key of stale) window.localStorage.removeItem(key)
    } catch {
      // A browser that refuses to read storage has nothing to erase.
    }
    window.location.reload()
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div className="crash" role="alert">
        <h1 className="crash__title">{t('crash.title')}</h1>
        <p className="crash__body">{t('crash.body')}</p>
        <div className="crash__actions">
          <button type="button" className="btn btn--seal" onClick={() => window.location.reload()}>
            {t('crash.reload')}
          </button>
          <button type="button" className="btn btn--quiet" onClick={this.erase}>
            {t('crash.erase')}
          </button>
        </div>
      </div>
    )
  }
}
