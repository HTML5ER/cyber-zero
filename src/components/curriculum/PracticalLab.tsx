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
      onZeroReact?.(
        'grinning',
        `Все шаги практикума «${interactive.title}» выполнены! Отличная практическая работа.`
      );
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
      console.warn('[CYBER//ZERO] Could not copy to clipboard. Please copy manually.');
    }
  };

  const progressPercentage = Math.round(
    (completedSteps.length / interactive.steps.length) * 100
  );

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[var(--accent)]" />
          <span className="text-xs font-mono font-bold text-[var(--accent)]">
            {interactive.title}
          </span>
        </div>
        <div className="text-xs font-mono text-[var(--text-secondary)]">
          ЧЕК-ЛИСТ: <span className="text-[var(--accent)] font-bold">{completedSteps.length}</span> / {interactive.steps.length} ШАГОВ
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-1.5 rounded overflow-hidden">
        <div
          className="bg-[var(--accent)] h-full transition-all duration-300 shadow-[0_0_8px_rgba(var(--accent-rgb),0.6)]"
          style={{ width: `${progressPercentage}%` }}
        ></div>
      </div>

      {/* Steps List */}
      <div className="space-y-3 pt-1">
        {interactive.steps.map((step) => {
          const isDone = completedSteps.includes(step.stepNumber);
          const isCopied = copiedStepIdx === step.stepNumber;

          return (
            <div
              key={step.stepNumber}
              className={`p-3 rounded border transition-all ${
                isDone
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)]'
              }`}
            >
              {/* Step Header */}
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className="flex items-center gap-2 min-h-[44px] text-left cursor-pointer flex-1 group"
                >
                  <div className="text-[var(--accent)] mt-0.5">
                    {isDone ? (
                      <CheckSquare className="w-4 h-4 text-[var(--accent)]" />
                    ) : (
                      <Square className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]" />
                    )}
                  </div>
                  <span className={`text-xs font-bold font-mono ${isDone ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                    ШАГ {step.stepNumber}: {step.title}
                  </span>
                </button>

                {step.os && (
                  <span className="text-xs font-mono bg-[var(--bg-surface)] text-[var(--text-secondary)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] whitespace-nowrap">
                    {step.os}
                  </span>
                )}
              </div>

              {/* Step Instruction */}
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-sans pl-6 mb-2">
                {step.instruction}
              </p>

              {/* Command Code Block & Copy Button */}
              {step.command && (
                <div className="ml-6 mt-2 border border-[var(--border-subtle)] rounded bg-[var(--bg-terminal)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)]">
                    <span>КОМАНДА ДЛЯ ТЕРМИНАЛА:</span>
                    <button
                      type="button"
                      onClick={() => copyCommand(step.command!, step.stepNumber)}
                      className={`flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                        isCopied
                          ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.5)]'
                          : 'bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--border-strong)] hover:bg-[var(--accent)]/20'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>СКОПИРОВАНО!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>СКОПИРОВАТЬ КОМАНДУ</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="text-xs font-mono text-[var(--accent)] whitespace-pre-wrap break-all leading-relaxed bg-[var(--bg-base)] p-2 rounded border border-[var(--border-subtle)]">
                    {step.command}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Complete Button */}
      <div className="pt-2 flex flex-wrap gap-2 justify-between items-center">
        <span className="text-xs text-[var(--text-secondary)] font-sans flex items-center gap-1.5">
          {completedSteps.length === interactive.steps.length ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)] flex-shrink-0" />
              <span>Все практические шаги выполнены</span>
            </>
          ) : (
            'Отметьте выполненные шаги в чек-листе'
          )}
        </span>

        <button
          type="button"
          onClick={onComplete}
          className="min-h-[44px] flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-4 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all cursor-pointer shadow-[0_0_12px_rgba(var(--accent-rgb),0.3)]"
        >
          <span>ЗАВЕРШИТЬ ЛАБУ</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
