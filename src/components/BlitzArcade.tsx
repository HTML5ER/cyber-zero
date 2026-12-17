import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../context/useGame';
import {
  BLITZ_COMMANDS,
  BLITZ_TRIVIA,
  SECTOR_01_BLITZ_COMMANDS,
  SECTOR_01_BLITZ_TRIVIA,
  SECTOR_02_BLITZ_COMMANDS,
  SECTOR_02_BLITZ_TRIVIA
} from '../data/blitzData';
import { sound } from '../utils/soundEffects';
import { trackEvent } from '../utils/telemetry';
import { HuginnAvatar } from './HuginnAvatar';
import { resolveHuginnContext } from '../data/huginnDialogues';
import confetti from 'canvas-confetti';
import {
  Zap,
  Timer,
  Lock,
  RotateCcw,
  Trophy,
  Play,
  Flame,
  CheckCircle2,
  XCircle,
  Hourglass,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';

// Weight calculation for spaced repetition
function getItemWeight(tags: string[] | undefined, telemetry: Record<string, { weight: number }> | undefined): number {
  if (!tags || tags.length === 0 || !telemetry) return 1.0;
  let maxWeight = 1.0;
  for (const tag of tags) {
    if (telemetry[tag] && telemetry[tag].weight > maxWeight) {
      maxWeight = telemetry[tag].weight;
    }
  }
  return maxWeight;
}

function weightedRandomSelect<T extends { topicTags?: string[] }>(
  items: T[],
  telemetry: Record<string, { weight: number }> | undefined,
  excludeIndex: number = -1
): { index: number; targetedTag: string | null } {
  if (items.length === 0) return { index: 0, targetedTag: null };
  if (items.length === 1) {
    const item = items[0];
    const topTag = item.topicTags?.find((t) => telemetry?.[t]?.weight && telemetry[t].weight > 1.0) || null;
    return { index: 0, targetedTag: topTag };
  }

  const weights = items.map((item, idx) => {
    if (idx === excludeIndex) return 0;
    return getItemWeight(item.topicTags, telemetry);
  });

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let threshold = Math.random() * (totalWeight || 1);

  for (let i = 0; i < items.length; i++) {
    threshold -= weights[i];
    if (threshold <= 0 || i === items.length - 1) {
      const selected = items[i];
      const targetedTag = selected.topicTags?.find((t) => telemetry?.[t]?.weight && telemetry[t].weight > 1.0) || null;
      return { index: i, targetedTag };
    }
  }

  return { index: 0, targetedTag: null };
}

function shuffleWithSeed<T>(items: T[], seedStr: string): T[] {
  const result = [...items];
  let s = 0;
  for (let i = 0; i < seedStr.length; i++) {
    s = ((s << 5) - s + seedStr.charCodeAt(i)) | 0;
  }
  for (let i = result.length - 1; i > 0; i--) {
    s = (Math.imul(s ^ (s >>> 15), 0x6d2b79f5) + i) | 0;
    const rnd = Math.abs(s) % (i + 1);
    [result[i], result[rnd]] = [result[rnd], result[i]];
  }
  return result;
}

export const BlitzArcade: React.FC = () => {
  const { user, addXp, restoreLives, recordQuizAttempt, checkAndUpdateStreak, incrementSolvedBlitz } = useGame();

  const [activeGame, setActiveGame] = useState<'menu' | 'assembly' | 'sprint'>('menu');
  const hasRecordedSprintRef = useRef(false);
  const hasRecordedAssemblyRef = useRef(false);
  const selectedTrackRef = useRef(user.selectedTrack ?? 'core');

  useEffect(() => {
    selectedTrackRef.current = user.selectedTrack ?? 'core';
  }, [user.selectedTrack]);

  // Filter pools dynamically by unlocked curriculum modules
  const hasSector1Unlocked =
    user.completedNodes.includes('mod_05_legal_ethics_and_career') ||
    user.completedNodes.includes('module_05_quiz') ||
    user.completedNodes.includes('module_quiz_05') ||
    user.completedNodes.includes('module_5_quiz') ||
    user.completedNodes.includes('module_quiz_5') ||
    user.completedNodes.some((id) => /^(?:les|mod|module)_(?:0*[6-9]|[1-9]\d+)/.test(id));

  const hasSector2Unlocked =
    user.completedNodes.includes('mod_10_traffic_analysis_pivoting_and_purple_ops') ||
    user.completedNodes.includes('module_10_quiz') ||
    user.completedNodes.includes('module_quiz_10') ||
    user.completedNodes.some((id) => /^(?:les|mod|module)_(?:1[1-9]|[2-9]\d+)/.test(id));

  // Gating check: user must have completed at least 2 curriculum lessons (or unlocked Sector 1/2)
  const completedCurriculumLessons = user.completedNodes.filter(
    (id) => id.startsWith('les_') || id.startsWith('node_0_')
  ).length;
  const isGated = !hasSector1Unlocked && !hasSector2Unlocked && completedCurriculumLessons < 2;

  const hasModule2 =
    user.completedNodes.includes('mod_01_need_for_cybersecurity') ||
    user.completedNodes.includes('module_01_quiz') ||
    user.completedNodes.includes('module_quiz_01') ||
    user.completedNodes.includes('module_1_quiz') ||
    user.completedNodes.includes('module_quiz_1') ||
    user.completedNodes.some((id) => id.startsWith('les_2_'));

  const currentMaxModule = (hasSector1Unlocked || hasSector2Unlocked || hasModule2) ? 2 : 1;

  const baseCommands = BLITZ_COMMANDS.filter(
    (c) => (c.minModule ?? (c.minSector ? c.minSector + 1 : 1)) <= currentMaxModule
  );
  const baseTrivia = BLITZ_TRIVIA.filter(
    (t) => (t.minModule ?? (t.minSector ? t.minSector + 1 : 1)) <= currentMaxModule
  );

  const availableCommands = hasSector2Unlocked
    ? [...baseCommands, ...SECTOR_01_BLITZ_COMMANDS, ...SECTOR_02_BLITZ_COMMANDS]
    : hasSector1Unlocked
    ? [...baseCommands, ...SECTOR_01_BLITZ_COMMANDS]
    : baseCommands;

  const availableTrivia = hasSector2Unlocked
    ? [...baseTrivia, ...SECTOR_01_BLITZ_TRIVIA, ...SECTOR_02_BLITZ_TRIVIA]
    : hasSector1Unlocked
    ? [...baseTrivia, ...SECTOR_01_BLITZ_TRIVIA]
    : baseTrivia;

  // === Game 1: CLI Speed Assembly State ===
  const [cmdIndex, setCmdIndex] = useState(0);
  const [cmdTargetedTag, setCmdTargetedTag] = useState<string | null>(null);
  const [assembledTokens, setAssembledTokens] = useState<string[]>([]);
  const [cmdTimer, setCmdTimer] = useState(30);
  const [cmdActive, setCmdActive] = useState(false);
  const [cmdResult, setCmdResult] = useState<'success' | 'timeout' | 'fail' | null>(null);

  // === Game 2: Cyber Blitz 60-sec Sprint State ===
  const [sprintTimer, setSprintTimer] = useState(60);
  const [sprintActive, setSprintActive] = useState(false);
  const [sprintIndex, setSprintIndex] = useState(0);
  const [sprintTargetedTag, setSprintTargetedTag] = useState<string | null>(null);
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintCombo, setSprintCombo] = useState(1);
  const [sprintFinished, setSprintFinished] = useState(false);

  const cmdTimerRef = useRef(30);
  const sprintTimerRef = useRef(60);

  // CLI Assembly Timer Effect
  useEffect(() => {
    if (!cmdActive) return;
    const interval = setInterval(() => {
      const next = cmdTimerRef.current - 1;
      if (next <= 0) {
        clearInterval(interval);
        cmdTimerRef.current = 0;
        setCmdTimer(0);
        setCmdActive(false);
        setCmdResult('timeout');
        sound.playError();
        if (!hasRecordedAssemblyRef.current) {
          hasRecordedAssemblyRef.current = true;
          trackEvent('blitz_finish', {
            track: selectedTrackRef.current,
            mode: 'assembly',
            status: 'timeout',
            scorePct: 0,
            durationSec: 30
          });
        }
      } else {
        cmdTimerRef.current = next;
        setCmdTimer(next);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [cmdActive]);

  // Cyber Blitz Sprint Timer Effect
  useEffect(() => {
    if (!sprintActive) return;
    const interval = setInterval(() => {
      const next = sprintTimerRef.current - 1;
      if (next <= 0) {
        clearInterval(interval);
        sprintTimerRef.current = 0;
        setSprintTimer(0);
        setSprintActive(false);
        setSprintFinished(true);
        sound.playSuccess();
      } else {
        sprintTimerRef.current = next;
        setSprintTimer(next);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sprintActive]);

  // When Cyber Blitz Sprint finishes, award bonuses and record solved blitz once
  useEffect(() => {
    if (sprintFinished && !hasRecordedSprintRef.current) {
      hasRecordedSprintRef.current = true;
      restoreLives(2);
      checkAndUpdateStreak();
      confetti({ particleCount: 70, spread: 60 });
      if (sprintScore > 0) {
        incrementSolvedBlitz(50);
      }
      trackEvent('blitz_finish', {
        track: selectedTrackRef.current,
        mode: 'sprint',
        status: 'passed',
        scorePct: Math.min(100, Math.max(0, sprintScore)),
        durationSec: 60
      });
    }
  }, [sprintFinished, sprintScore, incrementSolvedBlitz, restoreLives, checkAndUpdateStreak]);

  const handleExitToMenu = () => {
    setCmdActive(false);
    setSprintActive(false);
    setActiveGame('menu');
  };

  // Start CLI Assembly
  const handleStartAssembly = () => {
    sound.playBeep(1200, 0.05);
    hasRecordedAssemblyRef.current = false;
    const sel = weightedRandomSelect(availableCommands, user.skillTelemetry);
    setCmdIndex(sel.index);
    setCmdTargetedTag(sel.targetedTag);
    setAssembledTokens([]);
    cmdTimerRef.current = 30;
    setCmdTimer(30);
    setCmdResult(null);
    setCmdActive(true);
    setActiveGame('assembly');
  };

  // Next CLI Assembly Task
  const handleNextAssembly = () => {
    sound.playBeep(1100, 0.04);
    hasRecordedAssemblyRef.current = false;
    const sel = weightedRandomSelect(availableCommands, user.skillTelemetry, cmdIndex);
    setCmdIndex(sel.index);
    setCmdTargetedTag(sel.targetedTag);
    setAssembledTokens([]);
    cmdTimerRef.current = 30;
    setCmdTimer(30);
    setCmdResult(null);
    setCmdActive(true);
  };

  // Click token in CLI Assembly
  const handleAddToken = (token: string) => {
    if (!cmdActive) return;
    sound.playKeyClick();
    setAssembledTokens((prev) => [...prev, token]);
  };

  // Submit assembled command
  const handleSubmitCommand = () => {
    if (!cmdActive || assembledTokens.length === 0) return;
    const currentTask = availableCommands[cmdIndex % availableCommands.length];
    const fullCmd = assembledTokens.join(' ').trim();
    const isCorrect = fullCmd === currentTask.targetCommand;

    recordQuizAttempt(currentTask.topicTags || [], isCorrect);

    if (isCorrect) {
      sound.playSuccess();
      setCmdResult('success');
      setCmdActive(false);
      restoreLives(1);
      checkAndUpdateStreak();
      incrementSolvedBlitz(75);
      confetti({ particleCount: 60, spread: 60 });
      if (!hasRecordedAssemblyRef.current) {
        hasRecordedAssemblyRef.current = true;
        trackEvent('blitz_finish', {
          track: selectedTrackRef.current,
          mode: 'assembly',
          status: 'passed',
          scorePct: 100,
          durationSec: Math.max(0, 30 - cmdTimerRef.current)
        });
      }
    } else {
      sound.playError();
      setCmdResult('fail');
    }
  };

  // [ENTER] keyboard shortcut for CLI Speed Assembly
  useEffect(() => {
    if (activeGame !== 'assembly' || !cmdActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && assembledTokens.length > 0) {
        e.preventDefault();
        handleSubmitCommand();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Start Cyber Blitz Sprint
  const handleStartSprint = () => {
    sound.playBeep(1300, 0.06);
    hasRecordedSprintRef.current = false;
    const sel = weightedRandomSelect(availableTrivia, user.skillTelemetry);
    setSprintIndex(sel.index);
    setSprintTargetedTag(sel.targetedTag);
    sprintTimerRef.current = 60;
    setSprintTimer(60);
    setSprintScore(0);
    setSprintCombo(1);
    setSprintFinished(false);
    setSprintActive(true);
    setActiveGame('sprint');
  };

  // Answer in Cyber Blitz
  const handleSprintAnswer = (optionIdx: number) => {
    if (!sprintActive || sprintFinished) return;
    const currentQ = availableTrivia[sprintIndex % availableTrivia.length];
    const isCorrect = optionIdx === currentQ.correctIndex;

    recordQuizAttempt(currentQ.topicTags || [], isCorrect);

    if (isCorrect) {
      sound.playKeyClick();
      const points = 25 * sprintCombo;
      setSprintScore((prev) => prev + points);
      setSprintCombo((prev) => prev + 1);
      const nextTime = Math.min(60, sprintTimerRef.current + 2);
      sprintTimerRef.current = nextTime;
      setSprintTimer(nextTime);
      addXp(points);
    } else {
      sound.playError();
      setSprintCombo(1);
      const nextTime = Math.max(0, sprintTimerRef.current - 3);
      sprintTimerRef.current = nextTime;
      setSprintTimer(nextTime);
      if (nextTime === 0) {
        setSprintActive(false);
        setSprintFinished(true);
        sound.playSuccess();
      }
    }

    const nextSel = weightedRandomSelect(availableTrivia, user.skillTelemetry, sprintIndex);
    setSprintIndex(nextSel.index);
    setSprintTargetedTag(nextSel.targetedTag);
  };

  const gateProgressPct = Math.min(100, Math.round((completedCurriculumLessons / 2) * 100));

  return (
    <div className="space-y-6">
      {/* Calm Instrument Header */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
              <h2 className="font-sans text-lg lg:text-xl font-semibold text-[var(--text-primary)]">
                Блиц-терминал: мини-игры на скорость
              </h2>
            </div>
            <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              Собирайте команды против таймера и проходите экспресс-спринты, чтобы закреплять синтаксис и восстанавливать целостность системы.
            </p>
          </div>

          {!isGated && (
            <div className="flex flex-col sm:items-end gap-1 shrink-0">
              <span className="px-3 py-1 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                {hasSector2Unlocked
                  ? `Активный пул: Сектор 0 + 1 + 2 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                  : hasSector1Unlocked
                  ? `Активный пул: Сектор 0 + Сектор 1 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                  : currentMaxModule >= 2
                  ? `Активный пул: модули M01 + M02 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                  : `Активный пул: модуль M01 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`}
              </span>
              {!hasSector1Unlocked && !hasSector2Unlocked && currentMaxModule === 1 && (
                <span className="text-xs text-[var(--text-muted)] font-sans">
                  Сдайте экзамен Модуля 1 для подключения заданий M02
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Gated Lock Screen — Balanced Desktop Grid without Dead Void */}
      {isGated ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-6">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--status-warn)]" />

            <div className="space-y-4">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--status-warn)]">
                <Lock className="w-5 h-5" strokeWidth={1.5} />
              </div>

              <div className="space-y-2">
                <h3 className="font-sans text-lg font-semibold text-[var(--text-primary)]">
                  Терминал заблокирован: недостаточно знаний
                </h3>
                <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed">
                  Для запуска мини-игр вам необходим базовый багаж терминов и синтаксиса.
                  Завершите хотя бы <span className="font-medium text-[var(--text-primary)]">первые 2 урока Модуля 1</span> (Урок 1.1: Киберпространство и Урок 1.2: Сетевой стек).
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-[var(--text-secondary)]">
                  Ваш прогресс: {completedCurriculumLessons} / 2 уроков сдано
                </span>
                <span className="text-[var(--accent)] font-medium">{gateProgressPct}%</span>
              </div>
              <div className="w-full h-1 rounded-full bg-[var(--bg-terminal)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-300"
                  style={{ width: `${gateProgressPct}%` }}
                />
              </div>
            </div>
          </section>

          <aside className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-4">
            <div className="text-xs font-sans font-medium text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-3">
              Доступные режимы после разблокировки
            </div>

            <div className="space-y-3 flex-1">
              <div className="p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--text-muted)]">
                  <span>30 секунд</span>
                  <span>+1 HP · +75 XP</span>
                </div>
                <div className="font-sans text-sm font-medium text-[var(--text-primary)]">
                  CLI Speed Assembly
                </div>
                <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                  Сборка консольных команд из отдельных аргументов и флагов на точность и скорость.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--text-muted)]">
                  <span>60 секунд</span>
                  <span>+2 HP · Комбо</span>
                </div>
                <div className="font-sans text-sm font-medium text-[var(--text-primary)]">
                  Cyber Blitz Sprint
                </div>
                <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                  Серия экспресс-вопросов по пройденным секторам с бонусным временем за точные ответы.
                </p>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <>
          {/* MENU VIEW */}
          {activeGame === 'menu' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Game 1 Card: CLI Speed Assembly */}
              <button
                type="button"
                onClick={handleStartAssembly}
                aria-label="Запустить CLI Speed Assembly: 30 секунд, +1 HP / +75 XP"
                className="relative overflow-hidden text-left cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] p-6 rounded-2xl transition-colors duration-150 flex flex-col justify-between gap-6 min-h-[44px]"
              >
                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

                <div className="w-full space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-2">
                      <Timer className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                      30 секунд
                    </span>
                    <span className="px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                      +1 HP · +75 XP
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-sans text-lg font-semibold text-[var(--text-primary)]">
                      CLI Speed Assembly
                    </h3>
                    <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed">
                      Соберите правильную шелл-команду из разрозненных токенов до истечения таймера детекции.
                    </p>
                  </div>
                </div>

                <span className="w-full min-h-[44px] bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-sans font-medium py-2 px-4 rounded-lg text-sm transition-colors duration-150 inline-flex items-center justify-center gap-2">
                  <Play className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>Начать сборку</span>
                </span>
              </button>

              {/* Game 2 Card: Cyber Blitz Sprint */}
              <button
                type="button"
                onClick={handleStartSprint}
                aria-label="Запустить Cyber Blitz Sprint: 60 секунд, комбо множитель"
                className="text-left cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] p-6 rounded-2xl transition-colors duration-150 flex flex-col justify-between gap-6 min-h-[44px]"
              >
                <div className="w-full space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-2">
                      <Timer className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                      60 секунд
                    </span>
                    <span className="px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                      Комбо-множитель
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-sans text-lg font-semibold text-[var(--text-primary)]">
                      Cyber Blitz Sprint
                    </h3>
                    <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed">
                      Серия экспресс-вопросов по изученным темам. Каждый верный ответ прибавляет время и повышает множитель XP.
                    </p>
                  </div>
                </div>

                <span className="w-full min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] font-sans font-medium py-2 px-4 rounded-lg text-sm transition-colors duration-150 inline-flex items-center justify-center gap-2">
                  <Play className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>Начать спринт</span>
                </span>
              </button>
            </div>
          )}

          {/* GAME 1: CLI SPEED ASSEMBLY */}
          {activeGame === 'assembly' && (
            <section className="relative overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-5">
              <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

              {(() => {
                const currentTask = availableCommands[cmdIndex % availableCommands.length];
                const shuffledTokens = shuffleWithSeed(currentTask.tokens, `${currentTask.targetCommand}_${cmdIndex}`);

                return (
                  <>
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                      <button
                        type="button"
                        onClick={handleExitToMenu}
                        className="min-h-[44px] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-sans font-medium cursor-pointer inline-flex items-center gap-2 transition-colors duration-150"
                      >
                        <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>Выход в меню</span>
                      </button>

                      <div className="inline-flex items-center gap-2 text-sm font-mono font-medium tabular-nums">
                        <Timer className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                        <span
                          className={
                            cmdTimer <= 5 ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'
                          }
                        >
                          {cmdTimer} сек
                        </span>
                      </div>
                    </div>

                    <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-2">
                      {cmdTargetedTag && (
                        <div className="inline-block px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--accent)] text-xs font-mono">
                          Отработка темы: {cmdTargetedTag}
                        </div>
                      )}
                      <div className="font-sans text-sm text-[var(--text-primary)] leading-relaxed">
                        <span className="font-mono text-xs text-[var(--text-muted)] mr-2">Задача:</span>
                        {currentTask.scenario}
                      </div>
                    </div>

                    {/* Assembly Line */}
                    <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-xl font-mono text-sm min-h-[56px] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[var(--accent)] font-medium">&gt;</span>
                        {assembledTokens.length === 0 ? (
                          <span className="text-[var(--text-muted)] font-sans text-xs">
                            Выберите токены ниже для сборки команды
                          </span>
                        ) : (
                          assembledTokens.map((tok, i) => (
                            <span
                              key={i}
                              className="bg-[var(--bg-elevated)] text-[var(--text-primary)] px-2 py-1 rounded-md border border-[var(--border-strong)] text-xs"
                            >
                              {tok}
                            </span>
                          ))
                        )}
                      </div>

                      {assembledTokens.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAssembledTokens([])}
                          aria-label="Очистить собранную команду"
                          title="Очистить строку"
                          className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-elevated)] transition-colors duration-150 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>

                    {/* Shuffled Available Tokens */}
                    <div className="space-y-2">
                      <span className="text-xs text-[var(--text-secondary)] block font-sans font-medium">
                        Доступные токены команды:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {shuffledTokens.map((token, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleAddToken(token)}
                            className="min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] font-mono text-xs px-3 py-2 rounded-lg transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Feedback Messages */}
                    {cmdResult === 'success' && (
                      <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--status-success)] text-[var(--status-success)] text-xs font-sans rounded-xl flex items-center gap-3">
                        <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>Команда верна. Начислено +75 XP, восстановлена 1 единица целостности (+1 HP).</span>
                      </div>
                    )}

                    {cmdResult === 'fail' && (
                      <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--status-danger)] text-[var(--status-danger)] text-xs font-sans rounded-xl flex items-center gap-3">
                        <XCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>Синтаксическая ошибка. Очистите строку и соберите команду заново.</span>
                      </div>
                    )}

                    {cmdResult === 'timeout' && (
                      <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--status-danger)] text-[var(--status-danger)] text-xs font-sans rounded-xl flex items-center gap-3">
                        <Hourglass className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>Время вышло. Система зафиксировала незавершённый ввод команды.</span>
                      </div>
                    )}

                    {(cmdResult === 'success' || cmdResult === 'timeout') && (
                      <div className="flex items-center gap-3 p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-left">
                        <HuginnAvatar
                          size="sm"
                          emotion={cmdResult === 'success' ? 'proud' : 'glitch'}
                          rank={user.rank}
                          track={user.selectedTrack}
                        />
                        <p className="text-xs font-sans text-[var(--text-primary)] leading-relaxed">
                          {
                            resolveHuginnContext({
                              lives: user.lives,
                              streak: user.streak,
                              rank: user.rank,
                              selectedTrack: user.selectedTrack,
                              screen: 'blitz',
                              event: cmdResult === 'success' ? 'blitz_win' : 'blitz_timeout'
                            }).quotes[0]
                          }
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={handleSubmitCommand}
                        disabled={assembledTokens.length === 0 || !cmdActive}
                        className={`min-h-[44px] px-5 py-2 rounded-lg text-sm font-sans font-medium inline-flex items-center gap-2 transition-colors duration-150 active:scale-[0.98] ${
                          assembledTokens.length > 0 && cmdActive
                            ? 'bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white cursor-pointer'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
                        }`}
                      >
                        <span>Выполнить команду</span>
                        <kbd className="font-mono text-xs px-2 py-0 rounded-md bg-black/15 border border-black/15">
                          Enter
                        </kbd>
                      </button>

                      {cmdResult && (
                        <button
                          type="button"
                          onClick={handleNextAssembly}
                          className="min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] font-sans font-medium px-4 py-2 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
                        >
                          <span>Следующая команда</span>
                          <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </>
                );
              })()}
            </section>
          )}

          {/* GAME 2: CYBER BLITZ SPRINT */}
          {activeGame === 'sprint' && (
            <section className="relative overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-5">
              <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

              {!sprintFinished ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                    <button
                      type="button"
                      onClick={handleExitToMenu}
                      className="min-h-[44px] px-2 text-xs font-sans font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer inline-flex items-center gap-2 transition-colors duration-150"
                    >
                      <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      <span>Прервать спринт</span>
                    </button>

                    <div className="flex items-center gap-4 text-xs font-mono font-medium tabular-nums">
                      <span className="text-[var(--text-secondary)] inline-flex items-center gap-1">
                        <Flame className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                        Комбо: x{sprintCombo}
                      </span>
                      <span className="text-[var(--text-primary)]">Счет: {sprintScore} XP</span>
                      <div className="inline-flex items-center gap-1">
                        <Timer className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                        <span
                          className={`text-sm ${
                            sprintTimer <= 10 ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {sprintTimer} с
                        </span>
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const currentQ = availableTrivia[sprintIndex % availableTrivia.length];
                    const origIndices = currentQ.options.map((_, i) => i);
                    const sprintShuffle = shuffleWithSeed(origIndices, `${currentQ.question}_${sprintIndex}`);

                    return (
                      <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-5 rounded-xl space-y-4">
                        {sprintTargetedTag && (
                          <div className="inline-block px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--accent)] text-xs font-mono">
                            Отработка темы: {sprintTargetedTag}
                          </div>
                        )}
                        <h4 className="font-sans text-base font-medium text-[var(--text-primary)] leading-relaxed">
                          {currentQ.question}
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          {sprintShuffle.map((origIdx, displayIdx) => (
                            <button
                              key={origIdx}
                              type="button"
                              onClick={() => handleSprintAnswer(origIdx)}
                              className="min-h-[44px] text-left p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] font-sans text-sm transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                            >
                              <span className="font-mono text-xs text-[var(--accent)] mr-2 tabular-nums">
                                [{displayIdx + 1}]
                              </span>
                              {currentQ.options[origIdx]}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : (
                /* Sprint Finished Screen */
                <div className="text-center py-6 space-y-5 max-w-lg mx-auto">
                  <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center mx-auto text-[var(--accent)]">
                    <Trophy className="w-5 h-5" strokeWidth={1.5} />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-sans text-xl font-semibold text-[var(--text-primary)]">
                      Спринт 60 секунд завершён
                    </h3>
                    <div className="text-sm font-mono tabular-nums text-[var(--text-secondary)]">
                      Итоговый счёт:{' '}
                      <span className="text-lg font-medium text-[var(--text-primary)]">
                        +{sprintScore} XP
                      </span>
                    </div>
                    <p className="font-sans text-xs text-[var(--text-secondary)]">
                      Целостность системы восстановлена (+2 HP).
                    </p>
                  </div>

                  <div className="flex items-center gap-3 p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-left">
                    <HuginnAvatar
                      size="sm"
                      emotion="proud"
                      rank={user.rank}
                      track={user.selectedTrack}
                    />
                    <p className="text-xs font-sans text-[var(--text-primary)] leading-relaxed">
                      {
                        resolveHuginnContext({
                          lives: user.lives,
                          streak: user.streak,
                          rank: user.rank,
                          selectedTrack: user.selectedTrack,
                          screen: 'blitz',
                          event: 'blitz_win'
                        }).quotes[0]
                      }
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleExitToMenu}
                    className="min-h-[44px] bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-sans font-medium px-6 py-2 rounded-lg text-sm transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                  >
                    Вернуться в аркаду
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};
