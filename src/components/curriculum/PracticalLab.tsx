import React, { useState, useEffect, useRef } from 'react';
import type { PracticalLabInteractive } from '../../types';
import { sound } from '../../utils/soundEffects';
import { copyToClipboard } from '../../utils/clipboard';
import { getStorageItem, setStorageItem } from '../../utils/storage';
import { Terminal, Copy, Check, CheckCircle2, CheckSquare, Square, ArrowRight } from 'lucide-react';

interface PracticalLabProps {
  interactive: PracticalLabInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'talking', comment: string) => void;
}

export const PracticalLab: React.FC<PracticalLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const storageKey = `cz_lab_${interactive.title.replace(/\s+/g, '_')}`;

  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    try {
      const saved = getStorageItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [copiedStepIdx, setCopiedStepIdx] = useState<number | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Sync completed steps to localStorage / CloudStorage
  useEffect(() => {
    try {
      setStorageItem(storageKey, JSON.stringify(completedSteps));
    } catch {
      // Ignore quota errors
    }
  }, [completedSteps, storageKey]);

  const toggleStep = (stepNumber: number) => {
    sound.playKeyClick();
    const next = completedSteps.includes(stepNumber)
      ? completedSteps.filter((s) => s !== stepNumber)
      : [...completedSteps, stepNumber];

    setCompletedSteps(next);
    if (next.length === interactive.steps.length) {
      sound.playSuccess();
      onZeroReact?.('grinning', `Все шаги практикума «${interactive.title}» выполнены.`);
    }
  };

  const copyCommand = async (command: string, stepNumber: number) => {
    const success = await copyToClipboard(command);
    if (success) {
      sound.playBeep(1200, 0.04);
      setCopiedStepIdx(stepNumber);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedStepIdx(null);
        copyTimerRef.current = null;
      }, 2000);
    } else {
      sound.playError();
      console.warn('[CYBERZERO] Could not copy to clipboard. Please copy manually.');
    }
  };

  const progressPercentage = Math.round(
    (completedSteps.length / interactive.steps.length) * 100
  );

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
            {interactive.title}
          </span>
        </div>
        <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
          Чек-лист:{' '}
          <span className="text-[var(--text-primary)] font-medium">
            {completedSteps.length}
          </span>{' '}
          / {interactive.steps.length} шагов
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-1 rounded-full overflow-hidden">
        <div
          className="bg-[var(--accent)] h-full transition-[width] duration-300"
          style={{ width: `${progressPercentage}%` }}
        />
      </div>

      {/* Steps List */}
      <div className="space-y-3">
        {interactive.steps.map((step) => {
          const isDone = completedSteps.includes(step.stepNumber);
          const isCopied = copiedStepIdx === step.stepNumber;

          return (
            <div
              key={step.stepNumber}
              className={`p-4 rounded-xl border transition-colors space-y-2 ${
                isDone
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)]'
                  : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)]'
              }`}
            >
              {/* Step Header */}
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className="flex items-center gap-3 min-h-[44px] text-left cursor-pointer flex-1 group"
                >
                  <span className="shrink-0">
                    {isDone ? (
                      <CheckSquare
                        className="w-4 h-4 text-[var(--status-success)]"
                        strokeWidth={1.5}
                      />
                    ) : (
                      <Square
                        className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]"
                        strokeWidth={1.5}
                      />
                    )}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-primary)] tabular-nums">
                    Шаг {step.stepNumber}: {step.title}
                  </span>
                </button>

                {step.os && (
                  <span className="text-xs font-mono bg-[var(--bg-surface)] text-[var(--text-secondary)] px-2 py-1 rounded-md border border-[var(--border-subtle)] whitespace-nowrap mt-2">
                    {step.os}
                  </span>
                )}
              </div>

              {/* Step Instruction */}
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed sm:pl-6">
                {step.instruction}
              </p>

              {/* Command Code Block & Copy Button */}
              {step.command && (
                <div className="sm:ml-6 border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-base)] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Команда для терминала
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCommand(step.command!, step.stepNumber)}
                      className={`flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium transition-colors active:scale-[0.98] cursor-pointer border ${
                        isCopied
                          ? 'bg-[var(--bg-elevated)] border-[var(--status-success)] text-[var(--status-success)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-4 h-4" strokeWidth={1.5} />
                          <span>Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" strokeWidth={1.5} />
                          <span>Скопировать команду</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="text-xs font-mono text-[var(--text-primary)] whitespace-pre-wrap break-all leading-relaxed bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)]">
                    {step.command}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Complete Button */}
      <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-between sm:items-center">
        <span className="text-xs sm:text-sm text-[var(--text-secondary)] flex items-center gap-2">
          {completedSteps.length === interactive.steps.length ? (
            <>
              <CheckCircle2
                className="w-4 h-4 text-[var(--status-success)] shrink-0"
                strokeWidth={1.5}
              />
              <span>Все практические шаги выполнены</span>
            </>
          ) : (
            'Отметьте выполненные шаги в чек-листе'
          )}
        </span>

        <button
          type="button"
          onClick={onComplete}
          className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
        >
          <span>Завершить практикум</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};
