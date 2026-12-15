import React, { useState, useEffect, useRef } from 'react';
import type { PracticalLabInteractive } from '../../types';
import { sound } from '../../utils/soundEffects';
import { copyToClipboard } from '../../utils/clipboard';
import { getStorageItem, setStorageItem } from '../../utils/storage';
import { Terminal, Copy, Check, CheckSquare, Square, ArrowRight } from 'lucide-react';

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
    <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 rounded-lg space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00ff66]/20 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#00ff66]" />
          <span className="text-xs font-mono font-bold text-[#00ff66]">
            {interactive.title}
          </span>
        </div>
        <div className="text-[11px] font-mono text-gray-400">
          ЧЕК-ЛИСТ: <span className="text-[#00ff66] font-bold">{completedSteps.length}</span> / {interactive.steps.length} ШАГОВ
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-black/60 border border-white/10 h-1.5 rounded overflow-hidden">
        <div
          className="bg-[#00ff66] h-full transition-all duration-300 shadow-[0_0_8px_#00ff66]"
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
                  ? 'bg-[#00170a] border-[#00ff66]/40'
                  : 'bg-black/70 border-white/[0.08]'
              }`}
            >
              {/* Step Header */}
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className="flex items-center gap-2 text-left cursor-pointer flex-1 group"
                >
                  <div className="text-[#00ff66] mt-0.5">
                    {isDone ? (
                      <CheckSquare className="w-4 h-4 text-[#00ff66]" />
                    ) : (
                      <Square className="w-4 h-4 text-gray-500 group-hover:text-gray-300" />
                    )}
                  </div>
                  <span className={`text-xs font-bold font-mono ${isDone ? 'text-[#00ff66]' : 'text-gray-200'}`}>
                    ШАГ {step.stepNumber}: {step.title}
                  </span>
                </button>

                {step.os && (
                  <span className="text-[10px] font-mono bg-white/[0.06] text-gray-300 px-1.5 py-0.5 rounded border border-white/10 whitespace-nowrap">
                    {step.os}
                  </span>
                )}
              </div>

              {/* Step Instruction */}
              <p className="text-xs text-gray-300 leading-relaxed font-sans pl-6 mb-2">
                {step.instruction}
              </p>

              {/* Command Code Block & Copy Button */}
              {step.command && (
                <div className="ml-6 mt-2 border border-white/10 rounded bg-[#010603] p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono text-gray-500">
                    <span>КОМАНДА ДЛЯ ТЕРМИНАЛА:</span>
                    <button
                      type="button"
                      onClick={() => copyCommand(step.command!, step.stepNumber)}
                      className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                        isCopied
                          ? 'bg-[#00ff66] text-black shadow-[0_0_10px_rgba(0,255,102,0.5)]'
                          : 'bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30 hover:bg-[#00ff66]/20'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>СКОПИРОВАНО! ✓</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>СКОПИРОВАТЬ КОМАНДУ</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="text-[11px] font-mono text-[#00ff66] whitespace-pre-wrap break-all leading-relaxed bg-black/60 p-2 rounded border border-white/[0.04]">
                    {step.command}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Complete Button */}
      <div className="pt-2 flex justify-between items-center">
        <span className="text-[11px] text-gray-500 font-mono">
          {completedSteps.length === interactive.steps.length
            ? '✓ Все практические шаги выполнены'
            : 'Отметьте выполненные шаги в чек-листе'}
        </span>

        <button
          type="button"
          onClick={onComplete}
          className="flex items-center gap-2 bg-[#00ff66] text-black font-bold px-4 py-2.5 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
        >
          <span>ЗАВЕРШИТЬ ЛАБУ</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
