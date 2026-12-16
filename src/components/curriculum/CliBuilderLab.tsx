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
        `Синтаксис безупречен! Команда "${currentRound.targetCommand}" сработала штатно.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Синтаксическая ошибка или неверный вектор! Требовалась: "${currentRound.targetCommand}".`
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
            // CLI BUILDER LAB SUMMARY
          </span>
          <h3 className="text-base font-bold text-[var(--text-primary)] uppercase tracking-wider mt-1">
            {passed ? 'ПРАКТИКУМ УСПЕШНО ЗАВЕРШЕН' : 'АТТЕСТАЦИЯ НЕ СДАНА (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] font-sans mt-1">
            Собрано команд без ошибок:{' '}
            <span className={`font-mono font-bold ${passed ? 'text-[var(--accent)]' : 'text-[var(--status-danger)]'}`}>
              {score}
            </span>{' '}
            из <span className="font-mono">{interactive.rounds.length} ({percentage}%)</span>
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-xs font-sans text-[var(--text-primary)] leading-relaxed">
          {passed ? (
            percentage >= 80 ? (
              <p>
                Превосходный результат! Все боевые сетевые команды сконструированы верно с учетом флагов и ограничений контекста.
              </p>
            ) : (
              <p>
                Минимальный зачет получен! Ты ориентируешься в сетевом синтаксисе, но повтори порядок флагов и тонкости утилит.
              </p>
            )
          ) : (
            <p className="text-[var(--status-danger)]">
              Порог не пройден (требуется {'>='} 50%). Для перехода дальше повтори практикум и безошибочно собери команды.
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
            ПОВТОРИТЬ ЛАБУ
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

  const isRed = currentRound.affinityTag === 'red';

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4 font-mono">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[var(--accent)]" />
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
            {isRed ? 'RED OPS // ATTACK' : 'BLUE DEFENSE // SEC'}
          </span>
          <span className="text-xs text-[var(--accent)] bg-[var(--bg-terminal)] px-2 py-0.5 rounded border border-[var(--border-subtle)] font-bold">
            РАУНД {currentRoundIdx + 1} / {interactive.rounds.length}
          </span>
        </div>
      </div>

      {/* Round Briefing & Scenario */}
      <div className="space-y-1.5">
        <h4 className="text-sm font-bold text-[var(--text-primary)] font-sans">{currentRound.title}</h4>
        <p className="text-xs text-[var(--text-secondary)] font-sans leading-relaxed">
          {currentRound.scenario}
        </p>
      </div>

      {/* Terminal Context Box */}
      {currentRound.terminalContext && (
        <div className="rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-danger)] inline-block" />
              <span className="w-2 h-2 rounded-full bg-[var(--status-warn)] inline-block" />
              <span className="w-2 h-2 rounded-full bg-[var(--status-success)] inline-block" />
              <span className="ml-1 text-[var(--text-secondary)]">bash — 80x24</span>
            </span>
            <span className="text-[var(--text-muted)]">// ТАКТИЧЕСКИЙ ВЫВОД ХОСТА</span>
          </div>
          <pre className="text-xs text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap leading-relaxed pt-1 select-all">
            {currentRound.terminalContext}
          </pre>
        </div>
      )}

      {/* Interactive Command Assembly Line */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-secondary)] font-bold uppercase tracking-wider">
            СОБИРАЕМАЯ СТРОКА КОМАНДЫ:
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isAnswered || selectedTokenIndices.length === 0}
              onClick={handlePopLastToken}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 px-2 py-1 rounded border border-[var(--border-subtle)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <Delete className="w-3.5 h-3.5" />
              <span>УДАЛИТЬ ПОСЛЕДНИЙ</span>
            </button>
            <button
              type="button"
              disabled={isAnswered || selectedTokenIndices.length === 0}
              onClick={handleResetTokens}
              className="text-xs text-[var(--status-danger)] hover:opacity-80 flex items-center gap-1 px-2 py-1 rounded border border-[var(--status-danger)]/30 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>СБРОС</span>
            </button>
          </div>
        </div>

        <div className="min-h-[46px] p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-strong)] flex flex-wrap items-center gap-1.5">
          <span className="text-[var(--accent)] font-bold text-xs select-none">root@cyberzero:~#</span>
          {selectedTokenIndices.length === 0 ? (
            <span className="text-[var(--text-muted)] text-xs font-sans italic select-none">
              [Кликай по плашкам токенов в банке ниже для сборки команды...]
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
                  className={`px-2 py-1 rounded text-xs font-bold border transition-all cursor-pointer ${
                    isAnswered
                      ? isCurrentCorrect
                        ? 'bg-[var(--status-success)]/15 border-[var(--status-success)] text-[var(--status-success)]'
                        : 'bg-[var(--status-danger)]/15 border-[var(--status-danger)] text-[var(--status-danger)]'
                      : 'bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)]/30'
                  }`}
                  title="Кликните, чтобы удалить токен"
                >
                  {token}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Available Tokens Bank */}
      <div className="space-y-1.5">
        <span className="text-xs text-[var(--text-secondary)] font-bold uppercase tracking-wider block">
          БАНК ДОСТУПНЫХ ТОКЕНОВ И ФЛАГОВ:
        </span>
        <div className="flex flex-wrap gap-1.5 p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
          {shuffledIndices.map((origIdx) => {
            const token = currentRound.tokensPool[origIdx];
            const isUsed = selectedTokenIndices.includes(origIdx);
            return (
              <button
                key={origIdx}
                type="button"
                disabled={isAnswered || isUsed}
                onClick={() => handleAddToken(origIdx)}
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-all border cursor-pointer ${
                  isUsed
                    ? 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-40'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--accent)]/20 hover:border-[var(--accent)]'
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
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-5 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            ВЫПОЛНИТЬ КОМАНДУ
          </button>
        </div>
      ) : (
        <div className="space-y-3 pt-2">
          {/* Terminal Result / Success Output */}
          <div
            className={`p-3.5 rounded border text-xs leading-relaxed space-y-2 transition-all ${
              isCurrentCorrect
                ? 'bg-[var(--status-success)]/10 border-[var(--status-success)]/40 text-[var(--text-primary)]'
                : 'bg-[var(--status-danger)]/10 border-[var(--status-danger)]/40 text-[var(--text-primary)]'
            }`}
          >
            <div className="flex items-center justify-between font-bold uppercase tracking-wider text-xs">
              <div className="flex items-center gap-1.5">
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" />
                    <span>КОМАНДА ВЫПОЛНЕНА УСПЕШНО // 200 OK</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-[var(--status-danger)]" />
                    <span>ОШИБКА ВЫПОЛНЕНИЯ // INVALID SYNTAX OR FLAGS</span>
                  </>
                )}
              </div>
            </div>

            {isCurrentCorrect ? (
              <pre className="text-xs text-[var(--status-success)] bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--status-success)]/20 overflow-x-auto whitespace-pre-wrap">
                {currentRound.successOutput}
              </pre>
            ) : (
              <div className="text-xs bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--status-danger)]/20 font-mono">
                <span className="text-[var(--status-danger)] block">
                  bash: command not recognized or flags mismatch.
                </span>
                <span className="text-[var(--text-secondary)] block mt-1">
                  Ожидалось: <strong className="text-[var(--text-primary)]">{currentRound.targetCommand}</strong>
                </span>
              </div>
            )}

            <div className="text-xs font-sans text-[var(--text-primary)] border-t border-[var(--border-subtle)] pt-2">
              <span className="text-xs font-mono text-[var(--text-muted)] block uppercase mb-0.5">
                РАЗБОР И МЕТОДИЧЕСКИЙ АНАЛИЗ:
              </span>
              <p>{currentRound.explanation}</p>
            </div>
          </div>

          {/* Next Button */}
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleNextRound}
              className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-5 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
            >
              {currentRoundIdx + 1 < interactive.rounds.length ? (
                <>
                  СЛЕДУЮЩИЙ РАУНД
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  РЕЗУЛЬТАТЫ ЛАБОРАТОРИИ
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
