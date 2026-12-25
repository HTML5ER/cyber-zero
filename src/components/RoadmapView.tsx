import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/useGame';
import { SECTORS_DATA } from '../data/roadmapData';
import {
  CURRICULUM_MODULES_LIST,
  getModuleCode,
  getModuleQuizNodeId,
  getModuleTrack,
  getModulesBySectorId,
  getModulesForTrack,
  isModuleCompleted,
  isModuleInTrack,
  isSec1Completed
} from '../data/curriculumRegistry';
import type { SpecializationTrack } from '../types';
import { TrackSelectorCard } from './TrackSelectorCard';
import { sound } from '../utils/soundEffects';
import {
  CheckCircle2,
  Lock,
  Play,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Award,
  ShieldAlert,
  Clock,
  ExternalLink
} from 'lucide-react';

const LEGACY_SHORT_TITLES: Record<number, string> = {
  1: 'Основы ИБ',
  2: 'Атаки и техники',
  3: 'Защита данных',
  4: 'Защита организации',
  5: 'Право и карьера',
  6: 'Архитектура сетей',
  7: 'IP, CIDR, ARP',
  8: 'Протоколы и DNS',
  9: 'Nmap и разведка',
  10: 'Трафик и пивотинг',
  11: 'Linux Privesc',
  12: 'Windows & AD',
  13: 'Shells & Metasploit',
  14: 'Passwords & PtH',
  15: 'DFIR & MITRE'
};

const SECTOR_UNLOCK_BANNER_MAP: Record<number, string> = {
  1: 'Сектор 1: Сетевые технологии',
  2: 'Сектор 2: Инструменты взлома и форензика',
  3: 'Сектор 3: Red Web Security (R16–R20)',
  4: 'Сектор 4: Blue Defense (B16–B18)',
  5: 'Сектор 5: Purple AppSec & Career (P21–P25)'
};

const SECTOR_SUBTITLE_MAP: Record<number, string> = {
  0: 'Сектор 0 (Core Fundamentals)',
  1: 'Сектор 1 (Networking)',
  2: 'Сектор 2 (Hacking Tools & DFIR)',
  3: 'Сектор 3 (Red Web Security)',
  4: 'Сектор 4 (Blue Defense)',
  5: 'Сектор 5 (Purple AppSec & Career)'
};

