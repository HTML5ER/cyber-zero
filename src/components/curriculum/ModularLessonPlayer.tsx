import React, { useState, useRef, useEffect } from 'react';
import type { CurriculumModule, CurriculumLesson, CurriculumScreen, QuizQuestion } from '../../types';
import { useGame } from '../../context/GameContext';
import { ConstructZero } from '../ConstructZero';
import { sound } from '../../utils/soundEffects';
import { CiaTriadCards } from './CiaTriadCards';
import { RoleMatcherLab } from './RoleMatcherLab';
import { PracticalLab } from './PracticalLab';
import { IncidentTriageLab } from './IncidentTriageLab';
import { CliBuilderLab } from './CliBuilderLab';
import { LogInspectorLab } from './LogInspectorLab';
import { VectorTriageLab } from './VectorTriageLab';
import { MediaSimCard } from './MediaSimCard';
import { getStorageItem, setStorageItem } from '../../utils/storage';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Tv,
  Award,
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface ModularLessonPlayerProps {
  moduleData: CurriculumModule;
  initialLessonId?: string;
  onBackToRoadmap: () => void;
}

/**
 * Fisher-Yates deterministic shuffle of 4 question options [0, 1, 2, 3]
 */
export function generateQuestionShuffles(quizLength: number): number[][] {
  const shuffles: number[][] = [];
  for (let q = 0; q < quizLength; q++) {
    const indices = [0, 1, 2, 3];
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    shuffles.push(indices);
  }
  return shuffles;
}

interface SavedModuleSession {
  activeLessonId?: string;
  isQuizMode?: boolean;
  currentScreenIdx?: number;
  quizIdx?: number;
  quizScore?: number;
  selectedQuizOption?: number | null;
  quizFinished?: boolean;
  questionShuffles?: number[][];
}

function readSavedSession(storageKey: string): SavedModuleSession | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = getStorageItem(storageKey);
    if (raw) {
      return JSON.parse(raw) as SavedModuleSession;
    }
  } catch {
    // Ignore
  }
  return null;
}

function resolveInitialSessionState(moduleData: CurriculumModule, initialLessonId?: string) {
  const storageKey = `cz_module_session_${moduleData.moduleId}`;
  const savedSession = readSavedSession(storageKey);

  let activeLessonId = moduleData.lessons[0].lessonId;
  if (initialLessonId && initialLessonId !== 'module_quiz' && initialLessonId !== moduleData.moduleId) {
    activeLessonId = initialLessonId;
  } else if (
    savedSession?.activeLessonId &&
    moduleData.lessons.some((l) => l.lessonId === savedSession.activeLessonId)
  ) {
    activeLessonId = savedSession.activeLessonId;
  }

  let isQuizMode = false;
  if (initialLessonId === 'module_quiz') {
    isQuizMode = true;
  } else if (initialLessonId && initialLessonId !== moduleData.moduleId) {
    isQuizMode = false;
  } else {
    isQuizMode = Boolean(savedSession?.isQuizMode);
  }

  const lesson = moduleData.lessons.find((l) => l.lessonId === activeLessonId) || moduleData.lessons[0];
  const lessonMaxStep =
    lesson.screens.length + (lesson.mediaSpec ? 1 : 0) + (lesson.interactive ? 1 : 0);

  let currentScreenIdx = 0;
  if (initialLessonId && initialLessonId !== savedSession?.activeLessonId) {
    currentScreenIdx = 0;
  } else if (typeof savedSession?.currentScreenIdx === 'number') {
    currentScreenIdx = Math.min(Math.max(0, savedSession.currentScreenIdx), lessonMaxStep);
  }

  const quizIdx =
    typeof savedSession?.quizIdx === 'number' &&
    savedSession.quizIdx >= 0 &&
    savedSession.quizIdx < moduleData.quiz.length
      ? savedSession.quizIdx
      : 0;

  const selectedQuizOption =
    typeof savedSession?.selectedQuizOption === 'number'
      ? savedSession.selectedQuizOption
      : null;

  const quizScore = typeof savedSession?.quizScore === 'number' ? savedSession.quizScore : 0;
  const quizFinished = Boolean(savedSession?.quizFinished);

  const questionShuffles =
    Array.isArray(savedSession?.questionShuffles) &&
    savedSession.questionShuffles.length === moduleData.quiz.length
      ? savedSession.questionShuffles
      : generateQuestionShuffles(moduleData.quiz.length);

  return {
    activeLessonId,
    isQuizMode,
    currentScreenIdx,
    quizIdx,
    selectedQuizOption,
    quizScore,
    quizFinished,
    questionShuffles
  };
}

