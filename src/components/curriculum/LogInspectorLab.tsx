import React, { useState } from 'react';
import type { LogInspectorInteractive } from '../../types';
import { useGame } from '../../context/useGame';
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
            // LOG INSPECTOR LAB SUMMARY
          </span>
          <h3 className="text-base font-bold text-[var(--text-primary)] uppercase tracking-wider mt-1">
            {passed ? 'АНАЛИЗ ЛОГОВ УСПЕШНО ЗАВЕРШЕН' : 'АТТЕСТАЦИЯ НЕ СДАНА (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] font-sans mt-1">
            Точно локализовано аномалий:{' '}
            <span className={`font-mono font-bold ${passed ? 'text-[var(--accent)]' : 'text-[var(--status-danger)]'}`}>
              {score}
            </span>{' '}
            из <span className="font-mono">{interactive.cases.length} ({percentage}%)</span>
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-xs font-sans text-[var(--text-primary)] leading-relaxed">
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
            <p className="text-[var(--status-danger)]">
              Порог не пройден (требуется {'>='} 50%). Для перехода дальше повтори практикум и безошибочно выдели улики.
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
            ПОВТОРИТЬ АНАЛИЗ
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

  const isRed = currentCase.affinityTag === 'red';

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4 font-mono">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-[var(--accent)]" />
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
            {isRed ? 'RED RECON // LEAK' : 'BLUE FORENSICS // IOC'}
          </span>
          <span className="text-xs text-[var(--accent)] bg-[var(--bg-terminal)] px-2 py-0.5 rounded border border-[var(--border-subtle)] font-bold">
            КЕЙС {currentCaseIdx + 1} / {interactive.cases.length}
          </span>
        </div>
      </div>

      {/* Case Briefing */}
      <div className="space-y-1.5">
        <h4 className="text-sm font-bold text-[var(--text-primary)] font-sans">{currentCase.title}</h4>
        <p className="text-xs text-[var(--text-secondary)] font-sans leading-relaxed">
          {currentCase.briefing}
        </p>
      </div>

      {/* Pseudo-terminal / Log Viewer Window */}
      <div className="rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] overflow-hidden space-y-0">
        {/* Terminal Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-danger)] inline-block" />
              <span className="w-2 h-2 rounded-full bg-[var(--status-warn)] inline-block" />
              <span className="w-2 h-2 rounded-full bg-[var(--status-success)] inline-block" />
            </span>
            <span className="text-[var(--accent)] font-bold text-xs flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
              {currentCase.artifactName}
            </span>
          </div>
          <span className="text-[var(--text-muted)] text-xs uppercase tracking-wider">
            КЛИКНИ ПО СТРОКЕ С УЛИКОЙ / IOC
          </span>
        </div>

        {/* Lines Container */}
        <div className="divide-y divide-[var(--border-subtle)] overflow-x-auto text-xs select-none font-mono">
          {currentCase.lines.map((line, idx) => {
            const isSelected = selectedLineIdx === idx;
            const isTargetLine = idx === currentCase.targetLineIndex;

            let rowClass = 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer';

            if (isAnswered) {
              if (isTargetLine) {
                rowClass = 'bg-[var(--status-success)]/20 text-[var(--status-success)] font-bold border-l-4 border-l-[var(--status-success)]';
              } else if (isSelected && !isTargetLine) {
                rowClass = 'bg-[var(--status-danger)]/20 text-[var(--status-danger)] font-bold border-l-4 border-l-[var(--status-danger)]';
              } else {
                rowClass = 'text-[var(--text-muted)] opacity-60';
              }
            } else if (isSelected) {
              rowClass = 'bg-[var(--accent)]/20 text-[var(--text-primary)] font-bold border-l-4 border-l-[var(--accent)]';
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
                <span className="w-6 text-[var(--text-muted)] text-right select-none font-mono flex-shrink-0 text-xs pt-0.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <pre className="font-mono text-left whitespace-pre-wrap break-all flex-1 m-0">
                  {line}
                </pre>
                {isAnswered && isTargetLine && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)] flex-shrink-0 mt-0.5" />
                )}
                {isAnswered && isSelected && !isTargetLine && (
                  <XCircle className="w-3.5 h-3.5 text-[var(--status-danger)] flex-shrink-0 mt-0.5" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation & Explanation Box */}
      {!isAnswered ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <span className="text-xs font-sans text-[var(--text-secondary)]">
            {selectedLineIdx !== null
              ? `Выбрана строка ${selectedLineIdx + 1}. Готов зафиксировать улику?`
              : 'Выдели подозрительную строку в дампе выше'}
          </span>
          <button
            type="button"
            disabled={selectedLineIdx === null}
            onClick={handleConfirmClue}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-5 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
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
                ? 'bg-[var(--status-success)]/10 border-[var(--status-success)]/40 text-[var(--text-primary)]'
                : 'bg-[var(--status-danger)]/10 border-[var(--status-danger)]/40 text-[var(--text-primary)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-xs">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" />
                  <span>УЛИКА УСПЕШНО ИДЕНТИФИЦИРОВАНА</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-[var(--status-danger)]" />
                  <span>ОШИБКА АНАЛИЗА // ЛОЖНЫЙ ИНДИКАТОР</span>
                </>
              )}
            </div>

            <div className="text-xs font-sans text-[var(--text-primary)] border-t border-[var(--border-subtle)] pt-2">
              <span className="text-xs font-mono text-[var(--text-muted)] block uppercase mb-0.5">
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
              className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-5 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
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
