import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/useGame';
import { SECTORS_DATA } from '../data/roadmapData';
import {
  CURRICULUM_MODULES_LIST,
  getModuleTrack,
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
  Clock
} from 'lucide-react';

const SECTOR_MODULE_SLOTS: Record<number, { num: number; code: string; title: string }[]> = {
  0: [
    { num: 1, code: 'M01', title: 'Основы ИБ' },
    { num: 2, code: 'M02', title: 'Атаки и техники' },
    { num: 3, code: 'M03', title: 'Защита данных' },
    { num: 4, code: 'M04', title: 'Защита организации' },
    { num: 5, code: 'M05', title: 'Право и карьера' }
  ],
  1: [
    { num: 6, code: 'M06', title: 'Архитектура сетей' },
    { num: 7, code: 'M07', title: 'IP, CIDR, ARP' },
    { num: 8, code: 'M08', title: 'Протоколы и DNS' },
    { num: 9, code: 'M09', title: 'Nmap и разведка' },
    { num: 10, code: 'M10', title: 'Трафик и пивотинг' }
  ],
  2: [
    { num: 11, code: 'M11', title: 'Linux Privesc' },
    { num: 12, code: 'M12', title: 'Windows & AD' },
    { num: 13, code: 'M13', title: 'Shells & Metasploit' },
    { num: 14, code: 'M14', title: 'Passwords & PtH' },
    { num: 15, code: 'M15', title: 'DFIR & MITRE' }
  ]
};

