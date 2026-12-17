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
        `Улика локализована. Строка ${selectedLineIdx + 1} содержит критический индикатор или ошибку конфигурации.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Ложная зацепка. Строка ${selectedLineIdx + 1} не является критической уликой — проверьте строку ${currentCase.targetLineIndex + 1}.`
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
            Итоги инспекции логов
          </span>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {passed ? 'Анализ логов завершён' : 'Аттестация не сдана (менее 50%)'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Точно локализовано аномалий:{' '}
            <span
              className={`font-mono tabular-nums font-medium ${
                passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
              }`}
            >
              {score}
            </span>{' '}
            из{' '}
            <span className="font-mono tabular-nums">
              {interactive.cases.length} ({percentage}%)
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
                Точная работа форензик-аналитика: скрытые индикаторы компрометации, аномальные адреса и утечки выделены верно.
              </p>
            ) : (
              <p>
                Минимальный зачёт получен. Вы находите ключевые аномалии, но стоит закрепить чтение сырых дампов.
              </p>
            )
          ) : (
            <p>
              Порог не пройден (требуется не менее 50%). Для перехода дальше повторите практикум и точно выделите улики.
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
            Повторить анализ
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

  const isRed = currentCase.affinityTag === 'red';

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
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
            {isRed ? 'Red Recon · утечка' : 'Blue Forensics · IoC'}
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-terminal)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
            Кейс {currentCaseIdx + 1} / {interactive.cases.length}
          </span>
        </div>
      </div>

      {/* Case Briefing */}
      <div className="space-y-2">
        <h4 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
          {currentCase.title}
        </h4>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {currentCase.briefing}
        </p>
      </div>

      {/* Log Viewer Window */}
      <div className="rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
            <span className="font-mono font-medium text-[var(--text-primary)] truncate">
              {currentCase.artifactName}
            </span>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Выберите строку с уликой или IoC
          </span>
        </div>

        {/* Lines Container */}
        <div className="divide-y divide-[var(--border-subtle)] overflow-x-auto text-xs select-none font-mono">
          {currentCase.lines.map((line, idx) => {
            const isSelected = selectedLineIdx === idx;
            const isTargetLine = idx === currentCase.targetLineIndex;

            let rowClass =
              'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer';

            if (isAnswered) {
              if (isTargetLine) {
                rowClass =
                  'bg-[var(--bg-elevated)] text-[var(--status-success)] font-medium border-l-2 border-l-[var(--status-success)]';
              } else if (isSelected && !isTargetLine) {
                rowClass =
                  'bg-[var(--bg-elevated)] text-[var(--status-danger)] font-medium border-l-2 border-l-[var(--status-danger)]';
              } else {
                rowClass = 'text-[var(--text-muted)] opacity-50';
              }
            } else if (isSelected) {
              rowClass =
                'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium border-l-2 border-l-[var(--accent)] cursor-pointer';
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
                className={`min-h-[44px] flex items-start gap-3 py-3 px-4 transition-colors ${rowClass}`}
              >
                <span className="w-6 text-[var(--text-muted)] text-right select-none font-mono tabular-nums shrink-0 text-xs">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <pre className="font-mono text-left whitespace-pre-wrap break-all flex-1 m-0 leading-relaxed">
                  {line}
                </pre>
                {isAnswered && isTargetLine && (
                  <CheckCircle2
                    className="w-4 h-4 text-[var(--status-success)] shrink-0"
                    strokeWidth={1.5}
                  />
                )}
                {isAnswered && isSelected && !isTargetLine && (
                  <XCircle
                    className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                    strokeWidth={1.5}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation & Explanation Box */}
      {!isAnswered ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <span className="text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums">
            {selectedLineIdx !== null
              ? `Выбрана строка ${selectedLineIdx + 1}. Подтвердите выбор улики.`
              : 'Выделите подозрительную строку в дампе выше'}
          </span>
          <button
            type="button"
            disabled={selectedLineIdx === null}
            onClick={handleConfirmClue}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Search className="w-4 h-4" strokeWidth={1.5} />
            Подтвердить улику
          </button>
        </div>
      ) : (
        <div className="space-y-4 pt-2">
          {/* Result card */}
          <div
            className={`p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 space-y-3 ${
              isCorrect
                ? 'border-l-[var(--status-success)]'
                : 'border-l-[var(--status-danger)]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              {isCorrect ? (
                <>
                  <CheckCircle2
                    className="w-4 h-4 text-[var(--status-success)] shrink-0"
                    strokeWidth={1.5}
                  />
                  <span className="text-[var(--status-success)]">
                    Улика успешно идентифицирована
                  </span>
                </>
              ) : (
                <>
                  <XCircle
                    className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                    strokeWidth={1.5}
                  />
                  <span className="text-[var(--status-danger)]">
                    Ошибка анализа: ложный индикатор
                  </span>
                </>
              )}
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1">
              <span className="text-xs font-medium text-[var(--text-muted)] block tabular-nums">
                Разбор и методический анализ (строка {currentCase.targetLineIndex + 1})
              </span>
              <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                {currentCase.explanation}
              </p>
            </div>
          </div>

          {/* Next Button */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNextCase}
              className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
            >
              {currentCaseIdx + 1 < interactive.cases.length ? (
                <>
                  Следующий кейс
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </>
              ) : (
                <>
                  Результаты анализа
                  <Award className="w-4 h-4" strokeWidth={1.5} />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
