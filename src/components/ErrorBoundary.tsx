import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[CYBERZERO ErrorBoundary] Uncaught render error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      try {
        if (typeof window.location?.reload === 'function') {
          window.location.reload();
          return;
        }
      } catch {
        // Fallback for restricted WebViews
      }
      try {
        window.location.replace(window.location.href);
      } catch {
        // Ignore fallback errors
      }
    }
  };

  private handleResetAndReload = (): void => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('cyberzero_player_state_v1');
        window.localStorage.removeItem('cyberzero_community_cases_v1');
        for (let i = window.localStorage.length - 1; i >= 0; i -= 1) {
          const key = window.localStorage.key(i);
          if (key && key.startsWith('cz_module_session_')) {
            window.localStorage.removeItem(key);
          }
        }
      } catch {
        // Ignore storage errors in restricted WebViews
      }
    }
    this.handleReload();
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans flex items-center justify-center p-6 selection:bg-[var(--accent)] selection:text-[var(--accent-ink)]">
          <div className="max-w-xl w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 relative overflow-hidden">
            <span
              aria-hidden="true"
              className="absolute left-0 top-6 bottom-6 w-0.5 rounded-full bg-[var(--status-danger)]"
            />

            {/* Header */}
            <div className="flex items-start gap-3 border-b border-[var(--border-subtle)] pb-4 mb-4">
              <div className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-[var(--status-danger)]" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-medium text-[var(--text-primary)] leading-snug">
                  Системный сбой // Критическая ошибка ядра
                </h1>
                <p className="text-xs font-mono text-[var(--status-danger)] mt-1">
                  KERNEL_PANIC: RENDER_FAULT_DETECTED
                </p>
              </div>
            </div>

            {/* Error Message */}
            <div className="space-y-4 mb-6">
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Произошёл непредвиденный сбой интерфейса. Текущая сессия изолирована, чтобы сохранить прогресс без повреждений.
              </p>

              {this.state.error && (
                <div className="bg-[var(--bg-rail)] border border-[var(--border-subtle)] p-4 rounded-xl text-xs font-mono overflow-x-auto text-[var(--text-secondary)] max-h-48">
                  <span className="text-[var(--text-muted)] block mb-2">
                    Диагностика ошибки
                  </span>
                  <code className="text-[var(--text-primary)]">{this.state.error.toString()}</code>
                  {this.state.errorInfo?.componentStack && (
                    <pre className="text-xs text-[var(--text-muted)] mt-2 whitespace-pre-wrap">
                      {this.state.errorInfo.componentStack.slice(0, 500)}
                    </pre>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-end pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-secondary)] rounded-lg text-sm font-medium hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] active:scale-[0.98] transition-colors duration-150 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>Сбросить локальные данные и перезагрузить</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[var(--text-primary)] text-[var(--bg-base)] rounded-lg text-sm font-medium hover:bg-white active:scale-[0.98] transition-colors duration-150 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>Перезапустить</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