export const RoadmapView: React.FC = () => {
  const { user, activeSectorId, setActiveSectorId, setActiveNodeId, setCurrentView, setSelectedTrack } = useGame();
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const selectedTrack = user.selectedTrack ?? 'core';
  const isModuleComplete = (mod: { moduleId: string; moduleNumber: number }) =>
    isModuleCompleted(mod, user.completedNodes);

  const sector0Modules = getModulesBySectorId(0);
  const currentSectorModules = getModulesBySectorId(activeSectorId);

  const isSector0Complete = sector0Modules.every((m) => isModuleComplete(m));
  const isSector1Complete = isSec1Completed(user.completedNodes);

  const completedInCurrentSector = currentSectorModules.filter((m) => isModuleComplete(m)).length;

  const [selectedModuleBySector, setSelectedModuleBySector] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    for (const sector of SECTORS_DATA) {
      const mods =
        sector.id === 2
          ? getModulesForTrack(selectedTrack, { sectorId: 2, includeOtherTracks: true })
          : getModulesBySectorId(sector.id);
      const activeMod = mods.find((m) => !isModuleComplete(m)) || mods[0];
      if (activeMod) {
        initial[sector.id] = activeMod.moduleNumber;
      }
    }
    return initial;
  });

  const handleTrackSwitch = (track: SpecializationTrack) => {
    setSelectedTrack(track);
    const orderedSec2 = getModulesForTrack(track, { sectorId: 2, includeOtherTracks: true });
    const nextMod = orderedSec2.find((m) => !isModuleComplete(m)) || orderedSec2[0];
    if (nextMod) {
      setSelectedModuleBySector((prev) => ({ ...prev, 2: nextMod.moduleNumber }));
    }
  };

  const affinityHint: 'blue' | 'red' | null = user.affinityStats
    ? user.affinityStats.blueScore - user.affinityStats.redScore >= 2
      ? 'blue'
      : user.affinityStats.redScore - user.affinityStats.blueScore >= 2
      ? 'red'
      : null
    : null;

  const currentSelectedNum =
    selectedModuleBySector[activeSectorId] ?? currentSectorModules[0]?.moduleNumber ?? 1;

  const activeModuleData =
    currentSectorModules.find((m) => m.moduleNumber === currentSelectedNum) ||
    currentSectorModules[0];

  const currentSector = SECTORS_DATA.find((s) => s.id === activeSectorId) || SECTORS_DATA[0];

  const handleSelectSector = (id: number) => {
    sound.playBeep(920, 0.04);
    setActiveSectorId(id);
  };

  const handleStartBossRaid = (sectorId: number) => {
    sound.playBeep(1200, 0.05);
    setActiveSectorId(sectorId);
    setActiveNodeId(`boss_fight_${sectorId}`);
    setCurrentView('lesson');
  };

  const handleOpenModularLesson = (lessonId: string) => {
    sound.playBeep(1150, 0.05);
    const targetMod = CURRICULUM_MODULES_LIST.find((m) =>
      m.lessons.some((l) => l.lessonId === lessonId) ||
      getModuleQuizNodeId(m) === lessonId ||
      `module_${String(m.moduleNumber).padStart(2, '0')}_quiz` === lessonId ||
      `module_0${m.moduleNumber}_quiz` === lessonId
    );
    setActiveSectorId(targetMod?.sectorId ?? activeSectorId);
    setActiveNodeId(lessonId);
    setCurrentView('lesson');
  };

  const scrollTabs = (direction: 'left' | 'right') => {
    if (tabsContainerRef.current) {
      sound.playBeep(1100, 0.03);
      const scrollAmount = direction === 'left' ? -200 : 200;
      tabsContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const el = tabsContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const isSectorUnlocked = (sectorId: number): boolean => {
    if (sectorId === 0) return true;
    if (sectorId === 1) return isSector0Complete;
    return isSector1Complete;
  };

  const isCurrentSectorUnlocked = isSectorUnlocked(activeSectorId);

  const handleSelectModule = (num: number) => {
    sound.playBeep(980, 0.03);
    setSelectedModuleBySector((prev) => ({ ...prev, [activeSectorId]: num }));
  };

  const completedInActiveModule = activeModuleData
    ? activeModuleData.lessons.filter((l) => user.completedNodes.includes(l.lessonId)).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Quiet Sector Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
        <button
          type="button"
          onClick={() => scrollTabs('left')}
          aria-label="Прокрутить секторы влево"
          title="Прокрутить влево"
          className="min-h-[44px] min-w-[44px] p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 shrink-0" strokeWidth={1.5} />
        </button>

        <div
          ref={tabsContainerRef}
          className="flex-1 flex items-center gap-2 overflow-x-auto scroll-smooth py-1 select-none"
          style={{ scrollbarWidth: 'thin' }}
        >
          {SECTORS_DATA.map((sector) => {
            const isActive = sector.id === activeSectorId;
            const isLocked = !isSectorUnlocked(sector.id);

            return (
              <button
                type="button"
                key={sector.id}
                onClick={() => handleSelectSector(sector.id)}
                className={`relative min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-sans font-medium whitespace-nowrap transition-colors duration-150 border shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : isLocked
                    ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isLocked && <Lock className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />}
                <span
                  className={`font-mono text-xs whitespace-nowrap shrink-0 tabular-nums ${
                    isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {sector.code}
                </span>
                <span>{sector.title.split('(')[0].trim()}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollTabs('right')}
          aria-label="Прокрутить секторы вправо"
          title="Прокрутить вправо"
          className="min-h-[44px] min-w-[44px] p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
        </button>
      </div>

      {/* Sector Overview Header */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-xs font-medium px-2 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)] whitespace-nowrap shrink-0 tabular-nums">
              {currentSector.code}
            </span>
            <h2 className="font-sans text-lg lg:text-xl font-semibold text-[var(--text-primary)] leading-snug">
              {currentSector.title}
            </h2>
          </div>

          <div className="text-xs font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap shrink-0">
            {currentSectorModules.length > 0
              ? isCurrentSectorUnlocked
                ? `Прогресс: ${completedInCurrentSector} / ${currentSectorModules.length} модулей`
                : 'Статус: заблокировано'
              : isCurrentSectorUnlocked
              ? 'Статус: доступ открыт · скоро'
              : 'Статус: заблокировано'}
          </div>
        </div>

        <p className="font-sans text-sm text-[var(--text-secondary)] leading-relaxed max-w-3xl">
          {currentSector.description}
        </p>
      </section>

      {/* Modular Course Workspace (any sector with published modules) */}
      {currentSectorModules.length > 0 && activeModuleData && (
        <div className="space-y-6">
          {/* Gating / Unlock Banner for Sectors >= 1 */}
          {activeSectorId > 0 && (
            isCurrentSectorUnlocked ? (
              <div className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--status-success)]" />
                <div className="flex items-center gap-2 text-xs font-sans font-medium text-[var(--text-primary)]">
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
                  <span>
                    Доступ разблокирован · {SECTOR_UNLOCK_BANNER_MAP[activeSectorId] || currentSector.code}
                  </span>
                </div>
                <span className="text-xs font-sans text-[var(--text-secondary)] whitespace-nowrap shrink-0">
                  {activeSectorId === 1
                    ? 'Доступ получен: Сектор 0 успешно зачищен'
                    : 'Доступ получен: Сектор 1 успешно зачищен'}
                </span>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
                <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--status-warn)]" />
                <div className="flex items-center gap-2 text-xs font-sans font-medium text-[var(--status-warn)]">
                  <Lock className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>
                    {activeSectorId === 1
                      ? 'Требуется: завершить аттестацию по всем модулям Сектора 0 (Fundamental IT Skills)'
                      : 'Требуется: завершить аттестацию по всем модулям Сектора 1 (Networking & Traffic Analysis)'}
                  </span>
                </div>
                <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                  {activeSectorId === 1
                    ? 'Ознакомьтесь со структурой модулей M06–M10 ниже. Запуск уроков и сдача экзаменов откроются после прохождения M05.'
                    : 'Ознакомьтесь со структурой модулей ветки ниже. Запуск уроков и сдача экзаменов откроются после прохождения M10.'}
                </p>
              </div>
            )
          )}

          {/* Specialization Selector in Sector 2 */}
          {activeSectorId === 2 && (
            <TrackSelectorCard
              mode={isSector1Complete && selectedTrack === 'core' ? 'fork_prompt' : 'switcher'}
              selectedTrack={selectedTrack}
              isSec1Done={isSector1Complete}
              affinityHint={affinityHint}
              onSelectTrack={handleTrackSwitch}
            />
          )}

          {/* Full-Width Desktop 4/8 Module Rail + Active Passport */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Module Rail */}
            <div className={`lg:col-span-4 grid ${currentSectorModules.length >= 5 ? 'grid-cols-5' : currentSectorModules.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} lg:grid-cols-1 gap-2`}>
              {currentSectorModules.map((mod) => {
                const modCode = getModuleCode(mod);
                const slotTitle = mod.shortTitle || LEGACY_SHORT_TITLES[mod.moduleNumber] || mod.title;
                const isSelected = currentSelectedNum === mod.moduleNumber;
                const isExamDone = isModuleComplete(mod);
                const modTrack = getModuleTrack(mod);
                const isInSelectedTrack = activeSectorId !== 2 || isModuleInTrack(mod, selectedTrack);
                const trackTagLabel = !isInSelectedTrack
                  ? 'Доп.'
                  : modTrack === 'blue'
                  ? 'Blue'
                  : modTrack === 'red'
                  ? 'Red'
                  : 'Shared';

                const trackColorClass = !isInSelectedTrack
                  ? 'text-[var(--text-muted)]'
                  : modTrack === 'blue'
                  ? 'text-[var(--status-info)]'
                  : modTrack === 'red'
                  ? 'text-[var(--status-danger)]'
                  : 'text-[var(--status-warn)]';

                return (
                  <button
                    key={mod.moduleId}
                    type="button"
                    onClick={() => handleSelectModule(mod.moduleNumber)}
                    className={`relative overflow-hidden min-h-[48px] rounded-xl p-2 lg:px-4 lg:py-3 flex flex-col lg:flex-row items-center lg:justify-between gap-1 lg:gap-3 transition-colors duration-150 cursor-pointer border text-center lg:text-left ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                        : isExamDone
                        ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        : !isInSelectedTrack
                        ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]"
                      />
                    )}

                    <div className="flex flex-col lg:flex-row lg:items-center gap-1 lg:gap-3 min-w-0">
                      <span
                        className={`font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 ${
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {modCode}
                      </span>
                      <span className="hidden lg:inline font-sans text-sm font-medium truncate">
                        {slotTitle}
                      </span>
                    </div>

                    <div className="flex flex-col lg:flex-row items-center gap-1 lg:gap-2 shrink-0">
                      {activeSectorId === 2 && (
                        <span className={`text-xs font-mono leading-tight whitespace-nowrap ${trackColorClass}`}>
                          {trackTagLabel}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-sans leading-tight whitespace-nowrap ${
                          isExamDone ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {isExamDone && (
                          <CheckCircle2 className="hidden lg:inline w-4 h-4 shrink-0" strokeWidth={1.5} />
                        )}
                        <span>{isExamDone ? 'Сдан' : 'Актив'}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Module Passport Card (2px left accent signature bar) */}
            <section className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

              {/* Module Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] shrink-0">
                    <BookOpen className="w-4 h-4" strokeWidth={1.5} />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <span className="text-xs font-mono text-[var(--text-secondary)] block">
                      Модуль {activeModuleData.moduleCode ?? activeModuleData.moduleNumber} · {SECTOR_SUBTITLE_MAP[activeSectorId] || currentSector.code}
                    </span>
                    <h3 className="font-sans text-lg font-semibold text-[var(--text-primary)] leading-snug">
                      {activeModuleData.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isCurrentSectorUnlocked}
                  onClick={() => {
                    const incompleteLesson = activeModuleData.lessons.find(
                      (l) => !user.completedNodes.includes(l.lessonId)
                    );
                    if (incompleteLesson) {
                      handleOpenModularLesson(incompleteLesson.lessonId);
                    } else {
                      handleOpenModularLesson(getModuleQuizNodeId(activeModuleData));
                    }
                  }}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-2 font-sans font-medium px-4 py-2 rounded-lg text-sm transition-colors duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 self-start sm:self-auto ${
                    isCurrentSectorUnlocked
                      ? 'bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white cursor-pointer'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed opacity-60'
                  }`}
                >
                  <Play className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>
                    {activeModuleData.lessons.some((l) => user.completedNodes.includes(l.lessonId))
                      ? `Продолжить модуль ${activeModuleData.moduleCode ?? activeModuleData.moduleNumber}`
                      : `Открыть модуль ${activeModuleData.moduleCode ?? activeModuleData.moduleNumber}`}
                  </span>
                </button>
              </div>

              <p className="text-sm text-[var(--text-secondary)] font-sans leading-relaxed">
                {activeModuleData.subtitle}
              </p>

              {/* Module Metrics Strip */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-terminal)] px-4 py-3 rounded-xl border border-[var(--border-subtle)]">
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                  {activeModuleData.estimatedMinutes} мин
                </span>
                <span className="text-[var(--border-strong)]" aria-hidden="true">|</span>
                <span>
                  Уроков: {completedInActiveModule} / {activeModuleData.lessons.length}
                </span>
                <span className="text-[var(--border-strong)]" aria-hidden="true">|</span>
                <span className="inline-flex items-center gap-1">
                  Аттестация:
                  {isModuleComplete(activeModuleData) ? (
                    <span className="text-[var(--status-success)] font-medium ml-1">Сдана (+XP)</span>
                  ) : (
                    <span className="text-[var(--text-muted)] ml-1">Требуется</span>
                  )}
                </span>
              </div>

              {/* Lessons List + Exam Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeModuleData.lessons.map((lesson) => {
                  const isLessonDone = user.completedNodes.includes(lesson.lessonId);
                  return (
                    <button
                      key={lesson.lessonId}
                      type="button"
                      disabled={!isCurrentSectorUnlocked}
                      onClick={() => handleOpenModularLesson(lesson.lessonId)}
                      className={`min-h-[44px] p-3 rounded-lg border text-left flex items-center justify-between gap-3 text-xs transition-colors duration-150 ${
                        !isCurrentSectorUnlocked
                          ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-60'
                          : isLessonDone
                          ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] cursor-pointer'
                          : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 font-sans font-medium">
                        {isLessonDone ? (
                          <CheckCircle2
                            className="w-4 h-4 text-[var(--status-success)] shrink-0"
                            strokeWidth={1.5}
                          />
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-[var(--border-strong)] shrink-0" />
                        )}
                        <span className="truncate">{lesson.title}</span>
                      </div>
                      <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums shrink-0 whitespace-nowrap">
                        {lesson.screens.length} экр.
                      </span>
                    </button>
                  );
                })}

                {/* Final Exam Row */}
                <button
                  type="button"
                  disabled={!isCurrentSectorUnlocked}
                  onClick={() => handleOpenModularLesson(getModuleQuizNodeId(activeModuleData))}
                  className={`sm:col-span-2 min-h-[44px] p-3 rounded-lg border text-left flex flex-wrap items-center justify-between gap-3 text-xs transition-colors duration-150 ${
                    !isCurrentSectorUnlocked
                      ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-60'
                      : isModuleComplete(activeModuleData)
                      ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] cursor-pointer'
                      : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 font-sans font-medium">
                    <Award className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                    <span>Финальный экзамен модуля</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0 whitespace-nowrap">
                    {activeModuleData.quiz.length} вопр. · +{activeModuleData.examXp || 250} XP
                  </span>
                </button>
              </div>

              {activeModuleData.externalLab && (
                <div className="p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <span className="text-xs font-mono text-[var(--accent)] block">
                      Внешний полигон · {activeModuleData.externalLab.platform}
                    </span>
                    <p className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                      {activeModuleData.externalLab.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {activeModuleData.externalLab.objective}
                    </p>
                  </div>
                  <a
                    href={activeModuleData.externalLab.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Открыть лабу</span>
                    <ExternalLink className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  </a>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Sector Boss Raid Card (any sector with populated bossChallenge questions) */}
      {currentSector.bossChallenge && currentSector.bossChallenge.questions.length > 0 && (
        <section className="relative overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-4">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--status-danger)]" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-start gap-3 min-w-0">
              <span className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--status-danger)] shrink-0">
                <ShieldAlert className="w-4 h-4" strokeWidth={1.5} />
              </span>
              <div className="min-w-0 space-y-1">
                <span className="text-xs font-mono text-[var(--status-danger)] block">
                  Финальный босс-рейд сектора {activeSectorId}
                </span>
                <h3 className="font-sans text-base lg:text-lg font-semibold text-[var(--text-primary)]">
                  {currentSector.bossChallenge.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={!isCurrentSectorUnlocked}
              onClick={() => handleStartBossRaid(activeSectorId)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-sans font-medium transition-colors duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 self-start sm:self-auto ${
                !isCurrentSectorUnlocked
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed opacity-60'
                  : 'bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--status-danger)] cursor-pointer'
              }`}
            >
              <Play className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>
                {user.completedNodes.includes(`boss_fight_${activeSectorId}`)
                  ? `Повторить босс-рейд сектора ${activeSectorId}`
                  : `Запустить босс-рейд сектора ${activeSectorId}`}
              </span>
            </button>
          </div>

          <p className="text-sm text-[var(--text-secondary)] font-sans leading-relaxed max-w-3xl">
            {currentSector.bossChallenge.scenario}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums bg-[var(--bg-terminal)] px-4 py-3 rounded-xl border border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
              <span className="text-[var(--text-primary)] font-medium">Рейд-инцидент · +300 XP</span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">|</span>
              <span>
                Вопросов: {currentSector.bossChallenge.questions.length} + итоговый отчёт
              </span>
            </div>
            <span>
              {user.completedNodes.includes(`boss_fight_${activeSectorId}`) ? (
                <span className="text-[var(--status-success)] font-medium inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  Рейд сдан
                </span>
              ) : (
                <span className="text-[var(--text-muted)]">Не завершено</span>
              )}
            </span>
          </div>
        </section>
      )}

      {/* Upcoming Sectors Placeholder (when sector has no published modules yet) */}
      {currentSectorModules.length === 0 && (
        <section className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 rounded-2xl text-center space-y-4 max-w-xl mx-auto">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-secondary)]">
            {isCurrentSectorUnlocked ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--status-success)]" strokeWidth={1.5} />
            ) : (
              <Lock className="w-5 h-5 text-[var(--text-muted)]" strokeWidth={1.5} />
            )}
          </div>
          <h3 className="text-base font-semibold text-[var(--text-primary)] font-sans">
            {currentSector.title} · {isCurrentSectorUnlocked ? 'Доступ разблокирован' : 'Заблокировано'}
          </h3>
          <p className="font-sans text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            {currentSector.description}
          </p>
          <div className="text-xs font-sans text-[var(--text-secondary)] bg-[var(--bg-terminal)] py-3 px-4 rounded-xl inline-block border border-[var(--border-subtle)]">
            {isCurrentSectorUnlocked
              ? 'Доступ получен: базовое ядро пройдено. Модули этой ветки находятся в подготовке.'
              : 'Требуется: завершить аттестацию по всем модулям Сектора 1 (Networking & Traffic Analysis)'}
          </div>
        </section>
      )}
    </div>
  );
};