export const RoadmapView: React.FC = () => {
  const { user, activeSectorId, setActiveSectorId, setActiveNodeId, setCurrentView, setSelectedTrack } = useGame();
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const selectedTrack = user.selectedTrack ?? 'core';
  const isModuleComplete = (mod: { moduleId: string; moduleNumber: number }) =>
    isModuleCompleted(mod, user.completedNodes);

  const sector0Modules = CURRICULUM_MODULES_LIST.filter((m) => (m.sectorId ?? 0) === 0);
  const sector1Modules = CURRICULUM_MODULES_LIST.filter((m) => m.sectorId === 1);
  const sector2Modules = CURRICULUM_MODULES_LIST.filter((m) => m.sectorId === 2);

  const isSector0Complete = sector0Modules.every((m) => isModuleComplete(m));
  const isSector1Complete = isSec1Completed(user.completedNodes);
  const isSector2Complete = sector2Modules.length > 0 && sector2Modules.every((m) => isModuleComplete(m));

  const completedSector0Count = sector0Modules.filter((m) => isModuleComplete(m)).length;
  const completedSector1Count = sector1Modules.filter((m) => isModuleComplete(m)).length;
  const completedSector2Count = sector2Modules.filter((m) => isModuleComplete(m)).length;

  const [selectedModuleNum, setSelectedModuleNum] = useState<number>(() => {
    const activeMod = sector0Modules.find((m) => !isModuleComplete(m));
    return activeMod ? activeMod.moduleNumber : (sector0Modules[0]?.moduleNumber || 1);
  });

  const [selectedSector1ModuleNum, setSelectedSector1ModuleNum] = useState<number>(() => {
    const activeMod = sector1Modules.find((m) => !isModuleComplete(m));
    return activeMod ? activeMod.moduleNumber : (sector1Modules[0]?.moduleNumber || 6);
  });

  const [selectedSector2ModuleNum, setSelectedSector2ModuleNum] = useState<number>(() => {
    const orderedSec2 = getModulesForTrack(selectedTrack, { sectorId: 2, includeOtherTracks: true });
    const activeMod = orderedSec2.find((m) => !isModuleComplete(m));
    return activeMod ? activeMod.moduleNumber : (orderedSec2[0]?.moduleNumber || 11);
  });

  const handleTrackSwitch = (track: SpecializationTrack) => {
    setSelectedTrack(track);
    const orderedSec2 = getModulesForTrack(track, { sectorId: 2, includeOtherTracks: true });
    const nextMod = orderedSec2.find((m) => !isModuleComplete(m)) || orderedSec2[0];
    if (nextMod) {
      setSelectedSector2ModuleNum(nextMod.moduleNumber);
    }
  };

  const affinityHint: 'blue' | 'red' | null = user.affinityStats
    ? user.affinityStats.blueScore - user.affinityStats.redScore >= 2
      ? 'blue'
      : user.affinityStats.redScore - user.affinityStats.blueScore >= 2
      ? 'red'
      : null
    : null;

  const activeModuleData = activeSectorId === 2
    ? (sector2Modules.find((m) => m.moduleNumber === selectedSector2ModuleNum) || sector2Modules[0])
    : activeSectorId === 1
    ? (sector1Modules.find((m) => m.moduleNumber === selectedSector1ModuleNum) || sector1Modules[0])
    : (sector0Modules.find((m) => m.moduleNumber === selectedModuleNum) || sector0Modules[0]);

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

  // Sector theme accent helpers
  const sectorAccentText =
    activeSectorId === 2
      ? 'text-[var(--status-warn)]'
      : activeSectorId === 1
      ? 'text-[var(--status-info)]'
      : 'text-[var(--accent)]';

  const sectorAccentBorder =
    activeSectorId === 2
      ? 'border-[var(--status-warn)]'
      : activeSectorId === 1
      ? 'border-[var(--status-info)]'
      : 'border-[var(--accent)]';

  const sectorAccentBg =
    activeSectorId === 2
      ? 'bg-[var(--status-warn)]'
      : activeSectorId === 1
      ? 'bg-[var(--status-info)]'
      : 'bg-[var(--accent)]';

  const sectorAccentBorder40 =
    activeSectorId === 2
      ? 'border-[var(--status-warn)]/40'
      : activeSectorId === 1
      ? 'border-[var(--status-info)]/40'
      : 'border-[var(--accent)]/40';

  const sectorAccentBorder50 =
    activeSectorId === 2
      ? 'border-[var(--status-warn)]/50'
      : activeSectorId === 1
      ? 'border-[var(--status-info)]/50'
      : 'border-[var(--accent)]/50';

  const sectorAccentBg50 =
    activeSectorId === 2
      ? 'bg-[var(--status-warn)]/50'
      : activeSectorId === 1
      ? 'bg-[var(--status-info)]/50'
      : 'bg-[var(--accent)]/50';

  const isCurrentSectorUnlocked =
    activeSectorId === 0
      ? true
      : activeSectorId === 1
      ? isSector0Complete
      : isSector1Complete;

  const currentSectorModules =
    activeSectorId === 2 ? sector2Modules : activeSectorId === 1 ? sector1Modules : sector0Modules;

  const currentSelectedNum =
    activeSectorId === 2
      ? selectedSector2ModuleNum
      : activeSectorId === 1
      ? selectedSector1ModuleNum
      : selectedModuleNum;

  const handleSelectModule = (num: number) => {
    sound.playBeep(980, 0.03);
    if (activeSectorId === 2) setSelectedSector2ModuleNum(num);
    else if (activeSectorId === 1) setSelectedSector1ModuleNum(num);
    else setSelectedModuleNum(num);
  };

  return (
    <div className="space-y-5 pb-16">
      {/* Sector Switcher Bar with Arrow Controls & Wheel Support */}
      <div className="relative flex items-center gap-1.5 border-b border-[var(--border-subtle)] pb-2.5">
        <button
          type="button"
          onClick={() => scrollTabs('left')}
          aria-label="Прокрутить секторы влево"
          title="Прокрутить влево"
          className="min-h-[44px] min-w-[44px] p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--accent)] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={tabsContainerRef}
          className="flex-1 flex items-center gap-2 overflow-x-auto scroll-smooth py-1 px-1 select-none"
          style={{ scrollbarWidth: 'thin' }}
        >
          {SECTORS_DATA.map((sector) => {
            const isActive = sector.id === activeSectorId;
            const isLocked =
              sector.id === 0
                ? false
                : sector.id === 1
                ? !isSector0Complete
                : sector.id === 2
                ? !isSector1Complete
                : !isSector2Complete;

            const activeClasses =
              sector.id === 2
                ? 'bg-[var(--status-warn)]/15 border-[var(--status-warn)] text-[var(--status-warn)]'
                : sector.id === 1
                ? 'bg-[var(--status-info)]/15 border-[var(--status-info)] text-[var(--status-info)]'
                : 'bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--accent)]';

            return (
              <button
                type="button"
                key={sector.id}
                onClick={() => handleSelectSector(sector.id)}
                className={`min-h-[44px] flex items-center gap-2 px-3 py-2 rounded text-xs font-mono font-bold whitespace-nowrap transition-colors border flex-shrink-0 cursor-pointer ${
                  isActive
                    ? activeClasses
                    : isLocked
                    ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isLocked && <Lock className="w-3.5 h-3.5 flex-shrink-0" />}
                <span>{sector.code}</span>
                <span>{sector.title.split('(')[0]}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollTabs('right')}
          aria-label="Прокрутить секторы вправо"
          title="Прокрутить вправо"
          className="min-h-[44px] min-w-[44px] p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--accent)] flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Sector Overview Header */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 mb-2.5">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${sectorAccentBorder} bg-[var(--bg-terminal)] ${sectorAccentText}`}>
              {currentSector.code}
            </span>
            <h2 className="font-sans text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {currentSector.title}
            </h2>
          </div>
          <div className={`text-xs font-mono font-bold ${sectorAccentText}`}>
            {activeSectorId === 0
              ? `ПРОГРЕСС: ${completedSector0Count} / 5 МОДУЛЕЙ`
              : activeSectorId === 1
              ? `ПРОГРЕСС: ${completedSector1Count} / 5 МОДУЛЕЙ`
              : activeSectorId === 2
              ? isSector1Complete
                ? `ПРОГРЕСС: ${completedSector2Count} / 5 МОДУЛЕЙ`
                : 'СТАТУС: ЗАБЛОКИРОВАНО'
              : isSector2Complete
              ? 'СТАТУС: ДОСТУП ОТКРЫТ // СКОРО'
              : 'СТАТУС: ЗАБЛОКИРОВАНО'}
          </div>
        </div>
        <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
          {currentSector.description}
        </p>
      </div>

      {/* Modular Course Card (Sectors 0, 1, 2) */}
      {activeSectorId <= 2 && activeModuleData && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-3.5">
          {/* Gating / Unlock Banner for Sectors 1 and 2 */}
          {activeSectorId > 0 && (
            isCurrentSectorUnlocked ? (
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono p-2.5 rounded bg-[var(--bg-terminal)] border ${sectorAccentBorder40} ${sectorAccentText}`}>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span className="font-bold">
                    {activeSectorId === 1
                      ? 'ДОСТУП РАЗБЛОКИРОВАН // СЕКТОР 1: СЕТЕВЫЕ ТЕХНОЛОГИИ'
                      : 'ДОСТУП РАЗБЛОКИРОВАН // СЕКТОР 2: ИНСТРУМЕНТЫ ВЗЛОМА И ФОРЕНЗИКА'}
                  </span>
                </div>
                <span className="text-xs bg-[var(--bg-elevated)] px-2 py-0.5 rounded border border-[var(--border-subtle)] self-start sm:self-auto">
                  {activeSectorId === 1
                    ? 'ДОСТУП ПОЛУЧЕН: Сектор 0 успешно зачищен'
                    : 'ДОСТУП ПОЛУЧЕН: Сектор 1 успешно зачищен'}
                </span>
              </div>
            ) : (
              <div className="border border-[var(--status-warn)]/40 bg-[var(--status-warn)]/10 p-3 rounded text-center space-y-1.5">
                <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--status-warn)] font-bold font-mono">
                  <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    {activeSectorId === 1
                      ? 'ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 0 (Fundamental IT Skills)'
                      : 'ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 1 (Networking & Traffic Analysis)'}
                  </span>
                </div>
                <p className="font-sans text-xs text-[var(--text-secondary)]">
                  {activeSectorId === 1
                    ? 'Ознакомься со структурой модулей M06..M10 ниже. Запуск уроков и сдача экзаменов откроется после сдачи M05.'
                    : 'Ознакомься со структурой модулей M11..M15 ниже. Запуск уроков и сдача экзаменов откроется после сдачи M10.'}
                </p>
              </div>
            )
          )}

          {/* Specialization Selector in Sector 2 */}
          {activeSectorId === 2 && (
            <div className="space-y-2">
              <TrackSelectorCard
                mode={isSector1Complete && selectedTrack === 'core' ? 'fork_prompt' : 'switcher'}
                selectedTrack={selectedTrack}
                isSec1Done={isSector1Complete}
                affinityHint={affinityHint}
                onSelectTrack={handleTrackSwitch}
              />
            </div>
          )}

          {/* Compact Mobile Touch Selector (M01..M05 / M06..M10 / M11..M15) */}
          <div className="grid grid-cols-5 gap-1.5 pb-2.5 border-b border-[var(--border-subtle)]">
            {(SECTOR_MODULE_SLOTS[activeSectorId] || []).map((slot) => {
              const mod = currentSectorModules.find((m) => m.moduleNumber === slot.num);
              if (!mod) return null;
              const isSelected = currentSelectedNum === slot.num;
              const isExamDone = isModuleComplete(mod);
              const modTrack = getModuleTrack(mod);
              const isInSelectedTrack = activeSectorId !== 2 || isModuleInTrack(mod, selectedTrack);
              const trackTagLabel = !isInSelectedTrack
                ? 'ДОП.'
                : modTrack === 'blue'
                ? 'BLUE'
                : modTrack === 'red'
                ? 'RED'
                : 'SHARED';

              return (
                <button
                  key={slot.num}
                  type="button"
                  onClick={() => handleSelectModule(slot.num)}
                  className={`min-h-[48px] rounded p-1.5 flex flex-col items-center justify-center transition-colors cursor-pointer border ${
                    isSelected
                      ? `${sectorAccentBg} text-[var(--accent-ink)] ${sectorAccentBorder} font-bold`
                      : isExamDone
                      ? `bg-[var(--bg-elevated)] ${sectorAccentBorder50} ${sectorAccentText}`
                      : !isInSelectedTrack
                      ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]'
                      : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs font-bold">{slot.code}</span>
                    {isExamDone && (
                      <CheckCircle2 className={`w-3.5 h-3.5 ${isSelected ? 'text-[var(--accent-ink)]' : sectorAccentText}`} />
                    )}
                  </div>
                  {activeSectorId === 2 && (
                    <span
                      className={`text-xs font-mono leading-tight ${
                        isSelected
                          ? 'text-[var(--accent-ink)]'
                          : !isInSelectedTrack
                          ? 'text-[var(--text-muted)]'
                          : modTrack === 'blue'
                          ? 'text-[var(--status-info)]'
                          : modTrack === 'red'
                          ? 'text-[var(--status-danger)]'
                          : 'text-[var(--status-warn)]'
                      }`}
                    >
                      {trackTagLabel}
                    </span>
                  )}
                  <span className="text-xs font-mono leading-tight">
                    {isExamDone ? 'СДАН' : 'АКТИВ'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Module Passport Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2.5">
              <span className={`p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] ${sectorAccentText}`}>
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <span className={`text-xs font-mono font-bold uppercase tracking-wider block ${sectorAccentText}`}>
                  {activeSectorId === 0
                    ? `ФЛАГМАНСКИЙ МОДУЛЬ ${activeModuleData.moduleNumber} // СЕКТОР 0 (CORE FUNDAMENTALS)`
                    : activeSectorId === 1
                    ? `МОДУЛЬ ${activeModuleData.moduleNumber} // СЕКТОР 1 (NETWORKING)`
                    : `ФЛАГМАНСКИЙ МОДУЛЬ ${activeModuleData.moduleNumber} // СЕКТОР 2 (HACKING TOOLS & DFIR)`}
                </span>
                <h3 className="font-sans text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  {activeModuleData.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={!isCurrentSectorUnlocked}
              onClick={() => {
                const incompleteLesson = activeModuleData.lessons.find((l) => !user.completedNodes.includes(l.lessonId));
                if (incompleteLesson) {
                  handleOpenModularLesson(incompleteLesson.lessonId);
                } else {
                  handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`);
                }
              }}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 font-mono font-bold px-3.5 py-2 rounded text-xs transition-opacity self-start sm:self-auto ${
                isCurrentSectorUnlocked
                  ? `${sectorAccentBg} text-[var(--accent-ink)] hover:opacity-90 cursor-pointer`
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed opacity-60'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {activeModuleData.lessons.some((l) => user.completedNodes.includes(l.lessonId))
                ? `ПРОДОЛЖИТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`
                : `ОТКРЫТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`}
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-sans leading-relaxed">
            {activeModuleData.subtitle}
          </p>

          {/* Module Metrics Row */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-secondary)] bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--border-subtle)]">
            <span className="bg-[var(--bg-elevated)] px-2 py-1 rounded border border-[var(--border-subtle)] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {activeModuleData.estimatedMinutes} МИН
            </span>
            <span className="bg-[var(--bg-elevated)] px-2 py-1 rounded border border-[var(--border-subtle)]">
              УРОКОВ: {activeModuleData.lessons.filter((l) => user.completedNodes.includes(l.lessonId)).length} / {activeModuleData.lessons.length}
            </span>
            <span className="bg-[var(--bg-elevated)] px-2 py-1 rounded border border-[var(--border-subtle)] flex items-center gap-1">
              АТТЕСТАЦИЯ:
              {isModuleComplete(activeModuleData) ? (
                <span className={`${sectorAccentText} font-bold ml-1`}>СДАНА (+XP)</span>
              ) : (
                <span className="text-[var(--text-secondary)] ml-1">ТРЕБУЕТСЯ</span>
              )}
            </span>
          </div>

          {/* Lessons List Chips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {activeModuleData.lessons.map((lesson) => {
              const isLessonDone = user.completedNodes.includes(lesson.lessonId);
              return (
                <button
                  key={lesson.lessonId}
                  type="button"
                  disabled={!isCurrentSectorUnlocked}
                  onClick={() => handleOpenModularLesson(lesson.lessonId)}
                  className={`min-h-[44px] p-2.5 rounded border text-left flex items-center justify-between text-xs transition-colors ${
                    !isCurrentSectorUnlocked
                      ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-60'
                      : isLessonDone
                      ? `bg-[var(--bg-elevated)] ${sectorAccentBorder50} ${sectorAccentText} cursor-pointer`
                      : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2 font-sans font-medium">
                    {isLessonDone ? (
                      <CheckCircle2 className={`w-4 h-4 ${sectorAccentText} flex-shrink-0`} />
                    ) : (
                      <span className={`w-2 h-2 rounded-full ${sectorAccentBg50} flex-shrink-0`} />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </div>
                  <span className="text-xs text-[var(--text-secondary)] font-mono flex-shrink-0">
                    {lesson.screens.length} экр.
                  </span>
                </button>
              );
            })}

            {/* Exam Chip */}
            <button
              type="button"
              disabled={!isCurrentSectorUnlocked}
              onClick={() =>
                handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`)
              }
              className={`min-h-[44px] p-2.5 rounded border text-left flex items-center justify-between text-xs transition-colors ${
                !isCurrentSectorUnlocked
                  ? 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-60'
                  : isModuleComplete(activeModuleData)
                  ? 'bg-[var(--bg-elevated)] border-[var(--status-info)]/50 text-[var(--status-info)] cursor-pointer'
                  : 'bg-[var(--bg-terminal)] border-[var(--status-info)]/30 text-[var(--status-info)] hover:bg-[var(--status-info)]/10 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2 font-sans font-bold">
                <Award className="w-4 h-4 text-[var(--status-info)] flex-shrink-0" />
                <span>Финальный экзамен модуля</span>
              </div>
              <span className="text-xs font-mono bg-[var(--status-info)]/10 px-2 py-0.5 rounded border border-[var(--status-info)]/30 text-[var(--status-info)] flex-shrink-0">
                {activeModuleData.quiz.length} вопр. (+{activeModuleData.examXp || 250} XP)
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sector Boss Raid Card (SEC-0, SEC-1, SEC-2) */}
      {activeSectorId <= 2 && currentSector.bossChallenge && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded bg-[var(--status-danger)]/15 border border-[var(--status-danger)]/30 text-[var(--status-danger)]">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div>
                <span className="text-xs font-mono font-bold text-[var(--status-danger)] uppercase tracking-wider block">
                  ФИНАЛЬНЫЙ БОСС-РЕЙД СЕКТОРА {activeSectorId}
                </span>
                <h3 className="font-sans text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  {currentSector.bossChallenge.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={!isCurrentSectorUnlocked}
              onClick={() => handleStartBossRaid(activeSectorId)}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded text-xs font-mono font-bold transition-opacity ${
                !isCurrentSectorUnlocked
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed opacity-60'
                  : 'bg-[var(--status-danger)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {user.completedNodes.includes(`boss_fight_${activeSectorId}`)
                ? `ПОВТОРИТЬ БОСС-РЕЙД СЕКТОРА ${activeSectorId}`
                : `ЗАПУСТИТЬ БОСС-РЕЙД СЕКТОРА ${activeSectorId}`}
            </button>
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] font-sans leading-relaxed">
            {currentSector.bossChallenge.scenario}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--border-subtle)]">
            <span className="bg-[var(--status-danger)]/10 text-[var(--status-danger)] px-2 py-0.5 rounded border border-[var(--status-danger)]/30 font-bold">
              РЕЙД-ИНЦИДЕНТ: +300 XP
            </span>
            <span className="text-[var(--text-secondary)]">
              ВОПРОСОВ: {currentSector.bossChallenge.questions.length} + ИТОГОВЫЙ ОТЧЕТ (INCIDENT REPORT)
            </span>
            <span className="ml-auto">
              {user.completedNodes.includes(`boss_fight_${activeSectorId}`) ? (
                <span className="text-[var(--status-success)] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> РЕЙД СДАН
                </span>
              ) : (
                <span className="text-[var(--status-warn)] font-bold">НЕ ЗАВЕРШЕНО</span>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Higher Sectors Placeholder (SEC-3, SEC-4) */}
      {activeSectorId > 2 && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 rounded text-center space-y-3 max-w-xl mx-auto my-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded bg-[var(--bg-terminal)] border border-[var(--border-strong)] text-[var(--accent)]">
            {isSector2Complete ? (
              <CheckCircle2 className="w-6 h-6 text-[var(--accent)]" />
            ) : (
              <Lock className="w-6 h-6" />
            )}
          </div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] uppercase font-mono">
            {currentSector.title} // {isSector2Complete ? 'ДОСТУП РАЗБЛОКИРОВАН' : 'ЗАБЛОКИРОВАНО'}
          </h3>
          <p className="font-sans text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
            {currentSector.description}
          </p>
          <div className="text-xs font-mono text-[var(--accent)] bg-[var(--bg-terminal)] py-2 px-3 rounded inline-block border border-[var(--border-subtle)]">
            {isSector2Complete
              ? 'ДОСТУП ПОЛУЧЕН: Сектор 2 успешно зачищен. Лаборатории следующего сектора находятся в подготовке.'
              : 'ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 2 (Hacking Tools & DFIR)'}
          </div>
        </div>
      )}
    </div>
  );
};
