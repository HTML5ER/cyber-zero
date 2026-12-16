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
      onZeroReact?.(
        'grinning',
        `Тактически выверенное решение! Матрица рисков и последствий оценена безупречно.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Критический просчет! Побочный ущерб сервису или неполная ликвидация вектора атаки.`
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
      <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4 text-center font-mono">
        <div
          className={`w-12 h-12 mx-auto rounded ${
            passed
              ? 'bg-[var(--accent)]/10 border-[var(--accent)] text-[var(--accent)]'
              : 'bg-[var(--status-danger)]/15 border-[var(--status-danger)] text-[var(--status-danger)]'
          } border flex items-center justify-center`}
        >
          {passed ? <Award className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
        </div>
        <div>
          <span className="text-xs text-[var(--accent)] tracking-widest uppercase block">
            // VECTOR TRIAGE LAB SUMMARY
          </span>
          <h3 className="text-base font-bold text-[var(--text-primary)] uppercase tracking-wider mt-1">
            {passed ? 'ТАКТИЧЕСКИЙ ТРИАЖ УСПЕШНО ЗАВЕРШЕН' : 'АТТЕСТАЦИЯ НЕ СДАНА (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] font-sans mt-1">
            Оптимальных решений принято:{' '}
            <span className={`font-mono font-bold ${passed ? 'text-[var(--accent)]' : 'text-[var(--status-danger)]'}`}>
              {score}
            </span>{' '}
            из <span className="font-mono">{interactive.scenarios.length} ({percentage}%)</span>
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-xs font-sans text-[var(--text-primary)] leading-relaxed">
          {passed ? (
            percentage >= 80 ? (
              <p>
                Блестящее стратегическое мышление! Ты точно балансируешь между эффективностью эксплойта и отказоустойчивостью инфраструктуры.
              </p>
            ) : (
              <p>
                Зачет получен! Большинство решений верны, но помни: в реальном аудите главное правило — не уронить прод-сервера заказчика.
              </p>
            )
          ) : (
            <p className="text-[var(--status-danger)]">
              Порог не пройден (требуется {'>='} 50%). Для перехода дальше повтори тренажер и примени методику приоритизации рисков и векторов атаки.
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className="flex-1 min-h-[44px] py-2.5 px-3 rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ПОВТОРИТЬ ТРИАЖ
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold hover:bg-[var(--accent-bright)] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
            >
              ПРОДОЛЖИТЬ
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  const isRed = currentScenario.affinityTag === 'red';

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4 font-mono">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2">
          {isRed ? (
            <Crosshair className="w-4 h-4 text-[var(--status-danger)]" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-[var(--accent)]" />
          )}
          <span className="text-xs font-bold text-[var(--text-primary)] tracking-wider uppercase">
            {interactive.title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded border ${
              isRed
                ? 'bg-[var(--status-danger)]/10 border-[var(--status-danger)]/40 text-[var(--status-danger)]'
                : 'bg-[var(--accent)]/10 border-[var(--border-strong)] text-[var(--accent)]'
            }`}
          >
            {currentScenario.roleBadge}
          </span>
          <span className="text-xs text-[var(--accent)] bg-[var(--bg-terminal)] px-2 py-0.5 rounded border border-[var(--border-subtle)] font-bold">
            СЦЕНАРИЙ {currentScenarioIdx + 1} / {interactive.scenarios.length}
          </span>
        </div>
      </div>

      {/* Scenario Briefing & Context */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-[var(--text-primary)] font-sans">{currentScenario.title}</h4>
        <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-xs text-[var(--text-primary)] font-sans leading-relaxed">
          {currentScenario.context}
        </div>
      </div>

      {/* Options Stack */}
      <div className="space-y-2.5">
        <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-wider block">
          ВЫБЕРИТЕ ТАКТИЧЕСКИЙ ВЕКТОР ДЕЙСТВИЙ:
        </span>

        {shuffledOptions.map((option) => {
          const isSelected = selectedOptionId === option.optionId;

          let btnBorder = 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--bg-terminal)]';
          if (isAnswered) {
            if (option.isOptimal) {
              btnBorder = 'border-[var(--status-success)] bg-[var(--status-success)]/15';
            } else if (isSelected && !option.isOptimal) {
              btnBorder = 'border-[var(--status-danger)] bg-[var(--status-danger)]/15';
            } else {
              btnBorder = 'border-[var(--border-subtle)] bg-[var(--bg-base)] opacity-50';
            }
          } else if (isSelected) {
            btnBorder = 'border-[var(--accent)] bg-[var(--bg-elevated)]';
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
              className={`p-3.5 rounded border transition-all text-left space-y-2 ${btnBorder} ${
                !isAnswered ? 'cursor-pointer hover:bg-[var(--bg-elevated)]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[var(--accent)] flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-sans font-bold text-[var(--text-primary)]">
                    {option.label}
                  </span>
                </div>
                {isAnswered && (
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded border font-bold flex-shrink-0 ${
                      option.isOptimal
                        ? 'border-[var(--status-success)]/50 bg-[var(--status-success)]/10 text-[var(--status-success)]'
                        : 'border-[var(--status-danger)]/50 bg-[var(--status-danger)]/10 text-[var(--status-danger)]'
                    }`}
                  >
                    {option.metricsBadge}
                  </span>
                )}
              </div>

              {/* Revealed Details after selection */}
              {isAnswered && isSelected && (
                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-xs">
                  {/* Consequence Log */}
                  <div className="bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--border-subtle)] font-mono text-xs">
                    <div className="flex items-center gap-1.5 text-[var(--text-muted)] text-xs mb-1 font-bold">
                      <Activity className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>ЛОГ ПОСЛЕДСТВИЙ НА СЕРВЕРЕ:</span>
                    </div>
                    <pre
                      className={`whitespace-pre-wrap leading-relaxed ${
                        option.isOptimal ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
                      }`}
                    >
                      {option.consequenceLog}
                    </pre>
                  </div>

                  {/* Explanation */}
                  <div className="p-2.5 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] font-sans leading-relaxed">
                    <span className="text-xs font-mono text-[var(--text-muted)] block uppercase font-bold mb-0.5">
                      МЕТОДИЧЕСКИЙ АНАЛИЗ РЕШЕНИЯ:
                    </span>
                    <p>{option.explanation}</p>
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
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-5 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
          >
            {currentScenarioIdx + 1 < interactive.scenarios.length ? (
              <>
                СЛЕДУЮЩИЙ СЦЕНАРИЙ
                <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                РЕЗУЛЬТАТЫ ТРИАЖА
                <Award className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
