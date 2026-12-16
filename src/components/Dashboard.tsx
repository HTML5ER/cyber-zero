import React from 'react';
import { useGame } from '../context/useGame';
import {
  getNextRecommendedNode,
  isSec1Completed,
  SPECIALIZATION_TRACKS
} from '../data/curriculumRegistry';
import { computeUserRank, getNextRankProgress } from '../data/rankRegistry';
import { DAILY_INCIDENT_DOSSIERS } from '../data/incidentsData';
import { ConstructZero } from './ConstructZero';
import { TrackSelectorCard } from './TrackSelectorCard';
import { sound } from '../utils/soundEffects';
import { Play, FileText, Zap, BookOpen, Flame, ArrowRight, Award } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user, setActiveSectorId, setActiveNodeId, setCurrentView, setSelectedTrack } = useGame();

  const currentRank = computeUserRank(user);
  const nextRankProgress = getNextRankProgress(user);

  const selectedTrack = user.selectedTrack ?? 'core';
  const isSec1Done = isSec1Completed(user.completedNodes);

  // Determine current active item dynamically via Curriculum Registry
  const nextAction = getNextRecommendedNode(user.completedNodes, selectedTrack);
  const activeModule = nextAction.module;

  const affinityStats = user.affinityStats;
  const affinityHint: 'blue' | 'red' | null = affinityStats
    ? affinityStats.blueScore - affinityStats.redScore >= 2
      ? 'blue'
      : affinityStats.redScore - affinityStats.blueScore >= 2
      ? 'red'
      : null
    : null;

  const trackPillClasses =
    selectedTrack === 'blue'
      ? 'border-[var(--status-info)]/40 bg-[var(--status-info)]/10 text-[var(--status-info)]'
      : selectedTrack === 'red'
      ? 'border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 text-[var(--status-danger)]'
      : 'border-[var(--status-warn)]/40 bg-[var(--status-warn)]/10 text-[var(--status-warn)]';
  const isModuleExamDone = user.completedNodes.includes(activeModule.moduleId);
  const completedLessonsCount = activeModule.lessons.filter((l) =>
    user.completedNodes.includes(l.lessonId)
  ).length;
  const allLessonsDone = completedLessonsCount === activeModule.lessons.length;

  const moduleProgress = isModuleExamDone
    ? 100
    : Math.round(((completedLessonsCount + (allLessonsDone ? 0.5 : 0)) / (activeModule.lessons.length + 1)) * 100);

  const dailyIncident = DAILY_INCIDENT_DOSSIERS[0]; // Stuxnet today

  const hasSector1Unlocked =
    activeModule.sectorId === 1 ||
    user.completedNodes.includes('mod_05_legal_ethics_and_career') ||
    user.completedNodes.includes('module_05_quiz') ||
    user.completedNodes.includes('module_quiz_05') ||
    user.completedNodes.includes('module_5_quiz') ||
    user.completedNodes.includes('module_quiz_5') ||
    user.completedNodes.some((id) => /^(?:les|mod|module)_(?:0*[6-9]|[1-9]\d+)/.test(id));

  const hasSector2Unlocked =
    activeModule.sectorId === 2 ||
    user.completedNodes.includes('mod_10_traffic_analysis_pivoting_and_purple_ops') ||
    user.completedNodes.includes('module_10_quiz') ||
    user.completedNodes.includes('module_quiz_10') ||
    user.completedNodes.some((id) => /^(?:les|mod|module)_(?:1[1-9]|[2-9]\d+)/.test(id));

  const handleStartNode = (nodeId: string) => {
    sound.playBeep(1200, 0.05);
    setActiveSectorId(activeModule.sectorId ?? 0);
    setActiveNodeId(nodeId);
    setCurrentView('lesson');
  };

  const handleOpenIncidents = () => {
    sound.playBeep(980, 0.04);
    setCurrentView('incidents');
  };

  const handleOpenBlitz = () => {
    sound.playBeep(1050, 0.04);
    setCurrentView('blitz');
  };

  const isBlitzUnlocked = user.completedNodes.length >= 2;
  const litDays = user.streak === 0 ? 0 : ((user.streak - 1) % 7) + 1;

  const handleOpenProfile = () => {
    sound.playBeep(1100, 0.04);
    setCurrentView('profile');
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-12">
      {/* Compact Construct ZERO Strip */}
      <ConstructZero
        compact
        screen="dashboard"
        customMessage={
          user.lives === 0
            ? "У тебя 0 единиц целостности! Система заблокирована. Быстро дуй в Блиц-игры и восстанови здоровье ядра!"
            : user.streak === 1
            ? "Первый день в сети? Не думай, что всё будет просто. Корпораты не спят. Жми 'ПРОДОЛЖИТЬ ОПЕРАЦИЮ' и покажи, на что способен."
            : undefined
        }
      />

      {/* Main Action Grid — Primary CTA immediately above the fold */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Next Lesson Card (Primary Action) */}
        <div className="md:col-span-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono border-b border-[var(--border-subtle)] pb-2.5 mb-3">
              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[var(--accent)]">
                <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
                <span>АКТИВНЫЙ МОДУЛЬ {activeModule.moduleNumber} // {activeModule.title}</span>
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {selectedTrack !== 'core' && (
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border whitespace-nowrap ${trackPillClasses}`}>
                    {SPECIALIZATION_TRACKS[selectedTrack].shortLabel}
                  </span>
                )}
                <span className="text-xs font-mono bg-[var(--bg-elevated)] px-2 py-0.5 rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] whitespace-nowrap">
                  ПРОГРЕСС ({moduleProgress}%)
                </span>
              </div>
            </div>

            <h3 className="font-sans text-base sm:text-lg font-bold text-[var(--text-primary)] mb-1.5">
              {nextAction.isAllCompleted
                ? 'ВСЕ МОДУЛИ ПРОГРАММЫ ПОЛНОСТЬЮ ОСВОЕНЫ!'
                : allLessonsDone && !isModuleExamDone
                ? `ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ ${activeModule.moduleNumber} (${activeModule.quiz.length} ВОПРОСОВ)`
                : nextAction.label}
            </h3>
            <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
              {nextAction.isAllCompleted
                ? 'Все фундаментальные навыки и техники атак сданы на отлично. Переходи к расследованиям инцидентов и CTF-челленджам.'
                : allLessonsDone && !isModuleExamDone
                ? `Все уроки пройдены! Пройди экзаменационное тестирование из ${activeModule.quiz.length} вопросов для подтверждения квалификации (+${activeModule.examXp || 250} XP).`
                : activeModule.subtitle}
            </p>

            {/* Progress Bar */}
            <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-2 rounded overflow-hidden mb-4">
              <div
                className="bg-[var(--accent)] h-full transition-all duration-300"
                style={{ width: `${moduleProgress}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap">
              [УРОКОВ СДАНО: {completedLessonsCount} / {activeModule.lessons.length}]
            </div>
            <button
              type="button"
              onClick={() => handleStartNode(nextAction.targetNodeId)}
              className="min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2.5 rounded text-xs hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>ПРОДОЛЖИТЬ ОПЕРАЦИЮ</span>
            </button>
          </div>
        </div>

        {/* Daily Streak Card (HP lives exclusively in Header) */}
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded flex flex-col justify-between">
          <div>
            <div className="text-xs font-mono font-bold text-[var(--status-warn)] flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 mb-3">
              <span>ПРОТОКОЛ АКТИВНОСТИ</span>
              <span className="flex items-center gap-1 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5" />
                {user.streak} ДНЕЙ
              </span>
            </div>

            <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed mb-3">
              Выполняйте ежедневные задания, расследования или блицы для защиты стрейка.
            </p>

            {/* 7-day streak visual tracker */}
            <div className="flex items-center justify-between gap-1 mb-3">
              {['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'].map((day, idx) => (
                <div
                  key={day}
                  className={`flex-1 text-center py-1.5 rounded border text-xs font-mono font-bold ${
                    idx < litDays
                      ? 'bg-[var(--status-warn)]/15 border-[var(--status-warn)] text-[var(--status-warn)]'
                      : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
            <span>СЕРИЯ: {litDays}/7 ДН.</span>
            <button
              type="button"
              onClick={handleOpenBlitz}
              className="text-[var(--accent)] hover:underline font-bold cursor-pointer bg-transparent border-0 p-0"
            >
              БЛИЦ-РЕЖИМ →
            </button>
          </div>
        </div>
      </div>

      {/* Post-SEC-1 Specialization Fork Prompt */}
      {isSec1Done && selectedTrack === 'core' && (
        <TrackSelectorCard
          mode="fork_prompt"
          selectedTrack={selectedTrack}
          isSec1Done={isSec1Done}
          affinityHint={affinityHint}
          onSelectTrack={setSelectedTrack}
        />
      )}

      {/* Operator Qualification Telemetry Strip */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleOpenProfile}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenProfile();
          }
        }}
        aria-label={`Квалификация: L${currentRank.level} ${currentRank.titleRu}. Открыть профиль`}
        className="cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] px-3.5 py-2.5 rounded transition-colors min-h-[44px]"
      >
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded text-xs font-mono font-bold border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]">
            L{currentRank.level} // {currentRank.titleRu}
          </span>
          <span className="text-xs text-[var(--text-secondary)] font-sans hidden md:inline">
            {currentRank.competencies.slice(0, 2).join(' • ')}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          {nextRankProgress.nextRank ? (
            <>
              <span className="text-[var(--text-secondary)]">След. аттестация:</span>
              <span className="text-[var(--text-primary)] font-bold">L{nextRankProgress.nextRank.level}</span>
              <span className="text-[var(--accent)] font-bold">({nextRankProgress.overallPercentage}%)</span>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            </>
          ) : (
            <span className="text-[var(--status-info)] font-bold text-xs flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              МАКСИМАЛЬНАЯ КВАЛИФИКАЦИЯ
            </span>
          )}
        </div>
      </div>

      {/* Second Row: Daily Case & Mini Games Spotlight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily Incident Dossier Spotlight */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpenIncidents}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenIncidents();
            }
          }}
          aria-label={`Открыть Чёрный архив: ${dailyIncident.title}`}
          className="cursor-pointer group border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded hover:border-[var(--status-info)] transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-mono border-b border-[var(--border-subtle)] pb-2 mb-2.5">
              <span className="font-bold text-[var(--status-info)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                ЧЁРНЫЙ АРХИВ // РАССЛЕДОВАНИЕ ДНЯ
              </span>
              <span className="text-xs bg-[var(--status-info)]/10 px-2 py-0.5 rounded border border-[var(--status-info)]/30 text-[var(--status-info)] whitespace-nowrap">
                +{100} XP
              </span>
            </div>

            <h4 className="font-sans text-sm font-bold text-[var(--text-primary)] mb-1">
              {dailyIncident.title} ({dailyIncident.year})
            </h4>
            <p className="font-sans text-xs text-[var(--text-secondary)] line-clamp-2 mb-3 leading-relaxed">
              {dailyIncident.dossierSummary}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
            <span>ВЕКТОР: 0-DAY &amp; AIR-GAP BREACH</span>
            <span className="group-hover:translate-x-1 transition-transform text-[var(--status-info)] font-bold whitespace-nowrap">
              ОТКРЫТЬ ДОСЬЕ →
            </span>
          </div>
        </div>

        {/* Blitz Arcade Spotlight */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpenBlitz}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenBlitz();
            }
          }}
          aria-label="Открыть Блиц-терминал: мини-игры на время"
          className="cursor-pointer group border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded hover:border-[var(--status-warn)] transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 text-xs font-mono border-b border-[var(--border-subtle)] pb-2 mb-2.5">
              <span className="font-bold text-[var(--status-warn)] flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                БЛИЦ-ТЕРМИНАЛ // МИНИ-ИГРЫ НА ВРЕМЯ
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded whitespace-nowrap ${
                  isBlitzUnlocked
                    ? 'bg-[var(--status-warn)]/10 text-[var(--status-warn)] border border-[var(--status-warn)]/30'
                    : 'bg-[var(--status-danger)]/10 text-[var(--status-danger)] border border-[var(--status-danger)]/30'
                }`}
              >
                {isBlitzUnlocked ? 'РАЗБЛОКИРОВАНО' : `ЗАБЛОКИРОВАНО (${user.completedNodes.length}/2)`}
              </span>
            </div>

            <h4 className="font-sans text-sm font-bold text-[var(--text-primary)] mb-1">
              CLI Speed Assembly &amp; Cyber Blitz (60 сек)
            </h4>
            <p className="font-sans text-xs text-[var(--text-secondary)] line-clamp-2 mb-3 leading-relaxed">
              Собирайте шелл-команды на скорость и отвечайте на шквал экспресс-вопросов для разгона множителя комбо и восстановления жизней.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
            <span>
              {activeModule.sectorId === 2 || hasSector2Unlocked
                ? 'РЕЖИМ: СЕКТОР 0..2 (OS, AD & ATTACKS)'
                : activeModule.sectorId === 1 || hasSector1Unlocked
                ? 'РЕЖИМ: СЕКТОР 0 + СЕКТОР 1 (NETWORKING)'
                : 'РЕЖИМ: АДАПТИВНЫЙ ПОД СЕКТОР 0'}
            </span>
            <span className="group-hover:translate-x-1 transition-transform text-[var(--status-warn)] font-bold whitespace-nowrap">
              ЗАПУСТИТЬ ТАЙМЕР →
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
