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

function pluralizeDays(count: number): string {
  const abs = Math.abs(count);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'дней';
  if (mod10 === 1) return 'день';
  if (mod10 >= 2 && mod10 <= 4) return 'дня';
  return 'дней';
}

export const Dashboard: React.FC = () => {
  const { user, setActiveSectorId, setActiveNodeId, setCurrentView, setSelectedTrack } = useGame();

  const currentRank = computeUserRank(user);
  const nextRankProgress = getNextRankProgress(user);

  const selectedTrack = user.selectedTrack ?? 'core';
  const isSec1Done = isSec1Completed(user.completedNodes);

  // Determine current active item dynamically via Curriculum Registry
  const nextAction = getNextRecommendedNode(user.completedNodes, selectedTrack);
  const activeModule = nextAction.module;
  const moduleCode = `M${String(activeModule.moduleNumber).padStart(2, '0')}`;

  const affinityStats = user.affinityStats;
  const affinityHint: 'blue' | 'red' | null = affinityStats
    ? affinityStats.blueScore - affinityStats.redScore >= 2
      ? 'blue'
      : affinityStats.redScore - affinityStats.blueScore >= 2
      ? 'red'
      : null
    : null;

  const trackDotColor =
    selectedTrack === 'blue'
      ? 'bg-[var(--status-info)]'
      : selectedTrack === 'red'
      ? 'bg-[var(--status-danger)]'
      : 'bg-[var(--status-warn)]';

  const isModuleExamDone = user.completedNodes.includes(activeModule.moduleId);
  const completedLessonsCount = activeModule.lessons.filter((l) =>
    user.completedNodes.includes(l.lessonId)
  ).length;
  const allLessonsDone = completedLessonsCount === activeModule.lessons.length;

  const moduleProgress = isModuleExamDone
    ? 100
    : Math.round(((completedLessonsCount + (allLessonsDone ? 0.5 : 0)) / (activeModule.lessons.length + 1)) * 100);

  const dailyIncident = DAILY_INCIDENT_DOSSIERS[0];

  const hasSector1Unlocked =
    activeModule.sectorId === 1 ||
    user.completedNodes.includes('mod_05_legal_ethics_and_career') ||
    user.completedNodes.includes('module_05_quiz') ||
    user.completedNodes.includes('module_quiz_05') ||
    user.completedNodes.includes('module_5_quiz') ||
    user.completedNodes.includes('module_quiz_5') ||
    user.completedNodes.some((id) => /^(?:les|mod|module)_(?:0*[6-9]|[1-9]\d+)/.test(id));

  const hasSector2Unlocked =
    (activeModule.sectorId ?? 0) >= 2 ||
    user.completedNodes.includes('mod_10_traffic_analysis_pivoting_and_purple_ops') ||
    user.completedNodes.includes('module_10_quiz') ||
    user.completedNodes.includes('module_quiz_10') ||
    user.completedNodes.some((id) => /^(?:les|mod|module)_(?:1[1-9]|[2-9]\d+|[rbp]\d+)/i.test(id));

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

  const handleOpenProfile = () => {
    sound.playBeep(1100, 0.04);
    setCurrentView('profile');
  };

  const isBlitzUnlocked = user.completedNodes.length >= 2;
  const litDays = user.streak === 0 ? 0 : ((user.streak - 1) % 7) + 1;

  return (
    <div className="space-y-6">
      {/* Compact Construct ZERO Mentor Strip */}
      <ConstructZero
        compact
        screen="dashboard"
        customMessage={
          user.lives === 0
            ? 'Целостность системы на нуле. Откройте Блиц-терминал, чтобы восстановить заряд ядра и вернуться к модулям.'
            : user.streak === 1
            ? 'Первый рабочий день в системе. Нажмите «Продолжить операцию», чтобы начать разбор активного модуля.'
            : undefined
        }
      />

      {/* Asymmetric Primary Hero Row (8 / 4 on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Module Panel */}
        <section className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 flex flex-col justify-between gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span className="font-mono text-xs text-[var(--accent)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2 py-1 rounded-md whitespace-nowrap shrink-0 tabular-nums">
                  {moduleCode}
                </span>
                <span className="font-sans text-xs font-medium text-[var(--text-secondary)] truncate">
                  Активный модуль {activeModule.moduleNumber} · {activeModule.title}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {selectedTrack !== 'core' && (
                  <span className="inline-flex items-center gap-2 text-xs font-mono font-medium px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] whitespace-nowrap">
                    <span className={`w-2 h-2 rounded-full ${trackDotColor}`} />
                    {SPECIALIZATION_TRACKS[selectedTrack].shortLabel}
                  </span>
                )}
                <span className="text-xs font-mono tabular-nums bg-[var(--bg-terminal)] px-2 py-1 rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] whitespace-nowrap">
                  Прогресс {moduleProgress}%
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-sans text-xl lg:text-2xl font-semibold text-[var(--text-primary)] leading-snug">
                {nextAction.isAllCompleted
                  ? 'Все модули программы освоены'
                  : allLessonsDone && !isModuleExamDone
                  ? `Финальный экзамен модуля ${activeModule.moduleNumber} (${activeModule.quiz.length} вопросов)`
                  : nextAction.label}
              </h2>
              <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                {nextAction.isAllCompleted
                  ? 'Все фундаментальные навыки и техники анализа сданы. Переходите к расследованиям инцидентов и тренировкам в блиц-терминале.'
                  : allLessonsDone && !isModuleExamDone
                  ? `Все уроки пройдены. Пройдите экзаменационное тестирование из ${activeModule.quiz.length} вопросов для подтверждения квалификации (+${activeModule.examXp || 250} XP).`
                  : activeModule.subtitle}
              </p>
            </div>

            {/* Quiet Hairline Progress Bar */}
            <div className="w-full h-1 rounded-full bg-[var(--bg-terminal)] overflow-hidden">
              <div
                className="bg-[var(--accent)] h-full rounded-full transition-[width] duration-300"
                style={{ width: `${moduleProgress}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--border-subtle)]">
            <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
              Уроков сдано: <span className="text-[var(--text-primary)]">{completedLessonsCount} / {activeModule.lessons.length}</span>
            </div>
            <button
              type="button"
              onClick={() => handleStartNode(nextAction.targetNodeId)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-sans font-medium text-sm px-5 py-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Продолжить операцию</span>
            </button>
          </div>
        </section>

        {/* Compact Right Activity & Streak Panel */}
        <aside className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
              <span className="font-sans text-sm font-medium text-[var(--text-primary)]">
                Протокол активности
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                <Flame className="w-4 h-4 shrink-0 text-[var(--accent)]" strokeWidth={1.5} />
                {user.streak} {pluralizeDays(user.streak)}
              </span>
            </div>

            <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
              Выполняйте ежедневные уроки, расследования или блиц-сессии, чтобы удерживать серию.
            </p>

            {/* 7-Day Activity Strip */}
            <div className="grid grid-cols-7 gap-1">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day, idx) => {
                const isLit = idx < litDays;
                return (
                  <div
                    key={day}
                    className={`relative overflow-hidden text-center py-2 rounded-lg border text-xs font-mono tabular-nums ${
                      isLit
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] font-medium'
                        : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {day}
                    {isLit && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[var(--accent)]"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
            <span className="font-mono tabular-nums text-[var(--text-secondary)]">
              Серия: {litDays}/7 дн.
            </span>
            <button
              type="button"
              onClick={handleOpenBlitz}
              className="min-h-[44px] inline-flex items-center gap-1 font-sans text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer bg-transparent border-0 px-2"
            >
              <span>Блиц-режим</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            </button>
          </div>
        </aside>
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

      {/* Clean Rank Progress Strip */}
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
        className="cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] px-5 py-3 rounded-xl transition-colors duration-150 min-h-[44px]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2 py-1 rounded-md text-xs font-mono font-medium tabular-nums border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)] whitespace-nowrap shrink-0">
            L{currentRank.level}
          </span>
          <span className="font-sans text-sm font-medium text-[var(--text-primary)] truncate">
            {currentRank.titleRu}
          </span>
          <span className="text-xs text-[var(--text-muted)] font-sans hidden md:inline truncate">
            {currentRank.competencies.slice(0, 2).join(' · ')}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          {nextRankProgress.nextRank ? (
            <>
              <span className="font-sans text-[var(--text-secondary)]">Следующая аттестация:</span>
              <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                L{nextRankProgress.nextRank.level}
              </span>
              <div className="hidden sm:block w-20 h-1 rounded-full bg-[var(--bg-terminal)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-300"
                  style={{ width: `${nextRankProgress.overallPercentage}%` }}
                />
              </div>
              <span className="font-mono font-medium tabular-nums text-[var(--accent)]">
                {nextRankProgress.overallPercentage}%
              </span>
              <ArrowRight
                className="w-4 h-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-transform duration-150 group-hover:translate-x-1"
                strokeWidth={1.5}
              />
            </>
          ) : (
            <span className="text-[var(--text-primary)] font-sans font-medium text-xs inline-flex items-center gap-2">
              <Award className="w-4 h-4 shrink-0 text-[var(--accent)]" strokeWidth={1.5} />
              Максимальная квалификация
            </span>
          )}
        </div>
      </div>

      {/* Calm Secondary 2-Card Row: Black Archive + Blitz Terminal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
          className="cursor-pointer group border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] p-5 rounded-xl transition-colors duration-150 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <span className="font-sans text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-2">
                <FileText className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                Чёрный архив · Расследование дня
              </span>
              <span className="text-xs font-mono tabular-nums bg-[var(--bg-elevated)] px-2 py-1 rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] whitespace-nowrap">
                +100 XP
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="font-sans text-base font-medium text-[var(--text-primary)]">
                {dailyIncident.title} ({dailyIncident.year})
              </h3>
              <p className="font-sans text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                {dailyIncident.dossierSummary}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
            <span className="font-mono text-[var(--text-muted)] truncate">
              Вектор: 0-Day &amp; Air-Gap Breach
            </span>
            <span className="inline-flex items-center gap-1 font-sans font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors duration-150 whitespace-nowrap shrink-0">
              Открыть досье
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1"
                strokeWidth={1.5}
              />
            </span>
          </div>
        </div>

        {/* Blitz Terminal Spotlight */}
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
          className="cursor-pointer group border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] p-5 rounded-xl transition-colors duration-150 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <span className="font-sans text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-2">
                <Zap className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                Блиц-терминал · Тренировка на время
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-mono tabular-nums px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] whitespace-nowrap">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isBlitzUnlocked ? 'bg-[var(--status-success)]' : 'bg-[var(--status-warn)]'
                  }`}
                />
                {isBlitzUnlocked ? 'Доступно' : `Закрыто (${user.completedNodes.length}/2)`}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="font-sans text-base font-medium text-[var(--text-primary)]">
                CLI Speed Assembly и Cyber Blitz (60 сек)
              </h3>
              <p className="font-sans text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                Собирайте шелл-команды на скорость и отвечайте на экспресс-вопросы для удержания комбо и восстановления целостности.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
            <span className="font-mono text-[var(--text-muted)] truncate">
              {activeModule.sectorId === 2 || hasSector2Unlocked
                ? 'Режим: Сектор 0..2 (OS, AD & Attacks)'
                : activeModule.sectorId === 1 || hasSector1Unlocked
                ? 'Режим: Сектор 0 + Сектор 1 (Networking)'
                : 'Режим: адаптивный под Сектор 0'}
            </span>
            <span className="inline-flex items-center gap-1 font-sans font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors duration-150 whitespace-nowrap shrink-0">
              Запустить таймер
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1"
                strokeWidth={1.5}
              />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
