import React, { useState, useMemo } from 'react';
import type { CliBuilderInteractive } from '../../types';
import { useGame } from '../../context/useGame';
import { sound } from '../../utils/soundEffects';
import {
  Terminal,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Award,
  RotateCcw,
  AlertTriangle,
  Delete,
  Play
} from 'lucide-react';

interface CliBuilderLabProps {
  interactive: CliBuilderInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'angry' | 'talking', comment: string) => void;
}

export const CliBuilderLab: React.FC<CliBuilderLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const { recordAffinityAttempt } = useGame();
  const [currentRoundIdx, setCurrentRoundIdx] = useState(0);
  const [selectedTokenIndices, setSelectedTokenIndices] = useState<number[]>([]);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentRound = interactive.rounds[currentRoundIdx];
  const assembledCommand = selectedTokenIndices
    .map((idx) => currentRound?.tokensPool[idx])
    .filter(Boolean)
    .join(' ')
    .trim();

  const shuffledIndices = useMemo(() => {
    const pool = currentRound?.tokensPool || [];
    const indices = Array.from({ length: pool.length }, (_, i) => i);
    let s = 0;
    const seed = `${interactive.title}_${currentRoundIdx}_${currentRound?.targetCommand || ''}`;
    for (let i = 0; i < seed.length; i++) {
      s = ((s << 5) - s + seed.charCodeAt(i)) | 0;
    }
    for (let i = indices.length - 1; i > 0; i--) {
      s = (Math.imul(s ^ (s >>> 15), 0x6d2b79f5) + i) | 0;
      const rnd = Math.abs(s) % (i + 1);
      [indices[i], indices[rnd]] = [indices[rnd], indices[i]];
    }
    return indices;
  }, [interactive.title, currentRoundIdx, currentRound]);

  const handleAddToken = (tokenIdx: number) => {
    if (isAnswered) return;
    if (selectedTokenIndices.includes(tokenIdx)) return;
    sound.playBeep(950, 0.03);
    setSelectedTokenIndices((prev) => [...prev, tokenIdx]);
  };

  const handleRemoveToken = (tokenIdx: number) => {
    if (isAnswered) return;
    sound.playBeep(800, 0.03);
    setSelectedTokenIndices((prev) => prev.filter((i) => i !== tokenIdx));
  };

  const handlePopLastToken = () => {
    if (isAnswered || selectedTokenIndices.length === 0) return;
    sound.playBeep(750, 0.03);
    setSelectedTokenIndices((prev) => prev.slice(0, -1));
  };

  const handleResetTokens = () => {
    if (isAnswered) return;
    sound.playBeep(700, 0.04);
    setSelectedTokenIndices([]);
  };

  const handleExecuteCommand = () => {
    if (isAnswered || selectedTokenIndices.length === 0) return;

    const trimmedAssembled = assembledCommand;
    const isTarget = trimmedAssembled === currentRound.targetCommand;
    const isVariant = currentRound.acceptedVariants?.includes(trimmedAssembled) ?? false;
    const correct = isTarget || isVariant;

    setIsAnswered(true);
    setIsCurrentCorrect(correct);
    recordAffinityAttempt(currentRound.affinityTag, correct);

    if (correct) {
      sound.playSuccess();
      setScore((s) => s + 1);
      onZeroReact?.(
        'grinning',
        `Синтаксис верен. Команда «${currentRound.targetCommand}» выполнена штатно.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Ошибка синтаксиса или флагов. Требуемая команда: «${currentRound.targetCommand}».`
      );
    }
  };

  const handleNextRound = () => {
    sound.playBeep(1100, 0.04);
    if (currentRoundIdx + 1 < interactive.rounds.length) {
      setCurrentRoundIdx((i) => i + 1);
      setSelectedTokenIndices([]);
      setIsAnswered(false);
      setIsCurrentCorrect(false);
    } else {
      setIsFinished(true);
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playBeep(900, 0.04);
    setCurrentRoundIdx(0);
    setSelectedTokenIndices([]);
    setIsAnswered(false);
    setIsCurrentCorrect(false);
    setScore(0);
    setIsFinished(false);
  };

  if (isFinished) {
    const percentage = Math.round((score / interactive.rounds.length) * 100);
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
            Итоги конструктора CLI
          </span>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {passed ? 'Практикум завершён' : 'Аттестация не сдана (менее 50%)'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Собрано команд без ошибок:{' '}
            <span
              className={`font-mono tabular-nums font-medium ${
                passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
              }`}
            >
              {score}
            </span>{' '}
            из{' '}
            <span className="font-mono tabular-nums">
              {interactive.rounds.length} ({percentage}%)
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
                Все сетевые команды собраны верно с учётом флагов и ограничений контекста.
              </p>
            ) : (
              <p>
                Минимальный зачёт получен. Вы ориентируетесь в сетевом синтаксисе, но стоит повторить порядок флагов и параметры утилит.
              </p>
            )
          ) : (
            <p>
              Порог не пройден (требуется не менее 50%). Для перехода дальше повторите практикум и соберите команды без ошибок.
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
            Повторить практикум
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

  const isRed = currentRound.affinityTag === 'red';

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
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
            {isRed ? 'Red Ops · атака' : 'Blue Team · защита'}
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-terminal)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
            Раунд {currentRoundIdx + 1} / {interactive.rounds.length}
          </span>
        </div>
      </div>

      {/* Round Briefing & Scenario */}
      <div className="space-y-2">
        <h4 className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
          {currentRound.title}
        </h4>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {currentRound.scenario}
        </p>
      </div>

      {/* Terminal Context Box */}
      {currentRound.terminalContext && (
        <div className="rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)]">
            <span className="text-[var(--text-secondary)]">bash · 80x24</span>
            <span>Вывод хоста</span>
          </div>
          <pre className="p-4 text-xs font-mono text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap leading-relaxed select-all">
            {currentRound.terminalContext}
          </pre>
        </div>
      )}

      {/* Interactive Command Assembly Line */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Собираемая строка команды
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isAnswered || selectedTokenIndices.length === 0}
              onClick={handlePopLastToken}
              className="min-h-[44px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-subtle)] transition-colors active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Delete className="w-4 h-4" strokeWidth={1.5} />
              <span>Удалить последний</span>
            </button>
            <button
              type="button"
              disabled={isAnswered || selectedTokenIndices.length === 0}
              onClick={handleResetTokens}
              className="min-h-[44px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-subtle)] transition-colors active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
              <span>Сброс</span>
            </button>
          </div>
        </div>

        <div className="min-h-[52px] p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-strong)] border-l-2 border-l-[var(--accent)] flex flex-wrap items-center gap-2 font-mono">
          <span className="text-[var(--accent)] font-medium text-xs select-none">
            root@cyberzero:~#
          </span>
          {selectedTokenIndices.length === 0 ? (
            <span className="text-[var(--text-muted)] text-xs font-sans select-none">
              Выберите токены из списка ниже
            </span>
          ) : (
            selectedTokenIndices.map((idx, pos) => {
              const token = currentRound.tokensPool[idx];
              return (
                <button
                  key={`${idx}-${pos}`}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleRemoveToken(idx)}
                  className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-mono font-medium border transition-colors active:scale-[0.98] cursor-pointer ${
                    isAnswered
                      ? isCurrentCorrect
                        ? 'bg-[var(--bg-elevated)] border-[var(--status-success)] text-[var(--status-success)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--status-danger)] text-[var(--status-danger)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  }`}
                  title="Нажмите, чтобы убрать токен"
                >
                  {token}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Available Tokens Bank */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-[var(--text-secondary)] block">
          Доступные токены и флаги
        </span>
        <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
          {shuffledIndices.map((origIdx) => {
            const token = currentRound.tokensPool[origIdx];
            const isUsed = selectedTokenIndices.includes(origIdx);
            return (
              <button
                key={origIdx}
                type="button"
                disabled={isAnswered || isUsed}
                onClick={() => handleAddToken(origIdx)}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-mono font-medium transition-colors active:scale-[0.98] border ${
                  isUsed
                    ? 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-40'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-surface)] cursor-pointer'
                }`}
              >
                {token}
              </button>
            );
          })}
        </div>
      </div>

      {/* Execution / Output Section */}
      {!isAnswered ? (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={selectedTokenIndices.length === 0}
            onClick={handleExecuteCommand}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Play className="w-4 h-4" strokeWidth={1.5} />
            Выполнить команду
          </button>
        </div>
      ) : (
        <div className="space-y-4 pt-2">
          {/* Terminal Result / Success Output */}
          <div
            className={`p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 space-y-3 ${
              isCurrentCorrect
                ? 'border-l-[var(--status-success)]'
                : 'border-l-[var(--status-danger)]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2
                    className="w-4 h-4 text-[var(--status-success)] shrink-0"
                    strokeWidth={1.5}
                  />
                  <span className="text-[var(--status-success)]">Команда выполнена успешно</span>
                </>
              ) : (
                <>
                  <XCircle
                    className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                    strokeWidth={1.5}
                  />
                  <span className="text-[var(--status-danger)]">
                    Ошибка выполнения: неверный синтаксис или флаги
                  </span>
                </>
              )}
            </div>

            {isCurrentCorrect ? (
              <pre className="text-xs font-mono text-[var(--status-success)] bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                {currentRound.successOutput}
              </pre>
            ) : (
              <div className="text-xs bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)] font-mono space-y-1">
                <span className="text-[var(--status-danger)] block">
                  bash: команда или флаги не соответствуют задаче
                </span>
                <span className="text-[var(--text-secondary)] block">
                  Ожидалось:{' '}
                  <code className="text-[var(--text-primary)] font-medium">
                    {currentRound.targetCommand}
                  </code>
                </span>
              </div>
            )}

            <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1">
              <span className="text-xs font-medium text-[var(--text-muted)] block">
                Разбор и методический анализ
              </span>
              <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                {currentRound.explanation}
              </p>
            </div>
          </div>

          {/* Next Button */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNextRound}
              className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
            >
              {currentRoundIdx + 1 < interactive.rounds.length ? (
                <>
                  Следующий раунд
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </>
              ) : (
                <>
                  Результаты лаборатории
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