export const ModularLessonPlayer: React.FC<ModularLessonPlayerProps> = ({
  moduleData,
  initialLessonId,
  onBackToRoadmap
}) => {
  const { user, completeNode, recordQuizAttempt } = useGame();
  const storageKey = `cz_module_session_${moduleData.moduleId}`;

  const [initialState] = useState(() => resolveInitialSessionState(moduleData, initialLessonId));

  // Active view: 'lesson' (screens + interactive) or 'quiz' (12/15 exam questions)
  const [activeLessonId, setActiveLessonId] = useState<string>(initialState.activeLessonId);
  const [isQuizMode, setIsQuizMode] = useState<boolean>(initialState.isQuizMode);
  // Lesson Screen state (0-indexed for screens)
  const [currentScreenIdx, setCurrentScreenIdx] = useState<number>(initialState.currentScreenIdx);

  // ZERO reaction state
  const [zeroEmotion, setZeroEmotion] = useState<'idle' | 'talking' | 'grinning' | 'angry' | 'glitch'>('idle');
  const [zeroComment, setZeroComment] = useState<string | null>(null);

  // Final Quiz state (Persisted so users never lose progress on 10/12 if Telegram WebView reloads)
  const [quizIdx, setQuizIdx] = useState<number>(initialState.quizIdx);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(initialState.selectedQuizOption);
  const [quizScore, setQuizScore] = useState<number>(initialState.quizScore);
  const [quizFinished, setQuizFinished] = useState<boolean>(initialState.quizFinished);

  // Deterministic shuffled option mappings per question: array of [0..3] permutations
  const [questionShuffles, setQuestionShuffles] = useState<number[][]>(initialState.questionShuffles);

  const containerRef = useRef<HTMLDivElement>(null);
  const prevPropsRef = useRef({ moduleId: moduleData.moduleId, initialLessonId });
  const persistedModuleIdRef = useRef(moduleData.moduleId);

  // Sync/reset internal state when moduleData.moduleId or initialLessonId changes while mounted
  useEffect(() => {
    if (
      prevPropsRef.current.moduleId === moduleData.moduleId &&
      prevPropsRef.current.initialLessonId === initialLessonId
    ) {
      return;
    }
    prevPropsRef.current = { moduleId: moduleData.moduleId, initialLessonId };
    const nextState = resolveInitialSessionState(moduleData, initialLessonId);
    setActiveLessonId(nextState.activeLessonId);
    setIsQuizMode(nextState.isQuizMode);
    setCurrentScreenIdx(nextState.currentScreenIdx);
    setQuizIdx(nextState.quizIdx);
    setSelectedQuizOption(nextState.selectedQuizOption);
    setQuizScore(nextState.quizScore);
    setQuizFinished(nextState.quizFinished);
    setQuestionShuffles(nextState.questionShuffles);
    setZeroEmotion('idle');
    setZeroComment(null);
  }, [moduleData, initialLessonId]);

  // Sync state to localStorage / Telegram CloudStorage on every change
  useEffect(() => {
    // Skip writing stale state on the render where moduleData.moduleId just switched
    if (persistedModuleIdRef.current !== moduleData.moduleId) {
      persistedModuleIdRef.current = moduleData.moduleId;
      return;
    }
    try {
      const payload = {
        activeLessonId,
        isQuizMode,
        currentScreenIdx,
        quizIdx,
        quizScore,
        selectedQuizOption,
        quizFinished,
        questionShuffles,
        savedAt: Date.now()
      };
      setStorageItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    moduleData.moduleId,
    storageKey,
    activeLessonId,
    isQuizMode,
    currentScreenIdx,
    quizIdx,
    quizScore,
    selectedQuizOption,
    quizFinished,
    questionShuffles
  ]);

  // Current lesson object
  const currentLesson: CurriculumLesson =
    moduleData.lessons.find((l) => l.lessonId === activeLessonId) || moduleData.lessons[0];

  const totalTheoryScreens = currentLesson.screens.length;
  const hasMediaSim = Boolean(currentLesson.mediaSpec);
  const hasInteractive = Boolean(currentLesson.interactive);

  // Total steps in this lesson:
  // 0 .. totalTheoryScreens - 1: Theory screens
  // totalTheoryScreens (if hasMediaSim): Media Simulation briefing screen
  // totalTheoryScreens + (hasMediaSim ? 1 : 0) (if hasInteractive): Interactive Lab
  // maxStep: Lesson Summary / Complete Screen
  const maxStep = totalTheoryScreens + (hasMediaSim ? 1 : 0) + (hasInteractive ? 1 : 0);
  const clampedScreenIdx = Math.min(Math.max(0, currentScreenIdx), maxStep);

  const isTheoryScreen = clampedScreenIdx < totalTheoryScreens;
  const isMediaSimScreen = hasMediaSim && clampedScreenIdx === totalTheoryScreens;
  const isInteractiveScreen = hasInteractive && clampedScreenIdx === (totalTheoryScreens + (hasMediaSim ? 1 : 0));
  const isLessonCompleteScreen = clampedScreenIdx === maxStep;

  // Scroll to top when changing screens or questions
  useEffect(() => {
    if (containerRef.current && typeof containerRef.current.scrollIntoView === 'function') {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentScreenIdx, quizIdx, activeLessonId, isQuizMode]);

  // Handle zero reaction from interactive components
  const handleZeroReact = (
    emotion: 'grinning' | 'angry' | 'talking',
    comment: string
  ) => {
    setZeroEmotion(emotion);
    setZeroComment(comment);
  };

  // ----------------------------------------------------
  // Lesson Navigation Handlers
  // ----------------------------------------------------
  const handleNextScreen = () => {
    sound.playBeep(1100, 0.04);
    if (currentScreenIdx < maxStep) {
      setCurrentScreenIdx((i) => i + 1);
    }
  };

  const handlePrevScreen = () => {
    sound.playBeep(900, 0.04);
    if (currentScreenIdx > 0) {
      setCurrentScreenIdx((i) => i - 1);
    }
  };

  const handleSwitchLesson = (lessonId: string) => {
    sound.playBeep(1150, 0.04);
    setIsQuizMode(false);
    setActiveLessonId(lessonId);
    setCurrentScreenIdx(0);
    setZeroEmotion('idle');
    setZeroComment(null);
  };

  const handleStartExam = () => {
    sound.playBeep(1200, 0.05);
    setIsQuizMode(true);
    if (quizFinished) {
      setQuizIdx(0);
      setSelectedQuizOption(null);
      setQuizScore(0);
      setQuizFinished(false);
      setQuestionShuffles(generateQuestionShuffles(moduleData.quiz.length));
    }
    setZeroEmotion('talking');
    setZeroComment(
      `Финальный экзамен модуля! ${moduleData.quiz.length} вопросов без права на ошибку. Проверь свое понимание ключевых концепций кибербезопасности.`
    );
  };

  const handleFinishLesson = () => {
    sound.playSuccess();
    completeNode(currentLesson.lessonId, 75);

    // Find next lesson index
    const currentIdx = moduleData.lessons.findIndex((l) => l.lessonId === currentLesson.lessonId);
    if (currentIdx + 1 < moduleData.lessons.length) {
      // Go to next lesson
      const nextLesson = moduleData.lessons[currentIdx + 1];
      setActiveLessonId(nextLesson.lessonId);
      setCurrentScreenIdx(0);
      setZeroEmotion('grinning');
      setZeroComment(`Урок ${currentLesson.title.split('.')[0]} завершён (+75 XP)! Переходим к следующему.`);
    } else {
      // All 4 lessons done -> prompt exam!
      handleStartExam();
    }
  };

  // ----------------------------------------------------
  // Quiz Question Submission with Shuffled Options
  // ----------------------------------------------------
  const safeQuizIdx = Math.min(quizIdx, Math.max(0, moduleData.quiz.length - 1));
  const currentQuizQ: QuizQuestion = moduleData.quiz[safeQuizIdx];
  const currentShuffle = questionShuffles[safeQuizIdx] || [0, 1, 2, 3];

  const handleSelectQuizOption = (btnIdx: number) => {
    if (selectedQuizOption !== null) return; // Block repeat clicks!
    setSelectedQuizOption(btnIdx);

    const originalOptionIdx = currentShuffle[btnIdx];
    const isCorrect = originalOptionIdx === currentQuizQ.correctIndex;
    recordQuizAttempt(currentQuizQ.topicTags || ['cybersecurity-fundamentals'], isCorrect);

    if (isCorrect) {
      sound.playSuccess();
      setQuizScore((s) => s + 1);
      setZeroEmotion('grinning');
      setZeroComment('Абсолютно верно! Ответ принят.');
    } else {
      sound.playError();
      setZeroEmotion('angry');
      setZeroComment('Ошибка в протоколе! Смотри правильный ответ и подробный разбор ниже.');
    }
  };

  const handleNextQuizQuestion = () => {
    sound.playBeep(1100, 0.04);
    if (quizIdx + 1 < moduleData.quiz.length) {
      setQuizIdx((i) => i + 1);
      setSelectedQuizOption(null);
    } else {
      // Exam finished!
      setQuizFinished(true);
      sound.playSuccess();
      const pct = Math.round((quizScore / moduleData.quiz.length) * 100);

      if (pct >= 75) {
        completeNode(moduleData.moduleId, moduleData.examXp ?? 250);
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }
  };

  const handleRestartQuiz = () => {
    sound.playBeep(950, 0.04);
    setQuizIdx(0);
    setSelectedQuizOption(null);
    setQuizScore(0);
    setQuizFinished(false);
    setQuestionShuffles(generateQuestionShuffles(moduleData.quiz.length));
    setZeroEmotion('idle');
  };

  // Helper to format bold markdown text
  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={index} className="text-[#00ff66] font-bold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  // ====================================================
  // 1. FINAL EXAM RESULTS SCREEN
  // ====================================================
  if (isQuizMode && quizFinished) {
    const percentage = Math.round((quizScore / moduleData.quiz.length) * 100);
    const passed = percentage >= 75;

    return (
      <div ref={containerRef} className="max-w-xl mx-auto space-y-5 pb-16">
        <ConstructZero emotion={passed ? 'grinning' : 'glitch'} />

        <div className="border border-[#00ff66]/40 bg-[#020a04] p-5 rounded-lg space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#00ff66]/10 border border-[#00ff66] flex items-center justify-center">
            <Award className="w-8 h-8 text-[#00ff66]" />
          </div>

          <div>
            <span className="text-[10px] font-mono tracking-widest text-[#00ff66] uppercase block">
              // РЕЗУЛЬТАТЫ ЭКЗАМЕНА МОДУЛЯ {moduleData.moduleNumber}
            </span>
            <h2 className="text-lg font-bold text-[#caffd8] uppercase tracking-wider mt-1">
              {moduleData.title}
            </h2>
          </div>

          {/* Score Box */}
          <div className="p-4 bg-black/70 border border-white/10 rounded-lg space-y-2">
            <div className="text-3xl font-mono font-bold text-[#00ff66]">
              {quizScore} <span className="text-sm text-gray-500">/ {moduleData.quiz.length}</span>
            </div>
            <div className="text-xs font-mono text-gray-400">
              ИТОГОВЫЙ РЕЗУЛЬТАТ: <span className="font-bold text-[#caffd8]">{percentage}%</span>
            </div>
            <div className="text-xs font-mono">
              СТАТУС:{' '}
              {passed ? (
                <span className="text-[#00ff66] font-bold">
                  МОДУЛЬ УСПЕШНО ОСВОЕН (+{moduleData.examXp ?? 250} XP)
                </span>
              ) : (
                <span className="text-[#ff3366] font-bold">ТРЕБУЕТСЯ ПОВТОРЕНИЕ (НУЖНО 75%)</span>
              )}
            </div>
          </div>

          <p className="text-xs text-gray-300 leading-relaxed font-sans">
            {passed
              ? (moduleData.completionMessage || 'Поздравляем! Модуль успешно освоен.')
              : 'Не расстраивайся, оператор! Кибербезопасность требует предельной точности в формулировках. Пройди уроки ещё раз и повтори экзамен.'}
          </p>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="flex-1 py-2.5 px-3 rounded border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ПОВТОРИТЬ ЭКЗАМЕН
            </button>
            <button
              type="button"
              onClick={onBackToRoadmap}
              className="flex-1 py-2.5 px-3 rounded bg-[#00ff66] text-black text-xs font-bold hover:bg-[#caffd8] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
            >
              В РОАДМАП
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ====================================================
  // 2. FINAL EXAM: QUESTION-BY-QUESTION SCREEN
  // ====================================================
  if (isQuizMode) {
    const isAnswered = selectedQuizOption !== null;
    const isCurrentCorrect =
      selectedQuizOption !== null && currentShuffle[selectedQuizOption] === currentQuizQ.correctIndex;
    const quizProgress = Math.round(((quizIdx + 1) / moduleData.quiz.length) * 100);

    return (
      <div ref={containerRef} className="max-w-xl mx-auto space-y-4 pb-16">
        {/* Back and Header Bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIsQuizMode(false)}
            className="text-xs text-[#00ff66]/70 hover:text-[#00ff66] flex items-center gap-1 font-mono cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> К УРОКАМ МОДУЛЯ
          </button>
          <span className="text-[11px] font-mono text-[#00ff66] bg-[#00ff66]/10 px-2 py-0.5 rounded border border-[#00ff66]/30 font-bold">
            ВОПРОС {quizIdx + 1} ИЗ {moduleData.quiz.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-black/60 border border-white/10 h-1.5 rounded overflow-hidden">
          <div
            className="bg-[#00ff66] h-full transition-all duration-300 shadow-[0_0_8px_#00ff66]"
            style={{ width: `${quizProgress}%` }}
          ></div>
        </div>

        {/* Construct ZERO companion */}
        <ConstructZero
          customMessage={zeroComment || undefined}
          emotion={zeroEmotion}
        />

        {/* Question Card */}
        <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 sm:p-5 rounded-lg space-y-4">
          <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
            // ЭКЗАМЕНАЦИОННЫЙ ВОПРОС // {currentQuizQ.id}
          </div>

          <h3 className="text-sm sm:text-base font-bold text-[#caffd8] leading-relaxed font-sans">
            {currentQuizQ.question}
          </h3>

          {/* 4 Shuffled Option Buttons (Locked after click) */}
          <div className="space-y-2 pt-1">
            {currentShuffle.map((origIdx, btnIdx) => {
              const opt = currentQuizQ.options[origIdx];
              const isSelected = selectedQuizOption === btnIdx;
              const isCorrectTarget = origIdx === currentQuizQ.correctIndex;

              let btnClass = 'bg-[#031508] border-white/10 text-gray-200 hover:border-[#00ff66]/50 hover:bg-[#00ff66]/5';

              if (isAnswered) {
                if (isCorrectTarget) {
                  btnClass = 'bg-[#00ff66]/20 border-[#00ff66] text-[#00ff66] font-bold shadow-[0_0_10px_rgba(0,255,102,0.2)]';
                } else if (isSelected) {
                  btnClass = 'bg-[#ff3366]/20 border-[#ff3366] text-[#ff3366] font-bold';
                } else {
                  btnClass = 'opacity-40 border-gray-800 text-gray-500 cursor-not-allowed';
                }
              }

              return (
                <button
                  key={btnIdx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectQuizOption(btnIdx)}
                  className={`w-full p-3 rounded border text-left text-xs leading-relaxed transition-all flex items-start justify-between cursor-pointer min-h-[46px] ${btnClass}`}
                >
                  <div className="flex items-start gap-2 pr-2">
                    <span className="font-mono text-gray-400 font-bold">{btnIdx + 1}.</span>
                    <span className="font-sans">{opt}</span>
                  </div>
                  {isAnswered && isCorrectTarget && (
                    <CheckCircle2 className="w-4 h-4 text-[#00ff66] flex-shrink-0 mt-0.5" />
                  )}
                  {isAnswered && isSelected && !isCorrectTarget && (
                    <XCircle className="w-4 h-4 text-[#ff3366] flex-shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Box (Instant reveal after answer) */}
          {isAnswered && (
            <div
              className={`p-3.5 rounded border text-xs leading-relaxed space-y-1.5 transition-all ${
                isCurrentCorrect
                  ? 'bg-[#00ff66]/10 border-[#00ff66]/40 text-[#caffd8]'
                  : 'bg-[#ff3366]/10 border-[#ff3366]/40 text-[#ffd0d8]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>РАЗБОР И МЕТОДИЧЕСКОЕ ПОЯСНЕНИЕ:</span>
              </div>
              <p className="font-sans text-xs">{currentQuizQ.explanation}</p>
            </div>
          )}

          {/* Next Button */}
          {isAnswered && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNextQuizQuestion}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#00ff66] text-black font-bold px-5 py-2.5 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
              >
                {quizIdx + 1 < moduleData.quiz.length ? 'СЛЕДУЮЩИЙ ВОПРОС' : 'ПОСМОТРЕТЬ РЕЗУЛЬТАТЫ'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ====================================================
  // 3. LESSON SCREEN-BY-SCREEN PLAYER
  // ====================================================
  // Active theory screen
  const activeScreen: CurriculumScreen | undefined = currentLesson.screens[clampedScreenIdx];

  // Screen progress
  const screenProgress = Math.round(
    ((clampedScreenIdx + 1) / (maxStep + 1)) * 100
  );

  return (
    <div ref={containerRef} className="max-w-xl mx-auto space-y-4 pb-16">
      {/* Top Breadcrumb & Navigation Header */}
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={onBackToRoadmap}
          className="text-[#00ff66]/70 hover:text-[#00ff66] flex items-center gap-1 font-mono cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> РОАДМАП
        </button>

        <span className="text-[11px] font-mono text-[#00ff66] bg-[#00ff66]/10 px-2 py-0.5 rounded border border-[#00ff66]/30 font-bold truncate max-w-[200px]">
          {isLessonCompleteScreen
            ? 'УРОК ЗАВЕРШЁН'
            : isInteractiveScreen
            ? 'ИНТЕРАКТИВНАЯ ЛАБА'
            : isMediaSimScreen
            ? 'ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ'
            : `ЭКРАН ${clampedScreenIdx + 1} ИЗ ${totalTheoryScreens}`}
        </span>
      </div>

      {/* Lesson Switcher Tabs (Compact mobile horizontal scroll) */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none select-none">
        {moduleData.lessons.map((lesson) => {
          const isActive = lesson.lessonId === activeLessonId;
          const isDone = user.completedNodes.includes(lesson.lessonId);

          return (
            <button
              key={lesson.lessonId}
              type="button"
              onClick={() => handleSwitchLesson(lesson.lessonId)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-mono font-bold whitespace-nowrap transition-all border flex-shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#00ff66]/20 border-[#00ff66] text-[#00ff66] shadow-[0_0_8px_rgba(0,255,102,0.2)]'
                  : isDone
                  ? 'bg-[#00170a] border-[#00ff66]/30 text-[#00ff66]'
                  : 'bg-black/60 border-white/10 text-gray-400 hover:text-gray-200'
              }`}
            >
              {isDone && <CheckCircle2 className="w-3 h-3 text-[#00ff66]" />}
              <span>{lesson.title.split('.')[0]}</span>
            </button>
          );
        })}

        {/* Final Exam Tab */}
        <button
          type="button"
          onClick={handleStartExam}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-mono font-bold whitespace-nowrap transition-all border border-[#00e5ff]/30 bg-[#001720] text-[#00e5ff] hover:bg-[#00e5ff]/20 flex-shrink-0 cursor-pointer"
        >
          <Award className="w-3 h-3" />
          <span>ЭКЗАМЕН ({moduleData.quiz.length} В.)</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-black/60 border border-white/10 h-1.5 rounded overflow-hidden">
        <div
          className="bg-[#00ff66] h-full transition-all duration-300 shadow-[0_0_8px_#00ff66]"
          style={{ width: `${screenProgress}%` }}
        ></div>
      </div>

      {/* Construct ZERO Companion */}
      <ConstructZero
        customMessage={zeroComment || undefined}
        emotion={zeroEmotion}
      />

      {/* SCREEN TYPE A: THEORY SCREEN */}
      {isTheoryScreen && activeScreen && (
        <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 sm:p-5 rounded-lg space-y-4">
          {/* Header */}
          <div className="border-b border-[#00ff66]/20 pb-2.5">
            <span className="text-[10px] font-mono text-[#00ff66] uppercase tracking-widest block mb-0.5">
              // {currentLesson.title}
            </span>
            <h2 className="text-sm sm:text-base font-bold text-[#caffd8] leading-tight font-sans">
              {activeScreen.title}
            </h2>
          </div>

          {/* Content (verbatim) */}
          <div className="text-xs sm:text-sm text-gray-200 leading-relaxed font-sans whitespace-pre-line">
            {renderFormattedText(activeScreen.content)}
          </div>

          {/* Bullets List (rendered as clean mobile cyber-cards) */}
          {activeScreen.bullets && activeScreen.bullets.length > 0 && (
            <div className="space-y-2 pt-1">
              {activeScreen.bullets.map((bullet, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded bg-black/70 border border-white/[0.08] text-xs text-gray-300 leading-relaxed font-sans flex items-start gap-2"
                >
                  <span className="text-[#00ff66] font-mono font-bold flex-shrink-0 mt-0.5">
                    {'[>]'}
                  </span>
                  <div>{renderFormattedText(bullet)}</div>
                </div>
              ))}
            </div>
          )}

          {/* CIA Triad Cards (Lesson 1.3 Screen 2) */}
          {activeScreen.ciaTriadCards && (
            <CiaTriadCards
              cards={activeScreen.ciaTriadCards}
              callout={activeScreen.callout}
            />
          )}

          {/* Media Spec Briefing Box (if present on lesson) */}
          {currentLesson.mediaSpec && clampedScreenIdx === 0 && (
            <div className="border border-[#00ff66]/20 bg-black/70 p-3 rounded text-xs space-y-2 mt-3">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#00ff66] border-b border-[#00ff66]/20 pb-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <Tv className="w-3.5 h-3.5" />
                  <span>КИБЕР-БРИФИНГ ОПЕРАТОРА</span>
                </div>
                <span>{currentLesson.mediaSpec.durationSec} СЕК.</span>
              </div>
              <p className="text-gray-400 italic text-[11px] leading-relaxed">
                «{currentLesson.mediaSpec.voiceoverText}»
              </p>
            </div>
          )}

          {/* Screen Navigation Bottom Bar */}
          <div className="flex items-center justify-between pt-3 border-t border-[#00ff66]/20">
            <button
              type="button"
              disabled={clampedScreenIdx === 0}
              onClick={handlePrevScreen}
              className="flex items-center gap-1 text-xs font-mono text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>НАЗАД</span>
            </button>

            <button
              type="button"
              onClick={handleNextScreen}
              className="flex items-center gap-2 bg-[#00ff66] text-black font-bold px-4 py-2 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.3)]"
            >
              <span>
                {clampedScreenIdx + 1 < totalTheoryScreens
                  ? 'ДАЛЕЕ'
                  : hasMediaSim
                  ? 'К СИМУЛЯЦИИ'
                  : hasInteractive
                  ? 'К ЛАБЕ'
                  : 'ЗАВЕРШИТЬ'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* SCREEN TYPE B: MEDIA SIMULATION BRIEFING SCREEN */}
      {isMediaSimScreen && currentLesson.mediaSpec && (
        <MediaSimCard
          mediaSpec={currentLesson.mediaSpec}
          lessonTitle={currentLesson.title}
          onPrev={handlePrevScreen}
          onNext={handleNextScreen}
          nextLabel={hasInteractive ? 'ПЕРЕЙТИ К ПРАКТИКУМУ' : 'ЗАВЕРШИТЬ УРОК'}
        />
      )}

      {/* SCREEN TYPE C: INTERACTIVE LAB SCREEN */}
      {isInteractiveScreen && currentLesson.interactive && (
        <div className="space-y-4">
          {currentLesson.interactive.type === 'role_matcher' && (
            <RoleMatcherLab
              interactive={currentLesson.interactive}
              onComplete={handleNextScreen}
              onZeroReact={handleZeroReact}
            />
          )}

          {currentLesson.interactive.type === 'practical_lab' && (
            <PracticalLab
              interactive={currentLesson.interactive}
              onComplete={handleNextScreen}
              onZeroReact={handleZeroReact}
            />
          )}

          {currentLesson.interactive.type === 'incident_triage' && (
            <IncidentTriageLab
              interactive={currentLesson.interactive}
              onComplete={handleNextScreen}
              onZeroReact={handleZeroReact}
            />
          )}

          {currentLesson.interactive.type === 'cli_builder' && (
            <CliBuilderLab
              interactive={currentLesson.interactive}
              onComplete={handleNextScreen}
              onZeroReact={handleZeroReact}
            />
          )}

          {currentLesson.interactive.type === 'log_inspector' && (
            <LogInspectorLab
              interactive={currentLesson.interactive}
              onComplete={handleNextScreen}
              onZeroReact={handleZeroReact}
            />
          )}

          {currentLesson.interactive.type === 'vector_triage' && (
            <VectorTriageLab
              interactive={currentLesson.interactive}
              onComplete={handleNextScreen}
              onZeroReact={handleZeroReact}
            />
          )}

          {/* Back button from interactive */}
          <div className="flex justify-start">
            <button
              type="button"
              onClick={handlePrevScreen}
              className="flex items-center gap-1 text-xs font-mono text-gray-400 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ВЕРНУТЬСЯ К ТЕОРИИ</span>
            </button>
          </div>
        </div>
      )}

      {/* SCREEN TYPE C: LESSON COMPLETED SUMMARY */}
      {isLessonCompleteScreen && (
        <div className="border border-[#00ff66]/40 bg-[#020a04] p-5 rounded-lg space-y-4 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#00ff66]/10 border border-[#00ff66] flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[#00ff66]" />
          </div>

          <div>
            <span className="text-[10px] font-mono tracking-widest text-[#00ff66] uppercase block">
              // УРОК УСПЕШНО ОСВОЕН
            </span>
            <h3 className="text-base font-bold text-[#caffd8] uppercase tracking-wider mt-1">
              {currentLesson.title}
            </h3>
          </div>

          <div className="p-3 bg-black/60 border border-[#00ff66]/20 rounded text-xs text-gray-300 leading-relaxed font-sans">
            Ты изучил все экраны теории и закрыл интерактивные кейсы. Урок отмечен в профиле игрока, начислено <strong className="text-[#00ff66]">+75 XP</strong>.
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCurrentScreenIdx(0)}
              className="py-2.5 px-4 rounded border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ПОВТОРИТЬ УРОК
            </button>

            <button
              type="button"
              onClick={handleFinishLesson}
              className="flex-1 py-2.5 px-4 rounded bg-[#00ff66] text-black text-xs font-bold hover:bg-[#caffd8] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
            >
              <span>СЛЕДУЮЩИЙ ШАГ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
