import React, { useState, useMemo } from 'react';
import type { RoleMatcherInteractive } from '../../types';
import { sound } from '../../utils/soundEffects';
import { ShieldAlert, CheckCircle2, XCircle, ArrowRight, Award, RotateCcw, AlertTriangle } from 'lucide-react';

interface RoleMatcherLabProps {
  interactive: RoleMatcherInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'angry' | 'talking', comment: string) => void;
}

export const RoleMatcherLab: React.FC<RoleMatcherLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const [currentCaseIdx, setCurrentCaseIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentCase = interactive.cases[currentCaseIdx];
  const isAnswered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === currentCase?.correctAnswer;

  const shuffledOptions = useMemo(() => {
    const opts = [...interactive.optionsPool];
    let s = 0;
    const seed = `${currentCase?.caseId || ''}_${currentCaseIdx}_${interactive.title}`;
    for (let i = 0; i < seed.length; i++) {
      s = ((s << 5) - s + seed.charCodeAt(i)) | 0;
    }
    for (let i = opts.length - 1; i > 0; i--) {
      s = (Math.imul(s ^ (s >>> 15), 0x6d2b79f5) + i) | 0;
      const rnd = Math.abs(s) % (i + 1);
      [opts[i], opts[rnd]] = [opts[rnd], opts[i]];
    }
    return opts;
  }, [currentCase?.caseId, currentCaseIdx, interactive.title, interactive.optionsPool]);

  const handleSelectOption = (option: string) => {
    if (isAnswered) return;
    setSelectedAnswer(option);

    const correct = option === currentCase.correctAnswer;
    if (correct) {
      sound.playSuccess();
      setScore((s) => s + 1);
      onZeroReact?.(
        'grinning',
        `Точно в яблочко! ${option} классифицирован верно.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Промах! Это не ${option}. Внимательнее изучай мотивацию и метод в описании.`
      );
    }
  };

  const handleNextCase = () => {
    sound.playBeep(1100, 0.04);
    if (currentCaseIdx + 1 < interactive.cases.length) {
      setCurrentCaseIdx((i) => i + 1);
      setSelectedAnswer(null);
    } else {
      setIsFinished(true);
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playBeep(900, 0.04);
    setCurrentCaseIdx(0);
    setSelectedAnswer(null);
    setScore(0);
    setIsFinished(false);
  };

  if (isFinished) {
    const percentage = Math.round((score / interactive.cases.length) * 100);
    const passed = percentage >= 50;

    return (
      <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 rounded-lg space-y-4 text-center">
        <div className={`w-12 h-12 mx-auto rounded-full ${passed ? 'bg-[#00ff66]/10 border-[#00ff66] text-[#00ff66]' : 'bg-red-950/60 border-red-600 text-red-500'} border flex items-center justify-center`}>
          {passed ? <Award className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
        </div>
        <div>
          <h3 className="text-base font-bold text-[#caffd8] uppercase tracking-wider">
            {passed ? 'ТРЕНАЖЁР ЗАВЕРШЁН' : 'ТЕСТ НЕ СДАН (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Правильно классифицировано: <span className={`font-bold ${passed ? 'text-[#00ff66]' : 'text-red-400'}`}>{score}</span> из {interactive.cases.length} ({percentage}%)
          </p>
        </div>

        <div className="p-3 bg-black/60 border border-[#00ff66]/20 rounded text-xs text-[#caffd8]">
          {passed ? (
            percentage >= 80 ? (
              <p>Отличная работа, оператор! Ты безошибочно различаешь намерения, скоуп и квалификацию киберугроз.</p>
            ) : (
              <p>Зачёт получен! Ты верно классифицировал большинство кейсов, но повтори ключевые различия между категориями.</p>
            )
          ) : (
            <p className="text-red-300">
              Порог не пройден (требуется минимум 50%). Для перехода дальше необходимо повторить тренажёр и классифицировать кейсы более точно. Доступ заблокирован.
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className={`${passed ? 'flex-1' : 'w-full'} min-h-[44px] py-2.5 px-3 rounded border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ПОВТОРИТЬ
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[#00ff66] text-black text-xs font-bold hover:bg-[#caffd8] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.3)]"
            >
              ПРОДОЛЖИТЬ
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 rounded-lg space-y-4">
      {/* Header with Case Counter and Progress */}
      <div className="flex items-center justify-between border-b border-[#00ff66]/20 pb-2.5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#00ff66]" />
          <span className="text-xs font-mono font-bold text-[#00ff66]">
            {interactive.title}
          </span>
        </div>
        <span className="text-[11px] font-mono bg-[#00ff66]/10 text-[#00ff66] px-2 py-0.5 rounded border border-[#00ff66]/30">
          КЕЙС {currentCaseIdx + 1} ИЗ {interactive.cases.length}
        </span>
      </div>

      {/* Case Scenario Box */}
      <div className="bg-black/70 border border-white/[0.08] p-3.5 rounded">
        <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest block mb-1">
          // ОПИСАНИЕ ИНЦИДЕНТА
        </span>
        <p className="text-xs sm:text-sm text-[#caffd8] leading-relaxed font-sans">
          {currentCase.scenario}
        </p>
      </div>

      {/* Target prompt */}
      <div className="text-[11px] font-mono text-gray-400">
        Выберите подходящую категорию для данного кейса:
      </div>

      {/* Options Grid (Mobile friendly 2-col / 1-col on small) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {shuffledOptions.map((option) => {
          const isThisSelected = selectedAnswer === option;
          const isThisCorrect = option === currentCase.correctAnswer;

          let btnClass = 'bg-[#031508] border-white/10 text-gray-200 hover:border-[#00ff66]/50 hover:bg-[#00ff66]/5';

          if (isAnswered) {
            if (isThisCorrect) {
              btnClass = 'bg-[#00ff66]/20 border-[#00ff66] text-[#00ff66] font-bold shadow-[0_0_10px_rgba(0,255,102,0.2)]';
            } else if (isThisSelected) {
              btnClass = 'bg-[#ff3366]/20 border-[#ff3366] text-[#ff3366] font-bold';
            } else {
              btnClass = 'opacity-40 border-gray-800 text-gray-500 cursor-not-allowed';
            }
          }

          return (
            <button
              key={option}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectOption(option)}
              className={`p-2.5 rounded border text-left text-xs font-mono transition-all flex items-center justify-between cursor-pointer min-h-[44px] ${btnClass}`}
            >
              <span>{option}</span>
              {isAnswered && isThisCorrect && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00ff66] flex-shrink-0 ml-1" />
              )}
              {isAnswered && isThisSelected && !isThisCorrect && (
                <XCircle className="w-3.5 h-3.5 text-[#ff3366] flex-shrink-0 ml-1" />
              )}
            </button>
          );
        })}
      </div>

      {/* Immediate Explanation Banner */}
      {isAnswered && (
        <div
          className={`p-3 rounded border text-xs leading-relaxed space-y-1 transition-all ${
            isCorrect
              ? 'bg-[#00ff66]/10 border-[#00ff66]/40 text-[#caffd8]'
              : 'bg-[#ff3366]/10 border-[#ff3366]/40 text-[#ffd0d8]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
            {isCorrect ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00ff66]" />
                <span className="text-[#00ff66]">ВЕРНО: {currentCase.correctAnswer}</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-[#ff3366]" />
                <span className="text-[#ff3366]">ОШИБКА: Правильный ответ — {currentCase.correctAnswer}</span>
              </>
            )}
          </div>
          <p className="font-sans text-xs">{currentCase.explanation}</p>
        </div>
      )}

      {/* Next Case Button */}
      {isAnswered && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleNextCase}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#00ff66] text-black font-bold px-4 py-2.5 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
          >
            {currentCaseIdx + 1 < interactive.cases.length ? 'СЛЕДУЮЩИЙ КЕЙС →' : 'ИТОГИ ТРЕНАЖЁРА →'}
          </button>
        </div>
      )}
    </div>
  );
};
