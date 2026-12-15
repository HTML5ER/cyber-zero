import React, { useState, useMemo } from 'react';
import type { VectorTriageInteractive } from '../../types';
import { useGame } from '../../context/GameContext';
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
      <div className="border border-[#00e5ff]/40 bg-[#020a0d] p-5 rounded-lg space-y-4 text-center font-mono">
        <div
          className={`w-12 h-12 mx-auto rounded-full ${
            passed
              ? 'bg-[#00e5ff]/10 border-[#00e5ff] text-[#00e5ff]'
              : 'bg-red-950/60 border-red-600 text-red-500'
          } border flex items-center justify-center`}
        >
          {passed ? <Award className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
        </div>
        <div>
          <span className="text-[10px] text-[#00e5ff] tracking-widest uppercase block">
            // VECTOR TRIAGE LAB SUMMARY
          </span>
          <h3 className="text-base font-bold text-[#caffd8] uppercase tracking-wider mt-1">
            {passed ? 'ТАКТИЧЕСКИЙ ТРИАЖ УСПЕШНО ЗАВЕРШЕН' : 'АТТЕСТАЦИЯ НЕ СДАНА (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Оптимальных решений принято:{' '}
            <span className={`font-bold ${passed ? 'text-[#00e5ff]' : 'text-red-400'}`}>
              {score}
            </span>{' '}
            из {interactive.scenarios.length} ({percentage}%)
          </p>
        </div>

        <div className="p-3 bg-black/60 border border-[#00e5ff]/20 rounded text-xs text-[#c2f7ff] leading-relaxed">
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
            <p className="text-red-300">
              Порог не пройден (требуется {'>='} 50%). Для перехода дальше повтори тренажер и примени формулу приоритизации HTB.
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className="flex-1 py-2.5 px-3 rounded border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ПОВТОРИТЬ ТРИАЖ
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 py-2.5 px-3 rounded bg-[#00e5ff] text-black text-xs font-bold hover:bg-[#85f3ff] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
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
    <div className="border border-[#00e5ff]/40 bg-[#020a0d] p-4 sm:p-5 rounded-lg space-y-4 font-mono">
      {/* Top Status Bar */}
      <div className="flex items-center justify-between border-b border-[#00e5ff]/20 pb-2.5">
        <div className="flex items-center gap-2">
          {isRed ? (
            <Crosshair className="w-4 h-4 text-[#ff3366]" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-[#00e5ff]" />
          )}
          <span className="text-xs font-bold text-[#caffd8] tracking-wider uppercase">
            {interactive.title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
              isRed
                ? 'bg-[#ff3366]/10 border-[#ff3366]/40 text-[#ff3366]'
                : 'bg-[#00e5ff]/10 border-[#00e5ff]/40 text-[#00e5ff]'
            }`}
          >
            {currentScenario.roleBadge}
          </span>
          <span className="text-[11px] text-[#00e5ff] bg-black/60 px-2 py-0.5 rounded border border-[#00e5ff]/30 font-bold">
            СЦЕНАРИЙ {currentScenarioIdx + 1} / {interactive.scenarios.length}
          </span>
        </div>
      </div>

      {/* Scenario Briefing & Context */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-white font-sans">{currentScenario.title}</h4>
        <div className="p-3 bg-black/70 border border-white/10 rounded text-xs text-gray-200 font-sans leading-relaxed">
          {currentScenario.context}
        </div>
      </div>

      {/* Options Stack */}
      <div className="space-y-2.5">
        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
          ВЫБЕРИТЕ ТАКТИЧЕСКИЙ ВЕКТОР ДЕЙСТВИЙ:
        </span>

        {shuffledOptions.map((option) => {
          const isSelected = selectedOptionId === option.optionId;

          let btnBorder = 'border-white/10 hover:border-[#00e5ff]/40 bg-black/60';
          if (isAnswered) {
            if (option.isOptimal) {
              btnBorder = 'border-[#00ff66] bg-[#00170a] shadow-[0_0_8px_rgba(0,255,102,0.2)]';
            } else if (isSelected && !option.isOptimal) {
              btnBorder = 'border-[#ff3366] bg-[#1a0006] shadow-[0_0_8px_rgba(255,51,102,0.2)]';
            } else {
              btnBorder = 'border-white/5 bg-black/40 opacity-50';
            }
          } else if (isSelected) {
            btnBorder = 'border-[#00e5ff] bg-[#001720]';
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
                !isAnswered ? 'cursor-pointer hover:bg-white/[0.03]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#00e5ff] flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-sans font-bold text-white">
                    {option.label}
                  </span>
                </div>
                {isAnswered && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold flex-shrink-0 ${
                      option.isOptimal
                        ? 'border-[#00ff66]/50 bg-[#00ff66]/10 text-[#00ff66]'
                        : 'border-[#ff3366]/50 bg-[#ff3366]/10 text-[#ff3366]'
                    }`}
                  >
                    {option.metricsBadge}
                  </span>
                )}
              </div>

              {/* Revealed Details after selection */}
              {isAnswered && isSelected && (
                <div className="pt-2 border-t border-white/10 space-y-2 text-xs">
                  {/* Consequence Log */}
                  <div className="bg-black/90 p-2.5 rounded border border-white/10 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5 text-gray-400 text-[10px] mb-1 font-bold">
                      <Activity className="w-3 h-3 text-[#00e5ff]" />
                      <span>ЛОГ ПОСЛЕДСТВИЙ НА СЕРВЕРЕ:</span>
                    </div>
                    <pre
                      className={`whitespace-pre-wrap leading-relaxed ${
                        option.isOptimal ? 'text-[#00ff66]' : 'text-[#ff3366]'
                      }`}
                    >
                      {option.consequenceLog}
                    </pre>
                  </div>

                  {/* Explanation */}
                  <div className="p-2.5 rounded bg-black/40 text-gray-300 font-sans leading-relaxed">
                    <span className="text-[10px] font-mono text-gray-400 block uppercase font-bold mb-0.5">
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
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#00e5ff] text-black font-bold px-5 py-2.5 rounded text-xs hover:bg-[#85f3ff] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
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
