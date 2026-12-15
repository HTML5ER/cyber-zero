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
        <div className="min-h-screen bg-[#030805] text-[#ff3366] font-mono flex items-center justify-center p-4 selection:bg-[#ff3366] selection:text-black">
          <div className="max-w-xl w-full border-2 border-[#ff3366] bg-[#0d0205] shadow-[0_0_25px_rgba(255,51,102,0.4)] p-6 rounded relative">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-[#ff3366]/40 pb-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-[#ff3366] animate-pulse" />
              <div>
                <h1 className="text-sm sm:text-base font-bold tracking-wider text-[#ff3366]">
                  СИСТЕМНЫЙ СБОЙ // КРИТИЧЕСКАЯ ОШИБКА ЯДРА
                </h1>
                <p className="text-[10px] text-[#ff3366]/70 uppercase">
                  KERNEL_PANIC: RENDER_FAULT_DETECTED
                </p>
              </div>
            </div>

            {/* Error Message */}
            <div className="space-y-3 mb-6">
              <p className="text-xs text-[#caffd8] leading-relaxed">
                Произошел непредвиденный сбой в подсистеме визуализации кибердеки. Сессия изолирована во избежание повреждения данных пользователя.
              </p>

              {this.state.error && (
                <div className="bg-black/90 border border-[#ff3366]/40 p-3 rounded text-[11px] font-mono overflow-x-auto text-[#ff99aa] max-h-48">
                  <span className="text-[#ff3366] font-bold block mb-1">
                    ERR_TRACE:
                  </span>
                  <code>{this.state.error.toString()}</code>
                  {this.state.errorInfo?.componentStack && (
                    <pre className="text-[10px] text-[#ff3366]/60 mt-2 whitespace-pre-wrap">
                      {this.state.errorInfo.componentStack.slice(0, 500)}
                    </pre>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-end pt-2 border-t border-[#ff3366]/20">
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-black/60 border border-[#ff3366]/60 text-[#ff99aa] rounded text-xs font-mono font-bold hover:bg-[#ff3366]/20 hover:text-[#ff3366] transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Сбросить локальные данные и перезагрузить</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-[#ff3366]/20 border border-[#ff3366] text-[#ff3366] rounded text-xs font-mono font-bold hover:bg-[#ff3366] hover:text-black transition-all cursor-pointer shadow-[0_0_10px_rgba(255,51,102,0.3)]"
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
