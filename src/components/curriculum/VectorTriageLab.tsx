import React, { useState, useMemo } from 'react';
import type { VectorTriageInteractive } from '../../types';
import { useGame } from '../../context/useGame';
import { sound } from '../../utils/soundEffects';
import {
  Crosshair,
  ShieldAlert,
  ArrowRight,
  Award,
  RotateCcw,
  AlertTriangle,
  Activity
} from 'lucide-react';

interface VectorTriageLabProps {
  interactive: VectorTriageInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'angry' | 'talking', comment: string) => void;
}

export const VectorTriageLab: React.FC<VectorTriageLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const { recordAffinityAttempt } = useGame();
  const [currentScenarioIdx, setCurrentScenarioIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentScenario = interactive.scenarios[currentScenarioIdx];
  const isAnswered = selectedOptionId !== null;

  const shuffledOptions = useMemo(() => {
    const opts = [...currentScenario.options];
    let s = 0;
    const seed = currentScenario.scenarioId;
    for (let i = 0; i < seed.length; i++) {
      s = ((s << 5) - s + seed.charCodeAt(i)) | 0;
    }
    for (let i = opts.length - 1; i > 0; i--) {
      s = (Math.imul(s ^ (s >>> 15), 0x6d2b79f5) + i) | 0;
      const rnd = Math.abs(s) % (i + 1);
      [opts[i], opts[rnd]] = [opts[rnd], opts[i]];
    }
    return opts;
  }, [currentScenario]);

  const handleSelectOption = (optionId: string) => {
    if (isAnswered) return;
    setSelectedOptionId(optionId);

    const option = currentScenario.options.find((o) => o.optionId === optionId);
    const optimal = Boolean(option?.isOptimal);
    recordAffinityAttempt(currentScenario.affinityTag, optimal);

    if (optimal) {
      sound.playSuccess();
      setScore((s) => s + 1);
      onZeroReact?.('grinning', 'Выверенное решение. Риски и последствия оценены точно.');
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        'Неоптимальный выбор. Возможен побочный ущерб сервису или неполное устранение вектора атаки.'
      );
    }
  };

  const handleNextScenario = () => {
    sound.playBeep(1100, 0.04);
    if (currentScenarioIdx + 1 < interactive.scenarios.length) {
      setCurrentScenarioIdx((i) => i + 1);
      setSelectedOptionId(null);
    } else {
      setIsFinished(true);
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playBeep(900, 0.04);
    setCurrentScenarioIdx(0);
    setSelectedOptionId(null);
    setScore(0);
    setIsFinished(false);
  };

  if (isFinished) {
    const percentage = Math.round((score / interactive.scenarios.length) * 100);
    const passed = percentage >= 50;

    return (
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-4 text-center">
        <div
          className={`w-12 h-12 mx-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center ${
            passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
          }`}
        >
          {passed ? (
            <Award className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
          )}
        </div>
        <div className="space-y-1">
          <span className="text-xs font-mono text-[var(--text-muted)] block">
            Итоги тактического триажа
          </span>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {passed ? 'Тактический триаж завершён' : 'Аттестация не сдана (менее 50%)'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Оптимальных решений принято:{' '}
            <span
              className={`font-mono tabular-nums font-medium ${
                passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
              }`}
            >
              {score}
            </span>{' '}
            из{' '}
            <span className="font-mono tabular-nums">
              {interactive.scenarios.length} ({percentage}%)
            </span>
          </p>
        </div>

        <div
          className={`p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl text-xs sm:text-sm leading-relaxed ${
            passed
              ? 'text-[var(--text-primary)]'
              : 'border-l-2 border-l-[var(--status-danger)] text-[var(--status-danger)]'
          }`}
        >
          {passed ? (
            percentage >= 80 ? (
              <p>
                Точный баланс между эффективностью действий и отказоустойчивостью инфраструктуры.
              </p>
            ) : (
              <p>
                Зачёт получен. Большинство решений верны; в аудите критично не нарушать работу продуктивных серверов.
              </p>
            )
          ) : (
            <p>
              Порог не пройден (требуется не менее 50%). Для перехода дальше повторите тренажёр с опорой на приоритизацию рисков и векторов атаки.
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className={`${
              passed
                ? 'flex-1 bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                : 'w-full bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white'
            } min-h-[44px] py-2 px-4 rounded-lg text-sm font-medium transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
            Повторить триаж
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[44px] py-2 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white text-sm font-medium transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              Продолжить
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
    );
  }

  const isRed = currentScenario.affinityTag === 'red';

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          {isRed ? (
            <Crosshair className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          ) : (
            <ShieldAlert className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          )}
          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
            {interactive.title}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-mono px-2 py-1 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            <span
              className={`w-2 h-2 rounded-full ${
                isRed ? 'bg-[var(--status-danger)]' : 'bg-[var(--status-info)]'
              }`}
            />
            {currentScenario.roleBadge}
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-terminal)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
            Сценарий {currentScenarioIdx + 1} / {interactive.scenarios.length}
          </span>
        </div>
      </div>

      {/* Scenario Briefing & Context */}
      <div className="space-y-2">
        <h4 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
          {currentScenario.title}
        </h4>
        <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
          {currentScenario.context}
        </div>
      </div>

      {/* Options Stack */}
      <div className="space-y-3">
        <span className="text-xs font-medium text-[var(--text-secondary)] block">
          Выберите тактический вектор действий
        </span>

        {shuffledOptions.map((option, idx) => {
          const isSelected = selectedOptionId === option.optionId;

          let cardClass =
            'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] cursor-pointer active:scale-[0.98]';
          if (isAnswered) {
            if (option.isOptimal) {
              cardClass =
                'border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] bg-[var(--bg-elevated)]';
            } else if (isSelected && !option.isOptimal) {
              cardClass =
                'border-[var(--border-strong)] border-l-2 border-l-[var(--status-danger)] bg-[var(--bg-elevated)]';
            } else {
              cardClass = 'border-[var(--border-subtle)] bg-[var(--bg-base)] opacity-50';
            }
          }

          return (
            <div
              key={option.optionId}
              role="button"
              tabIndex={isAnswered ? -1 : 0}
              onClick={() => handleSelectOption(option.optionId)}
              onKeyDown={(e) => {
                if (!isAnswered && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleSelectOption(option.optionId);
                }
              }}
              className={`min-h-[44px] p-4 rounded-xl border transition-colors text-left space-y-3 ${cardClass}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="text-xs font-mono tabular-nums px-2 py-1 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)] leading-relaxed">
                    {option.label}
                  </span>
                </div>
                {isAnswered && (
                  <span
                    className={`text-xs font-mono px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-terminal)] shrink-0 ${
                      option.isOptimal
                        ? 'text-[var(--status-success)]'
                        : 'text-[var(--status-danger)]'
                    }`}
                  >
                    {option.metricsBadge}
                  </span>
                )}
              </div>

              {/* Revealed Details after selection */}
              {isAnswered && isSelected && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                  {/* Consequence Log */}
                  <div className="bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                      <Activity
                        className="w-4 h-4 text-[var(--text-muted)] shrink-0"
                        strokeWidth={1.5}
                      />
                      <span>Лог последствий на сервере</span>
                    </div>
                    <pre
                      className={`text-xs font-mono whitespace-pre-wrap leading-relaxed ${
                        option.isOptimal
                          ? 'text-[var(--status-success)]'
                          : 'text-[var(--status-danger)]'
                      }`}
                    >
                      {option.consequenceLog}
                    </pre>
                  </div>

                  {/* Explanation */}
                  <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                    <span className="text-xs font-medium text-[var(--text-muted)] block">
                      Методический анализ решения
                    </span>
                    <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                      {option.explanation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Next Button */}
      {isAnswered && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleNextScenario}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
          >
            {currentScenarioIdx + 1 < interactive.scenarios.length ? (
              <>
                Следующий сценарий
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </>
            ) : (
              <>
                Результаты триажа
                <Award className="w-4 h-4" strokeWidth={1.5} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
