import React, { useState, useMemo } from 'react';
import type { RoleMatcherInteractive } from '../../types';
import { sound } from '../../utils/soundEffects';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Award,
  RotateCcw,
  AlertTriangle
} from 'lucide-react';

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
      onZeroReact?.('grinning', `Верно: категория ${option} классифицирована точно.`);
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Неточно: это не ${option}. Обратите внимание на мотивацию и метод в описании.`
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
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {passed ? 'Тренажёр завершён' : 'Тест не сдан (менее 50%)'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Правильно классифицировано:{' '}
            <span
              className={`font-mono tabular-nums font-medium ${
                passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
              }`}
            >
              {score}
            </span>{' '}
            из <span className="font-mono tabular-nums">{interactive.cases.length}</span> (
            <span className="font-mono tabular-nums">{percentage}%</span>)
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
                Точная работа: вы уверенно различаете намерения, область действия и квалификацию угроз.
              </p>
            ) : (
              <p>
                Зачёт получен. Большинство кейсов классифицировано верно, но стоит повторить ключевые различия между категориями.
              </p>
            )
          ) : (
            <p>
              Порог не пройден (требуется минимум 50%). Для перехода дальше необходимо повторить тренажёр и классифицировать кейсы более точно. Доступ заблокирован.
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
            Повторить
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

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Header with Case Counter and Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
            {interactive.title}
          </span>
        </div>
        <span className="text-xs font-mono tabular-nums bg-[var(--bg-terminal)] text-[var(--text-secondary)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
          Кейс {currentCaseIdx + 1} из {interactive.cases.length}
        </span>
      </div>

      {/* Case Scenario Box */}
      <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-4 rounded-xl space-y-2">
        <span className="text-xs font-medium text-[var(--text-muted)] block">
          Описание инцидента
        </span>
        <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
          {currentCase.scenario}
        </p>
      </div>

      {/* Target prompt */}
      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
        Выберите подходящую категорию для данного кейса
      </p>

      {/* Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {shuffledOptions.map((option) => {
          const isThisSelected = selectedAnswer === option;
          const isThisCorrect = option === currentCase.correctAnswer;

          let btnClass =
            'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] cursor-pointer';

          if (isAnswered) {
            if (isThisCorrect) {
              btnClass =
                'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] text-[var(--text-primary)]';
            } else if (isThisSelected) {
              btnClass =
                'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-danger)] text-[var(--text-primary)]';
            } else {
              btnClass =
                'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50 cursor-not-allowed';
            }
          }

          return (
            <button
              key={option}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectOption(option)}
              className={`p-3 rounded-lg border text-left text-xs sm:text-sm font-medium transition-colors active:scale-[0.98] flex items-center justify-between gap-2 min-h-[44px] ${btnClass}`}
            >
              <span>{option}</span>
              {isAnswered && isThisCorrect && (
                <CheckCircle2
                  className="w-4 h-4 text-[var(--status-success)] shrink-0"
                  strokeWidth={1.5}
                />
              )}
              {isAnswered && isThisSelected && !isThisCorrect && (
                <XCircle
                  className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                  strokeWidth={1.5}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Immediate Explanation Banner */}
      {isAnswered && (
        <div
          className={`p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 space-y-2 ${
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
                  Верно: {currentCase.correctAnswer}
                </span>
              </>
            ) : (
              <>
                <XCircle
                  className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                  strokeWidth={1.5}
                />
                <span className="text-[var(--status-danger)]">
                  Ошибка: правильный ответ — {currentCase.correctAnswer}
                </span>
              </>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            {currentCase.explanation}
          </p>
        </div>
      )}

      {/* Next Case Button */}
      {isAnswered && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleNextCase}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
          >
            <span>
              {currentCaseIdx + 1 < interactive.cases.length
                ? 'Следующий кейс'
                : 'Итоги тренажёра'}
            </span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
};
