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
  Hourglass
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
      setSprintTimer(nextTime); // +2 seconds bonus!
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

  return (
    <div className="space-y-6 pb-16 max-w-2xl mx-auto">
      {/* Header */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-xs font-mono font-bold text-[var(--status-warn)]">
          <Zap className="w-4 h-4 fill-current" />
          <span>БЛИЦ-ТЕРМИНАЛ // МИНИ-ИГРЫ НА СКОРОСТЬ (SPEEDRUN ARENA)</span>
          <Zap className="w-4 h-4 fill-current" />
        </div>
        <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
          Собирайте команды против тикающего таймера и проходите блицы для восстановления жизней (System Integrity).
        </p>
        {!isGated && (
          <div className="flex items-center justify-center gap-2 text-xs font-mono mt-2 pt-2 border-t border-[var(--border-subtle)] flex-wrap">
            <span className="px-2.5 py-1 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--status-warn)]">
              {hasSector2Unlocked
                ? `АКТИВНЫЙ ПУЛ: СЕКТОР 0 + 1 + 2 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                : hasSector1Unlocked
                ? `АКТИВНЫЙ ПУЛ: СЕКТОР 0 + СЕКТОР 1 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                : currentMaxModule >= 2
                ? `АКТИВНЫЙ ПУЛ: МОДУЛИ M01 + M02 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                : `АКТИВНЫЙ ПУЛ: МОДУЛЬ M01 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`}
            </span>
            {!hasSector1Unlocked && !hasSector2Unlocked && currentMaxModule === 1 && (
              <span className="text-xs text-[var(--text-secondary)] font-sans">
                [Сдайте экзамен Модуля 1 для подключения вопросов M02]
              </span>
            )}
          </div>
        )}
      </div>

      {/* Gated Lock Screen if user has not unlocked enough knowledge */}
      {isGated ? (
        <div className="border border-[var(--status-danger)] bg-[var(--bg-surface)] p-6 rounded text-center space-y-3">
          <div className="w-12 h-12 rounded bg-[var(--status-danger)]/10 border border-[var(--status-danger)] flex items-center justify-center mx-auto text-[var(--status-danger)]">
            <Lock className="w-6 h-6" />
          </div>

          <h3 className="font-mono text-sm font-bold text-[var(--status-danger)]">
            [ТЕРМИНАЛ ЗАБЛОКИРОВАН: НЕДОСТАТОЧНО ЗНАНИЙ]
          </h3>

          <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto">
            Для запуска мини-игр вам необходим базовый багаж терминов и синтаксиса.
            Завершите хотя бы <strong className="text-[var(--text-primary)]">первые 2 урока Модуля 1</strong> (Урок 1.1: Киберпространство и Урок 1.2: Сетевой стек).
          </p>

          <div className="text-xs font-mono text-[var(--status-danger)] bg-[var(--bg-terminal)] py-1.5 px-3 rounded inline-block border border-[var(--status-danger)]/40">
            ВАШ ПРОГРЕСС: {completedCurriculumLessons} / 2 УРОКОВ СДАНО
          </div>
        </div>
      ) : (
        <>
          {/* MENU VIEW */}
          {activeGame === 'menu' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Game 1 Card */}
              <button
                type="button"
                onClick={handleStartAssembly}
                aria-label="Запустить CLI Speed Assembly: 30 секунд, +1 HP / +75 XP"
                className="text-left cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded hover:border-[var(--status-warn)] transition-colors flex flex-col justify-between min-h-[44px]"
              >
                <div className="w-full">
                  <div className="flex items-center justify-between text-xs text-[var(--status-warn)] mb-2 font-mono">
                    <span className="font-bold flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" /> 30 СЕКУНД
                    </span>
                    <span className="text-xs bg-[var(--status-warn)]/15 px-2 py-0.5 rounded border border-[var(--status-warn)]/30">
                      +1 HP / +75 XP
                    </span>
                  </div>

                  <h3 className="font-sans text-sm font-bold text-[var(--text-primary)] mb-1">
                    CLI Speed Assembly
                  </h3>
                  <p className="font-sans text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
                    Соберите правильную шелл-команду из разрозненных токенов до того, как истечет таймер детекции.
                  </p>
                </div>

                <span className="w-full min-h-[44px] bg-[var(--status-warn)] text-[var(--accent-ink)] font-mono font-bold py-2 rounded text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-current" /> НАЧАТЬ СБОРКУ
                </span>
              </button>

              {/* Game 2 Card */}
              <button
                type="button"
                onClick={handleStartSprint}
                aria-label="Запустить Cyber Blitz Sprint: 60 секунд, комбо множитель"
                className="text-left cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded hover:border-[var(--status-info)] transition-colors flex flex-col justify-between min-h-[44px]"
              >
                <div className="w-full">
                  <div className="flex items-center justify-between text-xs text-[var(--status-info)] mb-2 font-mono">
                    <span className="font-bold flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" /> 60 СЕКУНД
                    </span>
                    <span className="text-xs bg-[var(--status-info)]/15 px-2 py-0.5 rounded border border-[var(--status-info)]/30">
                      КОМБО МНОЖИТЕЛЬ
                    </span>
                  </div>

                  <h3 className="font-sans text-sm font-bold text-[var(--text-primary)] mb-1">
                    Cyber Blitz Sprint
                  </h3>
                  <p className="font-sans text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
                    Шквал экспресс-вопросов по изученным темам. Каждый верный ответ прибавляет время и разгоняет комбо XP!
                  </p>
                </div>

                <span className="w-full min-h-[44px] bg-[var(--status-info)] text-[var(--accent-ink)] font-mono font-bold py-2 rounded text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-current" /> НАЧАТЬ СПРИНТ
                </span>
              </button>
            </div>
          )}

          {/* GAME 1: CLI SPEED ASSEMBLY */}
          {activeGame === 'assembly' && (
            <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4">
              {(() => {
                const currentTask = availableCommands[cmdIndex % availableCommands.length];
                const shuffledTokens = shuffleWithSeed(currentTask.tokens, `${currentTask.targetCommand}_${cmdIndex}`);

                return (
                  <>
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <button
                        type="button"
                        onClick={handleExitToMenu}
                        className="min-h-[44px] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--status-warn)] font-mono cursor-pointer flex items-center"
                      >
                        ← Выход в меню
                      </button>
                      <div className="flex items-center gap-2 text-xs font-mono font-bold text-[var(--status-warn)]">
                        <Timer className="w-4 h-4" />
                        <span className={`text-sm ${cmdTimer <= 5 ? 'text-[var(--status-danger)] animate-pulse' : ''}`}>
                          {cmdTimer} СЕК
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-xs text-[var(--text-primary)] space-y-1.5">
                      {cmdTargetedTag && (
                        <div className="inline-block px-2 py-0.5 rounded bg-[var(--status-danger)]/15 border border-[var(--status-danger)] text-[var(--status-danger)] text-xs font-mono font-bold">
                          [TARGETING WEAK SPOTS: {cmdTargetedTag.toUpperCase()}]
                        </div>
                      )}
                      <div className="font-sans text-sm leading-relaxed">
                        <strong className="font-mono text-xs text-[var(--status-warn)] mr-1.5">ЗАДАЧА:</strong>
                        {currentTask.scenario}
                      </div>
                    </div>

                    {/* Assembly Line */}
                    <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--status-warn)] rounded font-mono text-xs text-[var(--status-warn)] min-h-[48px] flex items-center justify-between">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[var(--text-primary)]">&gt;</span>
                        {assembledTokens.length === 0 ? (
                          <span className="text-[var(--text-muted)] italic">кликайте токены ниже для сборки...</span>
                        ) : (
                          assembledTokens.map((tok, i) => (
                            <span key={i} className="bg-[var(--status-warn)]/15 px-2 py-0.5 rounded border border-[var(--status-warn)]/40">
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
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-xs text-[var(--status-danger)] hover:opacity-80 ml-2 cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Shuffled Available Tokens */}
                    <div>
                      <span className="text-xs text-[var(--text-secondary)] block mb-2 font-mono">
                        ДОСТУПНЫЕ ТОКЕНЫ КОМАНДЫ:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {shuffledTokens.map((token, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleAddToken(token)}
                            className="min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--status-warn)] hover:bg-[var(--status-warn)] hover:text-[var(--accent-ink)] font-mono text-xs px-3 py-2 rounded transition-colors cursor-pointer"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Feedback Messages */}
                    {cmdResult === 'success' && (
                      <div className="p-3 bg-[var(--status-success)]/10 border border-[var(--status-success)] text-[var(--status-success)] text-xs font-sans rounded flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        <span>КОМАНДА ВЕРНА! +75 XP начислено. Восстановлена 1 единица целостности (+1 HP)!</span>
                      </div>
                    )}

                    {cmdResult === 'fail' && (
                      <div className="p-3 bg-[var(--status-danger)]/10 border border-[var(--status-danger)] text-[var(--status-danger)] text-xs font-sans rounded flex items-center gap-2">
                        <XCircle className="w-4 h-4 flex-shrink-0" />
                        <span>Синтаксическая ошибка. Попробуйте очистить строку и собрать заново.</span>
                      </div>
                    )}

                    {cmdResult === 'timeout' && (
                      <div className="p-3 bg-[var(--status-danger)]/10 border border-[var(--status-danger)] text-[var(--status-danger)] text-xs font-sans rounded flex items-center gap-2">
                        <Hourglass className="w-4 h-4 flex-shrink-0" />
                        <span>ВРЕМЯ ВЫШЛО! IDS засек незавершенный ввод команды.</span>
                      </div>
                    )}

                    {(cmdResult === 'success' || cmdResult === 'timeout') && (
                      <div className="flex items-center gap-3 p-3 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-left">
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
                    <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleSubmitCommand}
                        disabled={assembledTokens.length === 0 || !cmdActive}
                        className={`min-h-[44px] px-4 py-2 rounded text-xs font-mono font-bold transition-colors ${
                          assembledTokens.length > 0 && cmdActive
                            ? 'bg-[var(--status-warn)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
                        }`}
                      >
                        ВЫПОЛНИТЬ КОМАНДУ [ENTER]
                      </button>

                      {cmdResult && (
                        <button
                          type="button"
                          onClick={handleNextAssembly}
                          className="min-h-[44px] bg-[var(--status-warn)]/15 border border-[var(--status-warn)] text-[var(--status-warn)] font-mono font-bold px-3.5 py-2 rounded text-xs hover:bg-[var(--status-warn)] hover:text-[var(--accent-ink)] cursor-pointer transition-colors"
                        >
                          СЛЕДУЮЩАЯ КОМАНДА →
                        </button>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* GAME 2: CYBER BLITZ SPRINT */}
          {activeGame === 'sprint' && (
            <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4">
              {!sprintFinished ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <button
                      type="button"
                      onClick={handleExitToMenu}
                      className="min-h-[44px] px-2 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--status-info)] cursor-pointer flex items-center"
                    >
                      ← Прервать спринт
                    </button>
                    <div className="flex items-center gap-3 text-xs font-mono font-bold">
                      <span className="text-[var(--status-warn)] flex items-center gap-1">
                        КОМБО: x{sprintCombo} <Flame className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[var(--status-info)]">СЧЕТ: {sprintScore} XP</span>
                      <div className="flex items-center gap-1 text-[var(--status-info)]">
                        <Timer className="w-4 h-4" />
                        <span className={`text-sm ${sprintTimer <= 10 ? 'text-[var(--status-danger)] animate-pulse' : ''}`}>
                          {sprintTimer}С
                        </span>
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const currentQ = availableTrivia[sprintIndex % availableTrivia.length];
                    const origIndices = currentQ.options.map((_, i) => i);
                    const sprintShuffle = shuffleWithSeed(origIndices, `${currentQ.question}_${sprintIndex}`);

                    return (
                      <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-4 rounded space-y-3">
                        {sprintTargetedTag && (
                          <div className="inline-block px-2 py-0.5 rounded bg-[var(--status-danger)]/15 border border-[var(--status-danger)] text-[var(--status-danger)] text-xs font-mono font-bold">
                            [TARGETING WEAK SPOTS: {sprintTargetedTag.toUpperCase()}]
                          </div>
                        )}
                        <h4 className="font-sans text-sm font-bold text-[var(--text-primary)] leading-relaxed">
                          {currentQ.question}
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          {sprintShuffle.map((origIdx, displayIdx) => (
                            <button
                              key={origIdx}
                              type="button"
                              onClick={() => handleSprintAnswer(origIdx)}
                              className="min-h-[44px] text-left p-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--status-info)] hover:bg-[var(--status-info)]/15 font-sans text-xs transition-colors cursor-pointer"
                            >
                              <span className="font-mono font-bold text-[var(--status-info)] mr-1.5">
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
                <div className="text-center py-6 space-y-4">
                  <Trophy className="w-12 h-12 text-[var(--status-info)] mx-auto" />
                  <h3 className="font-sans text-lg font-bold text-[var(--text-primary)]">
                    СПРИНТ 60 СЕКУНД ЗАВЕРШЕН!
                  </h3>
                  <div className="text-sm font-mono text-[var(--status-info)]">
                    ИТОГОВЫЙ СЧЕТ: <strong className="text-xl text-[var(--text-primary)]">+{sprintScore} XP</strong>
                  </div>
                  <p className="font-sans text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                    Целостность системы успешно восстановлена (+2 HP).
                  </p>
                  <div className="flex items-center gap-3 p-3 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-left max-w-md mx-auto">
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
                    className="min-h-[44px] bg-[var(--status-info)] text-[var(--accent-ink)] font-mono font-bold px-6 py-2 rounded text-xs hover:opacity-90 transition-opacity cursor-pointer uppercase"
                  >
                    ВЕРНУТЬСЯ В АРКАДУ
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
