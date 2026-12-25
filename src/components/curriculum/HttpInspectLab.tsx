import React, { useMemo, useState } from 'react';
import type { HttpInspectInteractive } from '../../types';
import { useGame } from '../../context/useGame';
import { sound } from '../../utils/soundEffects';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Globe,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle
} from 'lucide-react';

interface HttpInspectLabProps {
  interactive: HttpInspectInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'angry' | 'talking', comment: string) => void;
}

const MODE_META: Record<
  HttpInspectInteractive['cases'][number]['mode'],
  { label: string; prompt: string }
> = {
  http_request: {
    label: 'HTTP Request',
    prompt: 'Выберите строку запроса с уязвимым параметром или заголовком'
  },
  http_response: {
    label: 'HTTP Response',
    prompt: 'Выберите строку ответа с опасным заголовком или утечкой'
  },
  code_snippet: {
    label: 'Code Review',
    prompt: 'Выберите строку кода или конфигурации с уязвимостью'
  }
};

export const HttpInspectLab: React.FC<HttpInspectLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const { recordAffinityAttempt } = useGame();
  const [currentCaseIdx, setCurrentCaseIdx] = useState(0);
  const [phase, setPhase] = useState<'inspect' | 'patch'>('inspect');
  const [selectedLineIdx, setSelectedLineIdx] = useState<number | null>(null);
  const [lineConfirmed, setLineConfirmed] = useState(false);
  const [lineCorrect, setLineCorrect] = useState(false);
  const [selectedPatchId, setSelectedPatchId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentCase = interactive.cases[currentCaseIdx];

  const shuffledPatches = useMemo(() => {
    if (!currentCase) return [];
    const opts = [...currentCase.patches];
    let s = 0;
    const seed = currentCase.caseId;
    for (let i = 0; i < seed.length; i++) {
      s = ((s << 5) - s + seed.charCodeAt(i)) | 0;
    }
    for (let i = opts.length - 1; i > 0; i--) {
      s = (Math.imul(s ^ (s >>> 15), 0x6d2b79f5) + i) | 0;
      const rnd = Math.abs(s) % (i + 1);
      [opts[i], opts[rnd]] = [opts[rnd], opts[i]];
    }
    return opts;
  }, [currentCase]);

  const handleSelectLine = (lineIdx: number) => {
    if (lineConfirmed) return;
    sound.playBeep(980, 0.03);
    setSelectedLineIdx(lineIdx);
  };

  const handleConfirmLine = () => {
    if (lineConfirmed || selectedLineIdx === null || !currentCase) return;
    const correct = selectedLineIdx === currentCase.vulnerableLineIndex;
    setLineConfirmed(true);
    setLineCorrect(correct);

    if (correct) {
      sound.playSuccess();
      onZeroReact?.(
        'talking',
        `Уязвимость локализована в строке ${selectedLineIdx + 1}. Теперь выберите корректный патч.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Мимо: строка ${selectedLineIdx + 1} не является корневой уязвимостью. Обратите внимание на строку ${currentCase.vulnerableLineIndex + 1} и подберите исправление.`
      );
    }
  };

  const handleProceedToPatch = () => {
    sound.playBeep(1060, 0.04);
    setPhase('patch');
  };

  const handleSelectPatch = (patchId: string) => {
    if (selectedPatchId !== null || !currentCase) return;
    setSelectedPatchId(patchId);

    const chosen = currentCase.patches.find((p) => p.patchId === patchId);
    const patchSecure = Boolean(chosen?.isSecure);
    const casePassed = lineCorrect && patchSecure;
    recordAffinityAttempt(currentCase.affinityTag, patchSecure);

    if (casePassed) {
      sound.playSuccess();
      setScore((s) => s + 1);
      onZeroReact?.(
        'grinning',
        'Точная диагностика и безопасный патч: вектор атаки полностью закрыт.'
      );
    } else if (patchSecure) {
      sound.playSuccess();
      setScore((s) => s + 0.5);
      onZeroReact?.(
        'talking',
        'Патч выбран верно, но на шаге инспекции была ошибка. Засчитана половина балла.'
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        'Выбранный патч оставляет уязвимость открытой или ломает защитный механизм.'
      );
    }
  };

  const handleNextCase = () => {
    sound.playBeep(1100, 0.04);
    if (currentCaseIdx + 1 < interactive.cases.length) {
      setCurrentCaseIdx((i) => i + 1);
      setPhase('inspect');
      setSelectedLineIdx(null);
      setLineConfirmed(false);
      setLineCorrect(false);
      setSelectedPatchId(null);
    } else {
      setIsFinished(true);
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playBeep(900, 0.04);
    setCurrentCaseIdx(0);
    setPhase('inspect');
    setSelectedLineIdx(null);
    setLineConfirmed(false);
    setLineCorrect(false);
    setSelectedPatchId(null);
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
            Итоги HTTP и код-инспекции
          </span>
          <h3 className="text-base font-medium text-[var(--text-primary)]">
            {passed ? 'Практикум инспекции и патчинга завершён' : 'Аттестация не сдана (менее 50%)'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Набрано баллов:{' '}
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
                Высокая точность: уязвимые строки в сырых пакетах и коде локализованы верно, патчи закрывают корневую причину.
              </p>
            ) : (
              <p>
                Минимальный зачёт получен. Закрепите сопоставление конкретной строки уязвимости и корректного системного исправления.
              </p>
            )
          ) : (
            <p>
              Порог не пройден (требуется не менее 50%). Повторите разбор пакетов и подберите безопасные патчи.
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

  if (!currentCase) return null;

  const isRed = currentCase.affinityTag === 'red';
  const modeInfo = MODE_META[currentCase.mode];
  const isPatchAnswered = selectedPatchId !== null;

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          {currentCase.mode === 'code_snippet' ? (
            <Code2 className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          ) : (
            <Globe className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          )}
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
            {modeInfo.label}
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-terminal)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
            Кейс {currentCaseIdx + 1} / {interactive.cases.length}
          </span>
        </div>
      </div>

      {/* Phase Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 rounded-md border ${
              phase === 'inspect'
                ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--status-success)]'
            }`}
          >
            01 · Инспекция
          </span>
          <span className="text-[var(--text-muted)]" aria-hidden="true">→</span>
          <span
            className={`px-2 py-1 rounded-md border ${
              phase === 'patch'
                ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-muted)]'
            }`}
          >
            02 · Выбор патча
          </span>
        </div>
        {currentCase.standardRef && (
          <span className="text-xs font-mono text-[var(--text-muted)]">
            {currentCase.standardRef}
          </span>
        )}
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

      {/* Artifact Viewer Window (HTTP / Code) */}
      <div className="rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs">
          <span className="font-mono font-medium text-[var(--text-primary)] truncate">
            {currentCase.artifactName}
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            {phase === 'inspect' ? modeInfo.prompt : `Уязвимая строка: ${currentCase.vulnerableLineIndex + 1}`}
          </span>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] overflow-x-auto text-xs font-mono">
          {currentCase.lines.map((line, idx) => {
            const isSelected = selectedLineIdx === idx;
            const isTarget = idx === currentCase.vulnerableLineIndex;

            let rowClass =
              phase === 'inspect' && !lineConfirmed
                ? 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer'
                : 'text-[var(--text-muted)] opacity-60';

            if (lineConfirmed || phase === 'patch') {
              if (isTarget) {
                rowClass =
                  'bg-[var(--bg-elevated)] text-[var(--status-success)] font-medium border-l-2 border-l-[var(--status-success)]';
              } else if (isSelected && !isTarget) {
                rowClass =
                  'bg-[var(--bg-elevated)] text-[var(--status-danger)] font-medium border-l-2 border-l-[var(--status-danger)]';
              }
            } else if (isSelected) {
              rowClass =
                'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium border-l-2 border-l-[var(--accent)] cursor-pointer';
            }

            return (
              <div
                key={idx}
                role={phase === 'inspect' ? 'button' : undefined}
                tabIndex={phase === 'inspect' && !lineConfirmed ? 0 : -1}
                onClick={() => phase === 'inspect' && handleSelectLine(idx)}
                onKeyDown={(e) => {
                  if (phase === 'inspect' && !lineConfirmed && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleSelectLine(idx);
                  }
                }}
                className={`min-h-[44px] flex items-start gap-3 py-3 px-4 transition-colors ${rowClass}`}
              >
                <span className="w-6 text-[var(--text-muted)] text-right select-none font-mono tabular-nums shrink-0 text-xs">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <pre className="font-mono text-left whitespace-pre-wrap break-words select-text flex-1 m-0 leading-relaxed">
                  {line}
                </pre>
                {(lineConfirmed || phase === 'patch') && isTarget && (
                  <CheckCircle2
                    className="w-4 h-4 text-[var(--status-success)] shrink-0"
                    strokeWidth={1.5}
                  />
                )}
                {(lineConfirmed || phase === 'patch') && isSelected && !isTarget && (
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

      {/* PHASE 1 CONTROLS */}
      {phase === 'inspect' && !lineConfirmed && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <span className="text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums">
            {selectedLineIdx !== null
              ? `Выбрана строка ${selectedLineIdx + 1}. Подтвердите локализацию уязвимости.`
              : 'Нажмите на строку с уязвимостью выше'}
          </span>
          <button
            type="button"
            disabled={selectedLineIdx === null}
            onClick={handleConfirmLine}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Search className="w-4 h-4" strokeWidth={1.5} />
            Подтвердить строку
          </button>
        </div>
      )}

      {phase === 'inspect' && lineConfirmed && (
        <div className="space-y-4 pt-1">
          <div
            className={`p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 space-y-2 ${
              lineCorrect
                ? 'border-l-[var(--status-success)]'
                : 'border-l-[var(--status-danger)]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              {lineCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
                  <span className="text-[var(--status-success)]">
                    Уязвимая строка определена верно (строка {currentCase.vulnerableLineIndex + 1})
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-[var(--status-danger)] shrink-0" strokeWidth={1.5} />
                  <span className="text-[var(--status-danger)]">
                    Корневая уязвимость находится в строке {currentCase.vulnerableLineIndex + 1}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              {currentCase.vulnerabilityHint}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleProceedToPatch}
              className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
              Перейти к выбору патча
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: PATCH SELECTION */}
      {phase === 'patch' && (
        <div className="space-y-3 pt-1">
          <span className="text-xs font-medium text-[var(--text-secondary)] block">
            Выберите безопасный патч для устранения уязвимости
          </span>

          {shuffledPatches.map((patch, idx) => {
            const isSelected = selectedPatchId === patch.patchId;

            let cardClass =
              'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] cursor-pointer active:scale-[0.98]';
            if (isPatchAnswered) {
              if (patch.isSecure) {
                cardClass =
                  'border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] bg-[var(--bg-elevated)]';
              } else if (isSelected && !patch.isSecure) {
                cardClass =
                  'border-[var(--border-strong)] border-l-2 border-l-[var(--status-danger)] bg-[var(--bg-elevated)]';
              } else {
                cardClass = 'border-[var(--border-subtle)] bg-[var(--bg-base)] opacity-50';
              }
            }

            return (
              <div
                key={patch.patchId}
                role="button"
                tabIndex={isPatchAnswered ? -1 : 0}
                onClick={() => handleSelectPatch(patch.patchId)}
                onKeyDown={(e) => {
                  if (!isPatchAnswered && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleSelectPatch(patch.patchId);
                  }
                }}
                className={`min-h-[44px] p-4 rounded-xl border transition-colors text-left space-y-3 ${cardClass}`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-xs font-mono tabular-nums px-2 py-1 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)] leading-relaxed block">
                      {patch.label}
                    </span>
                    <pre className="p-3 rounded-lg bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] whitespace-pre-wrap break-words select-text m-0 leading-relaxed">
                      {patch.codeDiff}
                    </pre>
                  </div>
                </div>

                {isPatchAnswered && (isSelected || patch.isSecure) && (
                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                    <div className="bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                        <Activity className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>Результат проверки после патча</span>
                      </div>
                      <pre
                        className={`text-xs font-mono whitespace-pre-wrap break-words select-text leading-relaxed m-0 ${
                          patch.isSecure
                            ? 'text-[var(--status-success)]'
                            : 'text-[var(--status-danger)]'
                        }`}
                      >
                        {patch.responsePreview}
                      </pre>
                    </div>

                    <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                      <span className="text-xs font-medium text-[var(--text-muted)] block">
                        Методический разбор
                      </span>
                      <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                        {patch.explanation}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {isPatchAnswered && (
            <div className="flex justify-end pt-2">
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
                    Результаты практикума
                    <Award className="w-4 h-4" strokeWidth={1.5} />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
