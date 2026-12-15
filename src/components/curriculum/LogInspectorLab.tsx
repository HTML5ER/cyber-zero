import React, { useState } from 'react';
import type { LogInspectorInteractive } from '../../types';
import { useGame } from '../../context/GameContext';
import { sound } from '../../utils/soundEffects';
import {
  FileText,
  Search,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Award,
  RotateCcw,
  AlertTriangle,
  FileCode
} from 'lucide-react';

interface LogInspectorLabProps {
  interactive: LogInspectorInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'angry' | 'talking', comment: string) => void;
}

export const LogInspectorLab: React.FC<LogInspectorLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const { recordAffinityAttempt } = useGame();
  const [currentCaseIdx, setCurrentCaseIdx] = useState(0);
  const [selectedLineIdx, setSelectedLineIdx] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentCase = interactive.cases[currentCaseIdx];
  const isCorrect = selectedLineIdx === currentCase?.targetLineIndex;

  const handleSelectLine = (lineIdx: number) => {
    if (isAnswered) return;
    sound.playBeep(980, 0.03);
    setSelectedLineIdx(lineIdx);
  };

  const handleConfirmClue = () => {
    if (isAnswered || selectedLineIdx === null) return;

    const correct = selectedLineIdx === currentCase.targetLineIndex;
    setIsAnswered(true);
    recordAffinityAttempt(currentCase.affinityTag, correct);

    if (correct) {
      sound.playSuccess();
      setScore((s) => s + 1);
      onZeroReact?.(
        'grinning',
        `Улика локализована! Строка ${selectedLineIdx + 1} содержит критический индикатор или мисконфигурацию.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Ложная зацепка! Строка ${selectedLineIdx + 1} не является критической уликой. Обрати внимание на строку ${currentCase.targetLineIndex + 1}.`
      );
    }
  };

  const handleNextCase = () => {
    sound.playBeep(1100, 0.04);
    if (currentCaseIdx + 1 < interactive.cases.length) {
      setCurrentCaseIdx((i) => i + 1);
      setSelectedLineIdx(null);
      setIsAnswered(false);
    } else {
      setIsFinished(true);
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playBeep(900, 0.04);
    setCurrentCaseIdx(0);
    setSelectedLineIdx(null);
    setIsAnswered(false);
    setScore(0);
    setIsFinished(false);
  };

  if (isFinished) {
    const percentage = Math.round((score / interactive.cases.length) * 100);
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
            // LOG INSPECTOR LAB SUMMARY
          </span>
          <h3 className="text-base font-bold text-[#caffd8] uppercase tracking-wider mt-1">
            {passed ? 'АНАЛИЗ ЛОГОВ УСПЕШНО ЗАВЕРШЕН' : 'АТТЕСТАЦИЯ НЕ СДАНА (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Точно локализовано аномалий:{' '}
            <span className={`font-bold ${passed ? 'text-[#00e5ff]' : 'text-red-400'}`}>
              {score}
            </span>{' '}
            из {interactive.cases.length} ({percentage}%)
          </p>
        </div>

        <div className="p-3 bg-black/60 border border-[#00e5ff]/20 rounded text-xs text-[#c2f7ff] leading-relaxed">
          {passed ? (
            percentage >= 80 ? (
              <p>
                Превосходная зоркость форензик-аналитика! Ты безошибочно вычленяешь скрытые IoC, поддельные MAC-адреса и захардкоженные токены в массивах дампов.
              </p>
            ) : (
              <p>
                Минимальный зачет получен! Ты находишь ключевые аномалии, но продолжай тренировать скорость анализа сырых дампов.
              </p>
            )
          ) : (
            <p className="text-red-300">
              Порог не пройден (требуется {'>='} 50%). Для перехода дальше повтори практикум и безошибочно выдели улики.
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
            ПОВТОРИТЬ АНАЛИЗ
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

  const isRed = currentCase.affinityTag === 'red';

  return (
    <div className="border border-[#00e5ff]/40 bg-[#020a0d] p-4 sm:p-5 rounded-lg space-y-4 font-mono">
      {/* Top Status Bar */}
      <div className="flex items-center justify-between border-b border-[#00e5ff]/20 pb-2.5">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-[#00e5ff]" />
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
            {isRed ? 'RED RECON // LEAK' : 'BLUE FORENSICS // IOC'}
          </span>
          <span className="text-[11px] text-[#00e5ff] bg-black/60 px-2 py-0.5 rounded border border-[#00e5ff]/30 font-bold">
            КЕЙС {currentCaseIdx + 1} / {interactive.cases.length}
          </span>
        </div>
      </div>

      {/* Case Briefing */}
      <div className="space-y-1.5">
        <h4 className="text-sm font-bold text-white font-sans">{currentCase.title}</h4>
        <p className="text-xs text-gray-300 font-sans leading-relaxed">
          {currentCase.briefing}
        </p>
      </div>

      {/* Pseudo-terminal / Log Viewer Window */}
      <div className="rounded bg-black/95 border border-white/10 overflow-hidden space-y-0">
        {/* Terminal Header Bar */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#011017] border-b border-white/10 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
              <span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" />
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
            </span>
            <span className="text-[#00e5ff] font-bold text-[10px] flex items-center gap-1">
              <FileText className="w-3 h-3 text-[#00e5ff]" />
              {currentCase.artifactName}
            </span>
          </div>
          <span className="text-gray-500 text-[10px] uppercase tracking-wider">
            КЛИКНИ ПО СТРОКЕ С УЛИКОЙ / IOC
          </span>
        </div>

        {/* Lines Container */}
        <div className="divide-y divide-white/[0.05] overflow-x-auto text-[11px] select-none font-mono">
          {currentCase.lines.map((line, idx) => {
            const isSelected = selectedLineIdx === idx;
            const isTargetLine = idx === currentCase.targetLineIndex;

            let rowClass = 'hover:bg-white/[0.04] text-gray-300 cursor-pointer';

            if (isAnswered) {
              if (isTargetLine) {
                rowClass = 'bg-[#00ff66]/20 text-[#00ff66] font-bold border-l-4 border-l-[#00ff66]';
              } else if (isSelected && !isTargetLine) {
                rowClass = 'bg-[#ff3366]/20 text-[#ff3366] font-bold border-l-4 border-l-[#ff3366]';
              } else {
                rowClass = 'text-gray-600 opacity-60';
              }
            } else if (isSelected) {
              rowClass = 'bg-[#00e5ff]/20 text-[#c2f7ff] font-bold border-l-4 border-l-[#00e5ff]';
            }

            return (
              <div
                key={idx}
                role="button"
                tabIndex={isAnswered ? -1 : 0}
                onClick={() => handleSelectLine(idx)}
                onKeyDown={(e) => {
                  if (!isAnswered && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleSelectLine(idx);
                  }
                }}
                className={`flex items-start gap-3 py-1.5 px-3 transition-colors ${rowClass}`}
              >
                <span className="w-6 text-gray-500 text-right select-none font-mono flex-shrink-0 text-[10px] pt-0.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <pre className="font-mono text-left whitespace-pre-wrap break-all flex-1 m-0">
                  {line}
                </pre>
                {isAnswered && isTargetLine && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00ff66] flex-shrink-0 mt-0.5" />
                )}
                {isAnswered && isSelected && !isTargetLine && (
                  <XCircle className="w-3.5 h-3.5 text-[#ff3366] flex-shrink-0 mt-0.5" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation & Explanation Box */}
      {!isAnswered ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <span className="text-[10px] text-gray-400">
            {selectedLineIdx !== null
              ? `Выбрана строка ${selectedLineIdx + 1}. Готов зафиксировать улику?`
              : 'Выдели подозрительную строку в дампе выше'}
          </span>
          <button
            type="button"
            disabled={selectedLineIdx === null}
            onClick={handleConfirmClue}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#00e5ff] text-black font-bold px-5 py-2.5 rounded text-xs hover:bg-[#85f3ff] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
          >
            <Search className="w-3.5 h-3.5" />
            ПОДТВЕРДИТЬ УЛИКУ
          </button>
        </div>
      ) : (
        <div className="space-y-3 pt-2">
          {/* Result card */}
          <div
            className={`p-3.5 rounded border text-xs leading-relaxed space-y-2 transition-all ${
              isCorrect
                ? 'bg-[#00ff66]/10 border-[#00ff66]/40 text-[#caffd8]'
                : 'bg-[#ff3366]/10 border-[#ff3366]/40 text-[#ffd0d8]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#00ff66]" />
                  <span>УЛИКА УСПЕШНО ИДЕНТИФИЦИРОВАНА</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-[#ff3366]" />
                  <span>ОШИБКА АНАЛИЗА // ЛОЖНЫЙ ИНДИКАТОР</span>
                </>
              )}
            </div>

            <div className="text-xs font-sans text-gray-200 border-t border-white/10 pt-2">
              <span className="text-[10px] font-mono text-gray-400 block uppercase mb-0.5">
                РАЗБОР И МЕТОДИЧЕСКИЙ АНАЛИЗ (СТРОКА {currentCase.targetLineIndex + 1}):
              </span>
              <p>{currentCase.explanation}</p>
            </div>
          </div>

          {/* Next Button */}
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleNextCase}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#00e5ff] text-black font-bold px-5 py-2.5 rounded text-xs hover:bg-[#85f3ff] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,229,255,0.3)]"
            >
              {currentCaseIdx + 1 < interactive.cases.length ? (
                <>
                  СЛЕДУЮЩИЙ КЕЙС
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  РЕЗУЛЬТАТЫ АНАЛИЗА
                  <Award className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
