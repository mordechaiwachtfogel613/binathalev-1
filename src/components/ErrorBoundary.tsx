/**
 * ErrorBoundary — catches uncaught render / lifecycle errors in the React tree.
 *
 * Wrap the root of the app (or per-section) with this component.
 * On error it renders a user-friendly Hebrew fallback page with a "try again" button.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <App />
 *   </ErrorBoundary>
 *
 *   // Section-level with custom fallback:
 *   <ErrorBoundary fallback={<p>הקטע הזה לא זמין כרגע</p>}>
 *     <SomeFeature />
 *   </ErrorBoundary>
 */

import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Custom fallback UI.  If omitted, the default full-page fallback is shown. */
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message ?? 'Unknown error',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Central place to forward to an error-tracking service in the future.
    // Do NOT use console.error for production telemetry — replace this with
    // a real tracker (e.g. Sentry.captureException(error, { extra: info })).
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[ErrorBoundary] Uncaught error:', error, info)
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children

    if (this.props.fallback) return this.props.fallback

    return (
      <div
        className="min-h-screen flex items-center justify-center bg-gray-50 px-4"
        dir="rtl"
        role="alert"
        aria-live="assertive"
      >
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="text-5xl mb-4" aria-hidden="true">⚠️</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">
            אופס, משהו השתבש
          </h1>
          <p className="text-gray-500 mb-6 text-sm">
            אירעה שגיאה בלתי צפויה. ניתן לנסות לרענן את הדף.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={this.handleReset}
              className="px-5 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              נסה שוב
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              רענן דף
            </button>
          </div>
          {import.meta.env.DEV && this.state.errorMessage && (
            <details className="mt-4 text-left text-xs text-red-500 bg-red-50 rounded p-3 break-words">
              <summary className="cursor-pointer font-medium">פרטי שגיאה (dev only)</summary>
              <pre className="mt-2 whitespace-pre-wrap">{this.state.errorMessage}</pre>
            </details>
          )}
        </div>
      </div>
    )
  }
}
