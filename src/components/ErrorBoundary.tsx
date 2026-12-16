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
    console.error('[CYBER//ZERO ErrorBoundary] Uncaught render error:', error, errorInfo);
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
        <div className="min-h-screen bg-[var(--bg-base)] text-[var(--status-danger)] font-mono flex items-center justify-center p-4 selection:bg-[var(--status-danger)] selection:text-[var(--accent-ink)]">
          <div className="max-w-xl w-full border-2 border-[var(--status-danger)] bg-[var(--bg-surface)] shadow-lg p-6 rounded relative">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-[var(--status-danger)]/40 pb-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-[var(--status-danger)] animate-pulse" />
              <div>
                <h1 className="text-sm sm:text-base font-bold tracking-wider text-[var(--status-danger)]">
                  СИСТЕМНЫЙ СБОЙ // КРИТИЧЕСКАЯ ОШИБКА ЯДРА
                </h1>
                <p className="text-xs text-[var(--status-danger)]/80 uppercase">
                  KERNEL_PANIC: RENDER_FAULT_DETECTED
                </p>
              </div>
            </div>

            {/* Error Message */}
            <div className="space-y-3 mb-6">
              <p className="text-xs text-[var(--text-primary)] font-sans leading-relaxed">
                Произошел непредвиденный сбой в подсистеме визуализации кибердеки. Сессия изолирована во избежание повреждения данных пользователя.
              </p>

              {this.state.error && (
                <div className="bg-[var(--bg-terminal)] border border-[var(--status-danger)]/40 p-3 rounded text-xs font-mono overflow-x-auto text-[var(--text-secondary)] max-h-48">
                  <span className="text-[var(--status-danger)] font-bold block mb-1">
                    ERR_TRACE:
                  </span>
                  <code>{this.state.error.toString()}</code>
                  {this.state.errorInfo?.componentStack && (
                    <pre className="text-xs text-[var(--status-danger)]/80 mt-2 whitespace-pre-wrap">
                      {this.state.errorInfo.componentStack.slice(0, 500)}
                    </pre>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-end pt-2 border-t border-[var(--status-danger)]/20">
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[var(--bg-elevated)] border border-[var(--status-danger)]/60 text-[var(--text-secondary)] rounded text-xs font-mono font-bold hover:bg-[var(--status-danger)]/15 hover:text-[var(--status-danger)] transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Сбросить локальные данные и перезагрузить</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 bg-[var(--status-danger)]/15 border border-[var(--status-danger)] text-[var(--status-danger)] rounded text-xs font-mono font-bold hover:bg-[var(--status-danger)] hover:text-[var(--accent-ink)] transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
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
