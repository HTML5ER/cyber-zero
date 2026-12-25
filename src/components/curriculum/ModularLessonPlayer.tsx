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
import { HttpInspectLab } from './HttpInspectLab';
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
  ExternalLink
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
      `Финальный экзамен модуля: ${moduleData.quiz.length} вопросов. Проверь понимание ключевых концепций кибербезопасности.`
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
      setZeroComment(`Урок ${getLessonCode(currentLesson.title, currentIdx)} завершён (+75 XP). Переходим к следующему.`);
    } else {
      // All 4 lessons done -> prompt exam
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
    if (selectedQuizOption !== null) return; // Block repeat clicks
    setSelectedQuizOption(btnIdx);

    const originalOptionIdx = currentShuffle[btnIdx];
    const isCorrect = originalOptionIdx === currentQuizQ.correctIndex;
    recordQuizAttempt(currentQuizQ.topicTags || ['cybersecurity-fundamentals'], isCorrect);

    if (isCorrect) {
      sound.playSuccess();
      setQuizScore((s) => s + 1);
      setZeroEmotion('grinning');
      setZeroComment('Верно. Ответ принят.');
    } else {
      sound.playError();
      setZeroEmotion('angry');
      setZeroComment('Неточный ответ. Разбери правильный вариант и пояснение ниже.');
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
          <strong key={index} className="text-[var(--text-primary)] font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={index}
            className="font-mono text-[0.9em] px-1 py-0.5 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--accent)]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={index} className="not-italic font-medium text-[var(--text-primary)]">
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
      <div ref={containerRef} className="max-w-4xl mx-auto space-y-6 pb-8 scroll-mt-20">
        <ConstructZero
          emotion={passed ? 'proud' : 'glitch'}
          screen="lesson"
          event={passed ? 'exam_pass' : 'exam_fail'}
          compact
        />

        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 rounded-2xl space-y-6 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center">
            <Award
              className={`w-5 h-5 ${passed ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'}`}
              strokeWidth={1.5}
            />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums block">
              Результаты экзамена модуля {moduleData.moduleNumber}
            </span>
            <h2 className="text-xl font-medium text-[var(--text-primary)] leading-snug">
              {moduleData.title}
            </h2>
          </div>

          {/* Score Box */}
          <div className="p-5 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-2 max-w-md mx-auto">
            <div className="text-3xl font-mono font-medium tabular-nums text-[var(--text-primary)]">
              {quizScore}{' '}
              <span className="text-sm text-[var(--text-muted)]">/ {moduleData.quiz.length}</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              Итоговый результат:{' '}
              <span className="font-medium text-[var(--text-primary)]">{percentage}%</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              Статус:{' '}
              {passed ? (
                <span className="text-[var(--status-success)] font-medium">
                  Модуль успешно освоен (+{moduleData.examXp ?? 250} XP)
                </span>
              ) : (
                <span className="text-[var(--status-danger)] font-medium">
                  Требуется повторение (нужно 75%)
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-lg mx-auto">
            {passed
              ? (moduleData.completionMessage || 'Модуль успешно освоен. Результаты сохранены в профиле.')
              : 'Для сдачи экзамена требуется точность не ниже 75%. Повторите материалы уроков и пройдите экзамен ещё раз.'}
          </p>

          {passed && moduleData.externalLab && (
            <div className="text-left p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] space-y-2 max-w-lg mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[var(--accent)]">
                  Внешний полигон · {moduleData.externalLab.platform}
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Бесплатная практика
                </span>
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {moduleData.externalLab.title}
              </p>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {moduleData.externalLab.objective}
              </p>
              <a
                href={moduleData.externalLab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                <span>Открыть полигон {moduleData.externalLab.platform}</span>
                <ExternalLink className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              </a>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md mx-auto">
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="flex-1 min-h-[44px] py-2 px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-medium hover:bg-[var(--bg-base)] transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Повторить экзамен</span>
            </button>
            <button
              type="button"
              onClick={onBackToRoadmap}
              className="flex-1 min-h-[44px] py-2 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <span>В роадмап</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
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
      <div ref={containerRef} className="max-w-4xl mx-auto space-y-6 pb-8 scroll-mt-20">
        {/* Back and Header Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setIsQuizMode(false)}
            className="min-h-[44px] px-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2 font-medium transition-colors cursor-pointer rounded-lg hover:bg-[var(--bg-elevated)]"
          >
            <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            <span>К урокам модуля</span>
          </button>
          <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-elevated)] px-3 py-1 rounded-md border border-[var(--border-subtle)] font-medium">
            Вопрос {quizIdx + 1} из {moduleData.quiz.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-1 rounded-full overflow-hidden">
          <div
            className="bg-[var(--accent)] h-full transition-[width] duration-300"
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
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-5">
          <div className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
            Экзаменационный вопрос · {currentQuizQ.id}
          </div>

          <h3 className="text-base sm:text-lg font-medium text-[var(--text-primary)] leading-relaxed">
            {renderFormattedText(currentQuizQ.question)}
          </h3>

          {/* 4 Shuffled Option Buttons (Locked after click) */}
          <div className="space-y-2">
            {currentShuffle.map((origIdx, btnIdx) => {
              const opt = currentQuizQ.options[origIdx];
              const isSelected = selectedQuizOption === btnIdx;
              const isCorrectTarget = origIdx === currentQuizQ.correctIndex;

              let btnClass =
                'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]';

              if (isAnswered) {
                if (isCorrectTarget) {
                  btnClass =
                    'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] text-[var(--text-primary)] font-medium';
                } else if (isSelected) {
                  btnClass =
                    'bg-[var(--bg-elevated)] border-[var(--status-danger)]/50 border-l-2 border-l-[var(--status-danger)] text-[var(--status-danger)] font-medium';
                } else {
                  btnClass =
                    'bg-[var(--bg-base)] opacity-50 border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed';
                }
              }

              return (
                <button
                  key={btnIdx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectQuizOption(btnIdx)}
                  className={`w-full p-3 rounded-lg border text-left text-sm leading-relaxed transition-colors flex items-start justify-between gap-3 cursor-pointer min-h-[44px] active:scale-[0.98] ${btnClass}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums mt-0.5 shrink-0">
                      {btnIdx + 1}.
                    </span>
                    <span>{renderFormattedText(opt)}</span>
                  </div>
                  {isAnswered && isCorrectTarget && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" strokeWidth={1.5} />
                  )}
                  {isAnswered && isSelected && !isCorrectTarget && (
                    <XCircle className="w-4 h-4 text-[var(--status-danger)] shrink-0 mt-0.5" strokeWidth={1.5} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Box (Instant reveal after answer) */}
          {isAnswered && (
            <div
              className={`p-4 rounded-xl border border-[var(--border-subtle)] border-l-2 bg-[var(--bg-elevated)] leading-relaxed space-y-2 ${
                isCurrentCorrect
                  ? 'border-l-[var(--status-success)]'
                  : 'border-l-[var(--status-danger)]'
              }`}
            >
              <div className="flex items-center gap-2 font-medium text-xs text-[var(--text-secondary)]">
                <HelpCircle className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                <span>Разбор и методическое пояснение</span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-primary)]">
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
                className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>
                  {quizIdx + 1 < moduleData.quiz.length ? 'Следующий вопрос' : 'Посмотреть результаты'}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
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
    <div ref={containerRef} className="max-w-4xl mx-auto space-y-6 pb-8 scroll-mt-20">
      {/* Top Breadcrumb & Navigation Header */}
      <div className="flex items-center justify-between text-xs gap-3">
        <button
          type="button"
          onClick={onBackToRoadmap}
          className="min-h-[44px] px-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2 font-medium transition-colors cursor-pointer rounded-lg hover:bg-[var(--bg-elevated)]"
        >
          <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Роадмап</span>
        </button>

        <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-elevated)] px-3 py-1 rounded-md border border-[var(--border-subtle)] font-medium truncate max-w-[240px]">
          {isLessonCompleteScreen
            ? 'Урок завершён'
            : isInteractiveScreen
            ? 'Интерактивная лаба'
            : isMediaSimScreen
            ? 'Тактическая симуляция'
            : `Экран ${clampedScreenIdx + 1} из ${totalTheoryScreens}`}
        </span>
      </div>

      {/* Lesson Switcher Tabs (Compact horizontal scroll) */}
      <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none select-none">
        {moduleData.lessons.map((lesson, idx) => {
          const isActive = lesson.lessonId === activeLessonId;
          const isDone = user.completedNodes.includes(lesson.lessonId);

          return (
            <button
              key={lesson.lessonId}
              type="button"
              onClick={() => handleSwitchLesson(lesson.lessonId)}
              className={`min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono tabular-nums font-medium whitespace-nowrap transition-colors border shrink-0 cursor-pointer active:scale-[0.98] ${
                isActive
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-b-2 border-b-[var(--accent)] text-[var(--text-primary)]'
                  : isDone
                  ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--status-success)] hover:border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {isDone && (
                <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
              )}
              <span>{getLessonCode(lesson.title, idx)}</span>
            </button>
          );
        })}

        {/* Final Exam Tab */}
        <button
          type="button"
          onClick={handleStartExam}
          className="min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono tabular-nums font-medium whitespace-nowrap transition-colors border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shrink-0 cursor-pointer active:scale-[0.98]"
        >
          <Award className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          <span>Экзамен ({moduleData.quiz.length} в.)</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-1 rounded-full overflow-hidden">
        <div
          className="bg-[var(--accent)] h-full transition-[width] duration-300"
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
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-5">
          {/* Header */}
          <div className="border-b border-[var(--border-subtle)] pb-4 space-y-1">
            <span className="text-xs font-mono text-[var(--accent)] block">
              {currentLesson.title}
            </span>
            <h2 className="text-xl font-medium text-[var(--text-primary)] leading-snug">
              {activeScreen.title}
            </h2>
          </div>

          {/* Content (verbatim) */}
          <div className="text-[15px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-line max-w-3xl">
            {renderFormattedText(activeScreen.content)}
          </div>

          {/* Bullets List */}
          {activeScreen.bullets && activeScreen.bullets.length > 0 && (
            <div className="space-y-3 pt-1">
              {activeScreen.bullets.map((bullet, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[15px] leading-relaxed text-[var(--text-primary)] flex items-start gap-3"
                >
                  <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums shrink-0 mt-1">
                    {String(idx + 1).padStart(2, '0')}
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
            <div className="border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-terminal)] p-4 rounded-xl text-xs space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)] border-b border-[var(--border-subtle)] pb-2">
                <div className="flex items-center gap-2 font-medium text-[var(--text-primary)] font-sans">
                  <Tv className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                  <span>Брифинг оператора</span>
                </div>
                <span className="tabular-nums text-[var(--text-muted)]">{currentLesson.mediaSpec.durationSec} сек</span>
              </div>
              <p className="text-[var(--text-secondary)] font-sans text-sm leading-relaxed">
                «{currentLesson.mediaSpec.voiceoverText}»
              </p>
            </div>
          )}

          {/* Screen Navigation Bottom Bar */}
          <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)] gap-3">
            <button
              type="button"
              disabled={clampedScreenIdx === 0}
              onClick={handlePrevScreen}
              className="min-h-[44px] px-4 flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer rounded-lg hover:bg-[var(--bg-elevated)]"
            >
              <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Назад</span>
            </button>

            <button
              type="button"
              onClick={handleNextScreen}
              className="min-h-[44px] flex items-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>
                {clampedScreenIdx + 1 < totalTheoryScreens
                  ? 'Далее'
                  : hasMediaSim
                  ? 'К симуляции'
                  : hasInteractive
                  ? 'К лабе'
                  : 'Завершить'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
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
          nextLabel={hasInteractive ? 'Перейти к практикуму' : 'Завершить урок'}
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

          {currentLesson.interactive.type === 'http_inspect' && (
            <HttpInspectLab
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
              className="min-h-[44px] px-3 flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer rounded-lg hover:bg-[var(--bg-elevated)]"
            >
              <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Вернуться к теории</span>
            </button>
          </div>
        </div>
      )}

      {/* SCREEN TYPE D: LESSON COMPLETED SUMMARY */}
      {isLessonCompleteScreen && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 rounded-2xl space-y-5 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" strokeWidth={1.5} />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-mono text-[var(--status-success)] block">
              Урок успешно освоен
            </span>
            <h3 className="text-lg font-medium text-[var(--text-primary)] leading-snug">
              {currentLesson.title}
            </h3>
          </div>

          <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl text-sm text-[var(--text-secondary)] leading-relaxed max-w-lg mx-auto">
            Все экраны теории и практические задания пройдены. Урок отмечен в профиле, начислено{' '}
            <strong className="text-[var(--text-primary)] font-mono tabular-nums font-medium">+75 XP</strong>.
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setCurrentScreenIdx(0)}
              className="min-h-[44px] py-2 px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] text-sm font-medium hover:bg-[var(--bg-base)] transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Повторить урок</span>
            </button>

            <button
              type="button"
              onClick={handleFinishLesson}
              className="flex-1 min-h-[44px] py-2 px-5 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <span>Следующий шаг</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
