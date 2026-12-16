import React, { useState, useRef, useEffect } from 'react';
import type { CurriculumModule, CurriculumLesson, CurriculumScreen, QuizQuestion } from '../../types';
import { useGame } from '../../context/useGame';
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
import { trackEvent } from '../../utils/telemetry';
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
function generateQuestionShuffles(quizLength: number): number[][] {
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
  const lastTrackedStartRef = useRef<string | null>(null);
  useEffect(() => {
    const startKey = `${moduleData.moduleId}:${isQuizMode ? 'exam' : activeLessonId}`;
    if (lastTrackedStartRef.current === startKey) return;
    lastTrackedStartRef.current = startKey;
    trackEvent('lesson_start', {
      track: user.selectedTrack ?? 'core',
      sectorId: moduleData.sectorId,
      moduleNumber: moduleData.moduleNumber,
      nodeId: activeLessonId,
      mode: isQuizMode ? 'exam' : 'lesson'
    });
  }, [
    moduleData.moduleId,
    moduleData.sectorId,
    moduleData.moduleNumber,
    activeLessonId,
    isQuizMode,
    user.selectedTrack
  ]);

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

  const getLessonCode = (title: string, idx: number) =>
    title.match(/^\d+\.\d+/)?.[0] ?? `${moduleData.moduleNumber}.${idx + 1}`;

  const handleFinishLesson = () => {
    sound.playSuccess();
    completeNode(currentLesson.lessonId, 75);
    trackEvent('lesson_complete', {
      track: user.selectedTrack ?? 'core',
      sectorId: moduleData.sectorId,
      moduleNumber: moduleData.moduleNumber,
      nodeId: currentLesson.lessonId,
      mode: 'lesson',
      status: 'passed'
    });

    // Find next lesson index
    const currentIdx = moduleData.lessons.findIndex((l) => l.lessonId === currentLesson.lessonId);
    if (currentIdx + 1 < moduleData.lessons.length) {
      // Go to next lesson
      const nextLesson = moduleData.lessons[currentIdx + 1];
      setActiveLessonId(nextLesson.lessonId);
      setCurrentScreenIdx(0);
      setZeroEmotion('grinning');
      setZeroComment(`Урок ${getLessonCode(currentLesson.title, currentIdx)} завершён (+75 XP)! Переходим к следующему.`);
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
        trackEvent('lesson_complete', {
          track: user.selectedTrack ?? 'core',
          sectorId: moduleData.sectorId,
          moduleNumber: moduleData.moduleNumber,
          nodeId: moduleData.moduleId,
          mode: 'exam',
          status: 'passed',
          scorePct: pct
        });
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

  // Helper to format **bold**, `code`, and *italic* markdown text
  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*[^*\n]+?\*\*|`[^`\n]+?`|\*\S(?:[^*\n]*?\S)?\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={index} className="text-[var(--accent)] font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={index}
            className="font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--accent)]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={index} className="italic text-[var(--text-primary)]">
            {part.slice(1, -1)}
          </em>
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
        <ConstructZero
          emotion={passed ? 'proud' : 'glitch'}
          screen="lesson"
          event={passed ? 'exam_pass' : 'exam_fail'}
          compact
        />

        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded bg-[var(--accent)]/10 border border-[var(--accent)] flex items-center justify-center">
            <Award className="w-8 h-8 text-[var(--accent)]" />
          </div>

          <div>
            <span className="text-xs font-mono tracking-widest text-[var(--accent)] uppercase block">
              // РЕЗУЛЬТАТЫ ЭКЗАМЕНА МОДУЛЯ {moduleData.moduleNumber}
            </span>
            <h2 className="text-lg font-sans font-bold text-[var(--text-primary)] uppercase tracking-wider mt-1">
              {moduleData.title}
            </h2>
          </div>

          {/* Score Box */}
          <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded space-y-2">
            <div className="text-3xl font-mono font-bold text-[var(--accent)]">
              {quizScore} <span className="text-sm text-[var(--text-muted)]">/ {moduleData.quiz.length}</span>
            </div>
            <div className="text-xs font-mono text-[var(--text-secondary)]">
              ИТОГОВЫЙ РЕЗУЛЬТАТ: <span className="font-bold text-[var(--text-primary)]">{percentage}%</span>
            </div>
            <div className="text-xs font-mono text-[var(--text-secondary)]">
              СТАТУС:{' '}
              {passed ? (
                <span className="text-[var(--status-success)] font-bold">
                  МОДУЛЬ УСПЕШНО ОСВОЕН (+{moduleData.examXp ?? 250} XP)
                </span>
              ) : (
                <span className="text-[var(--status-danger)] font-bold">ТРЕБУЕТСЯ ПОВТОРЕНИЕ (НУЖНО 75%)</span>
              )}
            </div>
          </div>

          <p className="text-[15px] text-[var(--text-primary)] leading-relaxed font-sans">
            {passed
              ? (moduleData.completionMessage || 'Поздравляем! Модуль успешно освоен.')
              : 'Не расстраивайся, оператор! Кибербезопасность требует предельной точности в формулировках. Пройди уроки ещё раз и повтори экзамен.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="flex-1 min-h-[44px] py-2.5 px-3 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-mono font-bold hover:border-[var(--accent)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ПОВТОРИТЬ ЭКЗАМЕН
            </button>
            <button
              type="button"
              onClick={onBackToRoadmap}
              className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-mono font-bold hover:opacity-90 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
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
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsQuizMode(false)}
            className="min-h-[44px] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1.5 font-mono cursor-pointer rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> К УРОКАМ МОДУЛЯ
          </button>
          <span className="text-xs font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-2.5 py-1 rounded border border-[var(--border-strong)] font-bold">
            ВОПРОС {quizIdx + 1} ИЗ {moduleData.quiz.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-1.5 rounded overflow-hidden">
          <div
            className="bg-[var(--accent)] h-full transition-all duration-300 shadow-[0_0_8px_var(--accent)]"
            style={{ width: `${quizProgress}%` }}
          ></div>
        </div>

        {/* Construct ZERO companion */}
        <ConstructZero
          customMessage={zeroComment || undefined}
          emotion={zeroEmotion}
          screen="lesson"
          compact
        />

        {/* Question Card */}
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4">
          <div className="text-xs font-mono text-[var(--text-muted)] uppercase tracking-widest">
            // ЭКЗАМЕНАЦИОННЫЙ ВОПРОС // {currentQuizQ.id}
          </div>

          <h3 className="text-[15px] sm:text-base font-semibold text-[var(--text-primary)] leading-relaxed font-sans">
            {renderFormattedText(currentQuizQ.question)}
          </h3>

          {/* 4 Shuffled Option Buttons (Locked after click) */}
          <div className="space-y-2 pt-1">
            {currentShuffle.map((origIdx, btnIdx) => {
              const opt = currentQuizQ.options[origIdx];
              const isSelected = selectedQuizOption === btnIdx;
              const isCorrectTarget = origIdx === currentQuizQ.correctIndex;

              let btnClass =
                'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent)]/5';

              if (isAnswered) {
                if (isCorrectTarget) {
                  btnClass =
                    'bg-[var(--status-success)]/20 border-[var(--status-success)] text-[var(--status-success)] font-semibold';
                } else if (isSelected) {
                  btnClass =
                    'bg-[var(--status-danger)]/20 border-[var(--status-danger)] text-[var(--status-danger)] font-semibold';
                } else {
                  btnClass = 'opacity-50 border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed';
                }
              }

              return (
                <button
                  key={btnIdx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectQuizOption(btnIdx)}
                  className={`w-full p-3 rounded border text-left text-[15px] leading-relaxed transition-all flex items-start justify-between cursor-pointer min-h-[46px] ${btnClass}`}
                >
                  <div className="flex items-start gap-2.5 pr-2">
                    <span className="font-mono text-xs text-[var(--text-secondary)] font-bold mt-1">{btnIdx + 1}.</span>
                    <span className="font-sans">{renderFormattedText(opt)}</span>
                  </div>
                  {isAnswered && isCorrectTarget && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] flex-shrink-0 mt-1" />
                  )}
                  {isAnswered && isSelected && !isCorrectTarget && (
                    <XCircle className="w-4 h-4 text-[var(--status-danger)] flex-shrink-0 mt-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Box (Instant reveal after answer) */}
          {isAnswered && (
            <div
              className={`p-3.5 rounded border leading-relaxed space-y-1.5 transition-all ${
                isCurrentCorrect
                  ? 'bg-[var(--status-success)]/10 border-[var(--status-success)]/40 text-[var(--text-primary)]'
                  : 'bg-[var(--status-danger)]/10 border-[var(--status-danger)]/40 text-[var(--text-primary)]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-xs">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>РАЗБОР И МЕТОДИЧЕСКОЕ ПОЯСНЕНИЕ:</span>
              </div>
              <p className="font-sans text-[15px] leading-relaxed text-[var(--text-primary)]">
                {renderFormattedText(currentQuizQ.explanation)}
              </p>
            </div>
          )}

          {/* Next Button */}
          {isAnswered && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNextQuizQuestion}
                className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-5 py-2.5 rounded text-xs hover:opacity-90 transition-all cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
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
      <div className="flex items-center justify-between text-xs gap-2">
        <button
          type="button"
          onClick={onBackToRoadmap}
          className="min-h-[44px] px-2 text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1.5 font-mono cursor-pointer rounded"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> РОАДМАП
        </button>

        <span className="text-xs font-mono text-[var(--accent)] bg-[var(--accent)]/10 px-2.5 py-1 rounded border border-[var(--border-strong)] font-bold truncate max-w-[220px]">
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
        {moduleData.lessons.map((lesson, idx) => {
          const isActive = lesson.lessonId === activeLessonId;
          const isDone = user.completedNodes.includes(lesson.lessonId);

          return (
            <button
              key={lesson.lessonId}
              type="button"
              onClick={() => handleSwitchLesson(lesson.lessonId)}
              className={`min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded text-xs font-mono font-bold whitespace-nowrap transition-all border flex-shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent)]/20 border-[var(--accent)] text-[var(--accent)] shadow-[0_0_8px_var(--accent-glow)]'
                  : isDone
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--status-success)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)]" />}
              <span>{getLessonCode(lesson.title, idx)}</span>
            </button>
          );
        })}

        {/* Final Exam Tab */}
        <button
          type="button"
          onClick={handleStartExam}
          className="min-h-[44px] flex items-center gap-1.5 px-3 py-2 rounded text-xs font-mono font-bold whitespace-nowrap transition-all border border-[var(--status-info)]/40 bg-[var(--bg-elevated)] text-[var(--status-info)] hover:bg-[var(--status-info)]/15 flex-shrink-0 cursor-pointer"
        >
          <Award className="w-3.5 h-3.5" />
          <span>ЭКЗАМЕН ({moduleData.quiz.length} В.)</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-1.5 rounded overflow-hidden">
        <div
          className="bg-[var(--accent)] h-full transition-all duration-300 shadow-[0_0_8px_var(--accent)]"
          style={{ width: `${screenProgress}%` }}
        ></div>
      </div>

      {/* Construct ZERO Companion */}
      <ConstructZero
        customMessage={zeroComment || undefined}
        emotion={zeroEmotion}
        screen="lesson"
        compact
      />

      {/* SCREEN TYPE A: THEORY SCREEN */}
      {isTheoryScreen && activeScreen && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4">
          {/* Header */}
          <div className="border-b border-[var(--border-subtle)] pb-2.5">
            <span className="text-xs font-mono text-[var(--accent)] uppercase tracking-widest block mb-1">
              // {currentLesson.title}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug font-sans">
              {activeScreen.title}
            </h2>
          </div>

          {/* Content (verbatim) */}
          <div className="font-sans text-[15px] leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
            {renderFormattedText(activeScreen.content)}
          </div>

          {/* Bullets List (rendered as clean mobile cyber-cards) */}
          {activeScreen.bullets && activeScreen.bullets.length > 0 && (
            <div className="space-y-2 pt-1">
              {activeScreen.bullets.map((bullet, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-sans text-[15px] leading-relaxed text-[var(--text-primary)] flex items-start gap-2.5"
                >
                  <span className="text-xs text-[var(--accent)] font-mono font-bold flex-shrink-0 mt-1">
                    {'[>]'}
                  </span>
                  <div className="whitespace-pre-line">{renderFormattedText(bullet)}</div>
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
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-terminal)] p-3.5 rounded text-xs space-y-2 mt-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent)] border-b border-[var(--border-subtle)] pb-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <Tv className="w-3.5 h-3.5" />
                  <span>КИБЕР-БРИФИНГ ОПЕРАТОРА</span>
                </div>
                <span>{currentLesson.mediaSpec.durationSec} СЕК.</span>
              </div>
              <p className="text-[var(--text-secondary)] italic font-sans text-sm leading-relaxed">
                «{currentLesson.mediaSpec.voiceoverText}»
              </p>
            </div>
          )}

          {/* Screen Navigation Bottom Bar */}
          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={clampedScreenIdx === 0}
              onClick={handlePrevScreen}
              className="min-h-[44px] px-3 flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>НАЗАД</span>
            </button>

            <button
              type="button"
              onClick={handleNextScreen}
              className="min-h-[44px] flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2 rounded text-xs hover:opacity-90 transition-all cursor-pointer shadow-[0_0_8px_var(--accent-glow)]"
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
              className="min-h-[44px] px-2 flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>ВЕРНУТЬСЯ К ТЕОРИИ</span>
            </button>
          </div>
        </div>
      )}

      {/* SCREEN TYPE C: LESSON COMPLETED SUMMARY */}
      {isLessonCompleteScreen && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4 text-center">
          <div className="w-12 h-12 mx-auto rounded bg-[var(--accent)]/10 border border-[var(--accent)] flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[var(--accent)]" />
          </div>

          <div>
            <span className="text-xs font-mono tracking-widest text-[var(--accent)] uppercase block">
              // УРОК УСПЕШНО ОСВОЕН
            </span>
            <h3 className="text-base font-sans font-bold text-[var(--text-primary)] uppercase tracking-wider mt-1">
              {currentLesson.title}
            </h3>
          </div>

          <div className="p-3.5 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-[15px] text-[var(--text-primary)] leading-relaxed font-sans">
            Ты изучил все экраны теории и закрыл интерактивные кейсы. Урок отмечен в профиле игрока, начислено <strong className="text-[var(--accent)] font-semibold">+75 XP</strong>.
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCurrentScreenIdx(0)}
              className="min-h-[44px] py-2.5 px-4 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs font-mono font-bold hover:border-[var(--accent)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ПОВТОРИТЬ УРОК
            </button>

            <button
              type="button"
              onClick={handleFinishLesson}
              className="flex-1 min-h-[44px] py-2.5 px-4 rounded bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-mono font-bold hover:opacity-90 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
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
