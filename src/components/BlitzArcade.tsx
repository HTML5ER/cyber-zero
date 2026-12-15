import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '../context/GameContext';
import { 
  BLITZ_COMMANDS, 
  BLITZ_TRIVIA, 
  SECTOR_01_BLITZ_COMMANDS, 
  SECTOR_01_BLITZ_TRIVIA,
  SECTOR_02_BLITZ_COMMANDS,
  SECTOR_02_BLITZ_TRIVIA
} from '../data/blitzData';
import { sound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { 
  Zap, 
  Timer, 
  Lock, 
  RotateCcw,
  Trophy,
  Play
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
      <div className="border border-[#ffb000]/40 bg-[#080602] p-4 rounded text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#ffb000] mb-1">
          <Zap className="w-4 h-4 fill-current" />
          <span>БЛИЦ-ТЕРМИНАЛ // МИНИ-ИГРЫ НА СКОРОСТЬ (SPEEDRUN ARENA)</span>
          <Zap className="w-4 h-4 fill-current" />
        </div>
        <p className="text-xs text-[#ffb000]/80">
          Собирайте команды против тикающего таймера и проходите блицы для восстановления жизней (System Integrity).
        </p>
        {!isGated && (
          <div className="flex items-center justify-center gap-2 text-[10px] font-mono mt-2 pt-2 border-t border-[#ffb000]/20 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-black/60 border border-[#ffb000]/40 text-[#ffb000]">
              {hasSector2Unlocked
                ? `АКТИВНЫЙ ПУЛ: СЕКТОР 0 + 1 + 2 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                : hasSector1Unlocked
                ? `АКТИВНЫЙ ПУЛ: СЕКТОР 0 + СЕКТОР 1 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                : currentMaxModule >= 2
                ? `АКТИВНЫЙ ПУЛ: МОДУЛИ M01 + M02 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`
                : `АКТИВНЫЙ ПУЛ: МОДУЛЬ M01 (${availableTrivia.length} вопр., ${availableCommands.length} ком.)`}
            </span>
            {!hasSector1Unlocked && !hasSector2Unlocked && currentMaxModule === 1 && (
              <span className="text-[#ffb000]/60">
                [Сдайте экзамен Модуля 1 для подключения вопросов M02]
              </span>
            )}
          </div>
        )}
      </div>

      {/* Gated Lock Screen if user has not unlocked enough knowledge */}
      {isGated ? (
        <div className="border-2 border-red-900 bg-[#120204] p-6 rounded text-center space-y-3 font-mono">
          <div className="w-12 h-12 rounded-full bg-red-950 border border-red-600 flex items-center justify-center mx-auto text-red-500">
            <Lock className="w-6 h-6" />
          </div>

          <h3 className="text-sm font-bold text-red-400">
            [ТЕРМИНАЛ ЗАБЛОКИРОВАН: НЕДОСТАТОЧНО ЗНАНИЙ]
          </h3>

          <p className="text-xs text-red-300 leading-relaxed max-w-md mx-auto">
            Для запуска мини-игр вам необходим базовый багаж терминов и синтаксиса.
            Завершите хотя бы <strong>первые 2 урока Модуля 1</strong> (Урок 1.1: Киберпространство и Урок 1.2: Сетевой стек).
          </p>

          <div className="text-[11px] text-red-400 bg-red-950/60 py-1.5 px-3 rounded inline-block border border-red-800">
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
                className="text-left cursor-pointer border border-[#ffb000]/40 bg-[#080602] p-4 rounded hover:border-[#ffb000] hover:shadow-[0_0_15px_rgba(255,176,0,0.2)] transition-all flex flex-col justify-between"
              >
                <div className="w-full">
                  <div className="flex items-center justify-between text-xs text-[#ffb000] mb-2 font-mono">
                    <span className="font-bold flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" /> 30 СЕКУНД
                    </span>
                    <span className="text-[10px] bg-[#ffb000]/20 px-2 py-0.5 rounded">
                      +1 HP / +75 XP
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#fff1cc] mb-1">
                    CLI Speed Assembly
                  </h3>
                  <p className="text-xs text-[#ffb000]/70 mb-4 leading-relaxed">
                    Соберите правильную шелл-команду из разрозненных токенов до того, как истечет таймер детекции.
                  </p>
                </div>

                <span className="w-full bg-[#ffb000] text-black font-bold py-2 rounded text-xs hover:bg-[#fff1cc] transition-all flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-black" /> НАЧАТЬ СБОРКУ
                </span>
              </button>

              {/* Game 2 Card */}
              <button
                type="button"
                onClick={handleStartSprint}
                aria-label="Запустить Cyber Blitz Sprint: 60 секунд, комбо множитель"
                className="text-left cursor-pointer border border-[#00e5ff]/40 bg-[#02080a] p-4 rounded hover:border-[#00e5ff] hover:shadow-[0_0_15px_rgba(0,229,255,0.2)] transition-all flex flex-col justify-between"
              >
                <div className="w-full">
                  <div className="flex items-center justify-between text-xs text-[#00e5ff] mb-2 font-mono">
                    <span className="font-bold flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" /> 60 СЕКУНД
                    </span>
                    <span className="text-[10px] bg-[#00e5ff]/20 px-2 py-0.5 rounded">
                      КОМБО МНОЖИТЕЛЬ
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#c2f7ff] mb-1">
                    Cyber Blitz Sprint
                  </h3>
                  <p className="text-xs text-[#00e5ff]/70 mb-4 leading-relaxed">
                    Шквал экспресс-вопросов по изученным темам. Каждый верный ответ прибавляет время и разгоняет комбо XP!
                  </p>
                </div>

                <span className="w-full bg-[#00e5ff] text-black font-bold py-2 rounded text-xs hover:bg-[#c2f7ff] transition-all flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-black" /> НАЧАТЬ СПРИНТ
                </span>
              </button>
            </div>
          )}

          {/* GAME 1: CLI SPEED ASSEMBLY */}
          {activeGame === 'assembly' && (
            <div className="border border-[#ffb000]/40 bg-[#080602] p-5 rounded space-y-4">
              {(() => {
                const currentTask = availableCommands[cmdIndex % availableCommands.length];
                const shuffledTokens = shuffleWithSeed(currentTask.tokens, `${currentTask.targetCommand}_${cmdIndex}`);

                return (
                  <>
                    <div className="flex items-center justify-between border-b border-[#ffb000]/20 pb-2">
                      <button
                        type="button"
                        onClick={handleExitToMenu}
                        className="text-xs text-[#ffb000]/70 hover:text-[#ffb000] font-mono cursor-pointer"
                      >
                        ← Выход в меню
                      </button>
                      <div className="flex items-center gap-2 text-xs font-bold text-[#ffb000]">
                        <Timer className="w-4 h-4 animate-spin" />
                        <span className={`text-sm ${cmdTimer <= 5 ? 'text-red-500 animate-pulse' : ''}`}>
                          {cmdTimer} СЕК
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-black/60 border border-[#ffb000]/30 rounded text-xs text-[#fff1cc] space-y-1.5">
                      {cmdTargetedTag && (
                        <div className="inline-block px-2 py-0.5 rounded bg-[#ff3366]/20 border border-[#ff3366] text-[#ff3366] text-[10px] font-mono font-bold">
                          [TARGETING WEAK SPOTS: {cmdTargetedTag.toUpperCase()}]
                        </div>
                      )}
                      <div>
                        <strong>ЗАДАЧА:</strong> {currentTask.scenario}
                      </div>
                    </div>

                    {/* Assembly Line */}
                    <div className="p-3 bg-black border border-[#ffb000] rounded font-mono text-xs text-[#ffb000] min-h-[46px] flex items-center justify-between">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-white">&gt;</span>
                        {assembledTokens.length === 0 ? (
                          <span className="text-gray-600 italic">кликайте токены ниже для сборки...</span>
                        ) : (
                          assembledTokens.map((tok, i) => (
                            <span key={i} className="bg-[#ffb000]/20 px-2 py-0.5 rounded border border-[#ffb000]/40">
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
                          className="text-xs text-red-400 hover:text-red-300 ml-2 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Shuffled Available Tokens */}
                    <div>
                      <span className="text-[11px] text-[#ffb000]/70 block mb-2 font-mono">
                        ДОСТУПНЫЕ ТОКЕНЫ КОМАНДЫ:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {shuffledTokens.map((token, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleAddToken(token)}
                            className="bg-[#0f0c05] border border-[#ffb000]/40 text-[#fff1cc] hover:bg-[#ffb000] hover:text-black font-mono text-xs px-3 py-1.5 rounded transition-all cursor-pointer"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Feedback Messages */}
                    {cmdResult === 'success' && (
                      <div className="p-3 bg-green-950/60 border border-green-500 text-green-400 text-xs rounded">
                        ✓ КОМАНДА ВЕРНА! +75 XP начислено. Восстановлена 1 единица целостности (+1 HP)!
                      </div>
                    )}

                    {cmdResult === 'fail' && (
                      <div className="p-3 bg-red-950/60 border border-red-500 text-red-400 text-xs rounded">
                        ✗ Синтаксическая ошибка. Попробуйте очистить строку и собрать заново.
                      </div>
                    )}

                    {cmdResult === 'timeout' && (
                      <div className="p-3 bg-red-950/60 border border-red-500 text-red-400 text-xs rounded">
                        ⌛ ВРЕМЯ ВЫШЛО! IDS засек незавершенный ввод команды.
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex justify-between items-center pt-2">
                      <button
                        onClick={handleSubmitCommand}
                        disabled={assembledTokens.length === 0 || !cmdActive}
                        className={`px-4 py-2 rounded text-xs font-bold transition-all ${
                          assembledTokens.length > 0 && cmdActive
                            ? 'bg-[#ffb000] text-black hover:bg-[#fff1cc] cursor-pointer'
                            : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        ВЫПОЛНИТЬ КОМАНДУ [ENTER]
                      </button>

                      {cmdResult && (
                        <button
                          onClick={handleNextAssembly}
                          className="bg-[#ffb000]/20 border border-[#ffb000] text-[#ffb000] font-bold px-3 py-1.5 rounded text-xs hover:bg-[#ffb000] hover:text-black"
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
            <div className="border border-[#00e5ff]/40 bg-[#02080a] p-5 rounded space-y-4 font-mono">
              {!sprintFinished ? (
                <>
                  <div className="flex items-center justify-between border-b border-[#00e5ff]/20 pb-2">
                    <button
                      type="button"
                      onClick={handleExitToMenu}
                      className="text-xs text-[#00e5ff]/70 hover:text-[#00e5ff] cursor-pointer"
                    >
                      ← Прервать спринт
                    </button>
                    <div className="flex items-center gap-3 text-xs font-bold">
                      <span className="text-[#ffb000]">КОМБО: x{sprintCombo} 🔥</span>
                      <span className="text-[#00e5ff]">СЧЕТ: {sprintScore} XP</span>
                      <div className="flex items-center gap-1 text-[#00e5ff]">
                        <Timer className="w-4 h-4 animate-spin" />
                        <span className={`text-sm ${sprintTimer <= 10 ? 'text-red-500 animate-pulse' : ''}`}>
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
                      <div className="bg-black/60 border border-[#00e5ff]/30 p-4 rounded space-y-3">
                        {sprintTargetedTag && (
                          <div className="inline-block px-2 py-0.5 rounded bg-[#ff3366]/20 border border-[#ff3366] text-[#ff3366] text-[10px] font-mono font-bold">
                            [TARGETING WEAK SPOTS: {sprintTargetedTag.toUpperCase()}]
                          </div>
                        )}
                        <h4 className="text-sm font-bold text-[#c2f7ff] leading-relaxed">
                          {currentQ.question}
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                          {sprintShuffle.map((origIdx, displayIdx) => (
                            <button
                              key={origIdx}
                              onClick={() => handleSprintAnswer(origIdx)}
                              className="text-left p-3 rounded border border-[#00e5ff]/30 bg-[#001018] text-[#c2f7ff] hover:border-[#00e5ff] hover:bg-[#00e5ff]/20 text-xs transition-all cursor-pointer"
                            >
                              [{displayIdx + 1}] {currentQ.options[origIdx]}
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
                  <Trophy className="w-12 h-12 text-[#00e5ff] mx-auto animate-bounce" />
                  <h3 className="text-lg font-bold text-[#c2f7ff]">
                    СПРИНТ 60 СЕКУНД ЗАВЕРШЕН!
                  </h3>
                  <div className="text-sm text-[#00e5ff]">
                    ИТОГОВЫЙ СЧЕТ: <strong className="text-xl text-white">+{sprintScore} XP</strong>
                  </div>
                  <p className="text-xs text-[#00e5ff]/70 max-w-sm mx-auto">
                    Целостность системы успешно восстановлена (+2 HP).
                  </p>
                  <button
                    type="button"
                    onClick={handleExitToMenu}
                    className="bg-[#00e5ff] text-black font-bold px-6 py-2 rounded text-xs hover:bg-[#c2f7ff] transition-all cursor-pointer uppercase"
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
