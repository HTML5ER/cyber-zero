import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { SECTORS_DATA } from '../data/roadmapData';
import { CURRICULUM_MODULES_LIST } from '../data/curriculumRegistry';
import { sound } from '../utils/soundEffects';
import { CheckCircle2, Lock, Play, ChevronLeft, ChevronRight, BookOpen, Award, ShieldAlert } from 'lucide-react';

export const RoadmapView: React.FC = () => {
  const { user, activeSectorId, setActiveSectorId, setActiveNodeId, setCurrentView } = useGame();
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const isModuleComplete = (mod: { moduleId: string; moduleNumber: number }) => {
    const pad = String(mod.moduleNumber).padStart(2, '0');
    const raw = String(mod.moduleNumber);
    return (
      user.completedNodes.includes(mod.moduleId) ||
      user.completedNodes.includes(`module_${pad}_quiz`) ||
      user.completedNodes.includes(`module_${raw}_quiz`) ||
      user.completedNodes.includes(`module_quiz_${pad}`) ||
      user.completedNodes.includes(`module_quiz_${raw}`) ||
      user.completedNodes.includes(`module_0${mod.moduleNumber}_quiz`)
    );
  };

  const sector0Modules = CURRICULUM_MODULES_LIST.filter((m) => (m.sectorId ?? 0) === 0);
  const sector1Modules = CURRICULUM_MODULES_LIST.filter((m) => m.sectorId === 1);
  const sector2Modules = CURRICULUM_MODULES_LIST.filter((m) => m.sectorId === 2);

  const isSector0Complete = sector0Modules.every((m) => isModuleComplete(m));
  const isSector1Complete = sector1Modules.length > 0 && sector1Modules.every((m) => isModuleComplete(m));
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
    const activeMod = sector2Modules.find((m) => !isModuleComplete(m));
    return activeMod ? activeMod.moduleNumber : (sector2Modules[0]?.moduleNumber || 11);
  });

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

  return (
    <div className="space-y-6 pb-16">
      {/* Sector Switcher Bar with Arrow Controls & Wheel Support */}
      <div className="relative flex items-center gap-1 border-b border-[#00ff66]/20 pb-2">
        {/* Scroll Left Button */}
        <button
          type="button"
          onClick={() => scrollTabs('left')}
          aria-label="Прокрутить секторы влево"
          title="Прокрутить влево"
          className="p-1.5 rounded bg-black/60 border border-[#00ff66]/30 hover:border-[#00ff66] text-[#00ff66] hover:bg-[#00ff66]/20 transition-colors flex-shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scrollable Tabs Container */}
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
            return (
              <button
                type="button"
                key={sector.id}
                onClick={() => handleSelectSector(sector.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded text-xs font-mono font-bold whitespace-nowrap transition-all border flex-shrink-0 cursor-pointer ${
                  isActive
                    ? sector.id === 2
                      ? 'bg-[#ffb000]/20 border-[#ffb000] text-[#ffb000] shadow-[0_0_10px_rgba(255,176,0,0.2)]'
                      : sector.id === 1
                      ? 'bg-[#00e5ff]/20 border-[#00e5ff] text-[#00e5ff] shadow-[0_0_10px_rgba(0,229,255,0.2)]'
                      : 'bg-[#00ff66]/20 border-[#00ff66] text-[#00ff66] shadow-[0_0_10px_rgba(0,255,102,0.2)]'
                    : isLocked
                    ? 'bg-black/30 border-gray-800 text-gray-500 hover:border-gray-600 hover:text-gray-300'
                    : sector.id === 2
                    ? 'bg-[#140d00] border-[#ffb000]/20 text-[#ffb000]/60 hover:text-[#ffb000] hover:border-[#ffb000]/40'
                    : sector.id === 1
                    ? 'bg-[#001720] border-[#00e5ff]/20 text-[#00e5ff]/60 hover:text-[#00e5ff] hover:border-[#00e5ff]/40'
                    : 'bg-[#020804] border-[#00ff66]/20 text-[#00ff66]/60 hover:text-[#00ff66] hover:border-[#00ff66]/40'
                }`}
              >
                {isLocked && <Lock className="w-3.5 h-3.5 flex-shrink-0" />}
                <span>{sector.code}</span>
                <span>{sector.title.split('(')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Scroll Right Button */}
        <button
          type="button"
          onClick={() => scrollTabs('right')}
          aria-label="Прокрутить секторы вправо"
          title="Прокрутить вправо"
          className="p-1.5 rounded bg-black/60 border border-[#00ff66]/30 hover:border-[#00ff66] text-[#00ff66] hover:bg-[#00ff66]/20 transition-colors flex-shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Sector Overview Header */}
      <div className={`border p-4 rounded ${activeSectorId === 2 ? 'border-[#ffb000]/30 bg-[#140d00]' : activeSectorId === 1 ? 'border-[#00e5ff]/30 bg-[#001117]' : 'border-[#00ff66]/30 bg-[#020804]'}`}>
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2 mb-2 ${activeSectorId === 2 ? 'border-[#ffb000]/20' : activeSectorId === 1 ? 'border-[#00e5ff]/20' : 'border-[#00ff66]/20'}`}>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold px-2 py-0.5 rounded border ${activeSectorId === 2 ? 'bg-[#ffb000]/10 text-[#ffb000] border-[#ffb000]/30' : activeSectorId === 1 ? 'bg-[#00e5ff]/10 text-[#00e5ff] border-[#00e5ff]/30' : 'bg-[#00ff66]/10 text-[#00ff66] border-[#00ff66]/30'}`}>
              {currentSector.code}
            </span>
            <h2 className={`text-base sm:text-lg font-bold ${activeSectorId === 2 ? 'text-[#fff1cc]' : activeSectorId === 1 ? 'text-[#c2f7ff]' : 'text-[#caffd8]'}`}>
              {currentSector.title}
            </h2>
          </div>
          <div className={`text-xs font-mono ${activeSectorId === 2 ? 'text-[#ffb000]/80' : activeSectorId === 1 ? 'text-[#00e5ff]/80' : 'text-[#00ff66]/60'}`}>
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
        <p className={`text-xs ${activeSectorId === 2 ? 'text-[#ffb000]/70' : activeSectorId === 1 ? 'text-[#00e5ff]/70' : 'text-[#00ff66]/70'}`}>
          {currentSector.description}
        </p>
      </div>

      {/* Sector 0 Modular Course: Modules 1..5 (Fundamental IT Skills) */}
      {activeSectorId === 0 && (
        <div className="border border-[#00ff66]/50 bg-[#020d05] p-4 rounded-lg shadow-[0_0_15px_rgba(0,255,102,0.15)] space-y-3">
          {/* M01..M05 Compact Mobile Touch Selector */}
          <div className="grid grid-cols-5 gap-1.5 pb-2 border-b border-[#00ff66]/20">
            {[
              { num: 1, code: 'M01', title: 'Основы ИБ' },
              { num: 2, code: 'M02', title: 'Атаки и техники' },
              { num: 3, code: 'M03', title: 'Защита данных' },
              { num: 4, code: 'M04', title: 'Защита организации' },
              { num: 5, code: 'M05', title: 'Право и карьера' }
            ].map((slot) => {
              const mod = sector0Modules.find((m) => m.moduleNumber === slot.num);
              const isAvailable = Boolean(mod);
              const isSelected = selectedModuleNum === slot.num;
              const isExamDone = mod && isModuleComplete(mod);

              if (isAvailable && mod) {
                return (
                  <button
                    key={slot.num}
                    type="button"
                    onClick={() => {
                      sound.playBeep(980, 0.03);
                      setSelectedModuleNum(slot.num);
                    }}
                    className={`min-h-[46px] rounded p-1 flex flex-col items-center justify-center transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#00ff66] text-black border-[#00ff66] font-bold shadow-[0_0_12px_rgba(0,255,102,0.4)]'
                        : isExamDone
                        ? 'bg-[#00170a] border-[#00ff66]/50 text-[#00ff66] hover:bg-[#00ff66]/10'
                        : 'bg-black/70 border-white/10 text-gray-300 hover:border-[#00ff66]/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs font-bold">{slot.code}</span>
                      {isExamDone && (
                        <CheckCircle2 className={`w-3 h-3 ${isSelected ? 'text-black' : 'text-[#00ff66]'}`} />
                      )}
                    </div>
                    <span className="text-[9px] font-mono opacity-80 leading-tight">
                      {isExamDone ? 'СДАН ✓' : 'АКТИВЕН'}
                    </span>
                  </button>
                );
              }

              return null;
            })}
          </div>

          {/* Module Passport Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00ff66]/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-[#00ff66]/20 text-[#00ff66]">
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#00ff66] uppercase tracking-wider block">
                  ФЛАГМАНСКИЙ МОДУЛЬ {activeModuleData.moduleNumber} // СЕКТОР 0 (CORE FUNDAMENTALS)
                </span>
                <h3 className="text-sm sm:text-base font-bold text-[#caffd8]">
                  {activeModuleData.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const incompleteLesson = activeModuleData.lessons.find((l) => !user.completedNodes.includes(l.lessonId));
                if (incompleteLesson) {
                  handleOpenModularLesson(incompleteLesson.lessonId);
                } else {
                  handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`);
                }
              }}
              className="flex items-center gap-1.5 bg-[#00ff66] text-black font-bold px-3 py-1.5 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.3)] self-start sm:self-auto"
            >
              <Play className="w-3.5 h-3.5 fill-black" />
              {activeModuleData.lessons.some((l) => user.completedNodes.includes(l.lessonId))
                ? `ПРОДОЛЖИТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`
                : `ОТКРЫТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`}
            </button>
          </div>

          <p className="text-xs text-gray-300 font-sans leading-relaxed">
            {activeModuleData.subtitle}
          </p>

          {/* Module Metrics Row */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#00ff66]/80 bg-black/40 p-2 rounded border border-white/5">
            <span className="bg-[#00ff66]/10 px-2 py-0.5 rounded border border-[#00ff66]/20">
              ⏱ {activeModuleData.estimatedMinutes} МИН
            </span>
            <span className="bg-[#00ff66]/10 px-2 py-0.5 rounded border border-[#00ff66]/20">
              УРОКОВ: {activeModuleData.lessons.filter((l) => user.completedNodes.includes(l.lessonId)).length} / {activeModuleData.lessons.length}
            </span>
            <span className="bg-[#00ff66]/10 px-2 py-0.5 rounded border border-[#00ff66]/20">
              АТТЕСТАЦИЯ:{' '}
              {isModuleComplete(activeModuleData) ? (
                <span className="text-[#00ff66] font-bold">СДАНА (+XP) ✓</span>
              ) : (
                <span className="text-gray-400">ТРЕБУЕТСЯ</span>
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
                  onClick={() => handleOpenModularLesson(lesson.lessonId)}
                  className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all cursor-pointer ${
                    isLessonDone
                      ? 'bg-[#00170a] border-[#00ff66]/40 text-[#00ff66]'
                      : 'bg-black/60 border-white/10 text-gray-300 hover:border-[#00ff66]/40 hover:bg-[#00ff66]/5'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-1">
                    {isLessonDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00ff66] flex-shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#00ff66]/40 flex-shrink-0" />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </div>
                  <span className="text-[10px] text-gray-500 font-sans flex-shrink-0">
                    {lesson.screens.length} экр.
                  </span>
                </button>
              );
            })}

            {/* Exam Chip */}
            <button
              type="button"
              onClick={() =>
                handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`)
              }
              className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all cursor-pointer ${
                isModuleComplete(activeModuleData)
                  ? 'bg-[#001720] border-[#00e5ff]/40 text-[#00e5ff]'
                  : 'bg-black/60 border-[#00e5ff]/20 text-[#00e5ff]/80 hover:bg-[#00e5ff]/10'
              }`}
            >
              <div className="flex items-center gap-2">
                <Award className="w-3.5 h-3.5 text-[#00e5ff]" />
                <span className="font-bold">Финальный экзамен модуля</span>
              </div>
              <span className="text-[10px] bg-[#00e5ff]/10 px-1.5 py-0.5 rounded border border-[#00e5ff]/30 text-[#00e5ff]">
                {activeModuleData.quiz.length} вопр. (+{activeModuleData.examXp || 250} XP)
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sector 1 Modular Course: Modules 6..10 (Networking & Traffic Analysis) */}
      {activeSectorId === 1 && (
        <div className="border border-[#00e5ff]/50 bg-[#00141b] p-4 rounded-lg shadow-[0_0_15px_rgba(0,229,255,0.15)] space-y-3">
          {/* Top Status Banner */}
          {isSector0Complete ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs font-mono p-2.5 rounded bg-[#001f29] border border-[#00e5ff]/30 text-[#00e5ff]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00e5ff] flex-shrink-0" />
                <span className="font-bold">ДОСТУП РАЗБЛОКИРОВАН // СЕКТОР 1: СЕТЕВЫЕ ТЕХНОЛОГИИ</span>
              </div>
              <span className="text-[10px] bg-[#00e5ff]/20 px-2 py-0.5 rounded border border-[#00e5ff]/40 self-start sm:self-auto">
                ДОСТУП ПОЛУЧЕН: Сектор 0 успешно зачищен
              </span>
            </div>
          ) : (
            <div className="border border-[#ffb000]/40 bg-[#1f1500] p-3 rounded text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1.5 text-xs text-[#ffb000] font-bold font-mono">
                <Lock className="w-3.5 h-3.5" />
                ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 0 (Fundamental IT Skills)
              </div>
              <p className="text-[11px] text-gray-300">
                Ознакомься со структурой модулей M06..M10 ниже. Запуск уроков и сдача экзаменов откроется после сдачи M05.
              </p>
            </div>
          )}

          {/* M06..M10 Compact Mobile Touch Selector */}
          <div className="grid grid-cols-5 gap-1.5 pb-2 border-b border-[#00e5ff]/20">
            {[
              { num: 6, code: 'M06', title: 'Архитектура сетей' },
              { num: 7, code: 'M07', title: 'IP, CIDR, ARP' },
              { num: 8, code: 'M08', title: 'Протоколы и DNS' },
              { num: 9, code: 'M09', title: 'Nmap и разведка' },
              { num: 10, code: 'M10', title: 'Трафик и пивотинг' }
            ].map((slot) => {
              const mod = sector1Modules.find((m) => m.moduleNumber === slot.num);
              const isAvailable = Boolean(mod);
              const isSelected = selectedSector1ModuleNum === slot.num;
              const isExamDone = mod && isModuleComplete(mod);

              if (isAvailable && mod) {
                return (
                  <button
                    key={slot.num}
                    type="button"
                    onClick={() => {
                      sound.playBeep(980, 0.03);
                      setSelectedSector1ModuleNum(slot.num);
                    }}
                    className={`min-h-[46px] rounded p-1 flex flex-col items-center justify-center transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#00e5ff] text-black border-[#00e5ff] font-bold shadow-[0_0_12px_rgba(0,229,255,0.4)]'
                        : isExamDone
                        ? 'bg-[#00222b] border-[#00e5ff]/50 text-[#00e5ff] hover:bg-[#00e5ff]/10'
                        : 'bg-black/70 border-white/10 text-gray-300 hover:border-[#00e5ff]/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs font-bold">{slot.code}</span>
                      {isExamDone && (
                        <CheckCircle2 className={`w-3 h-3 ${isSelected ? 'text-black' : 'text-[#00e5ff]'}`} />
                      )}
                    </div>
                    <span className="text-[9px] font-mono opacity-80 leading-tight">
                      {isExamDone ? 'СДАН ✓' : 'АКТИВЕН'}
                    </span>
                  </button>
                );
              }

              return null;
            })}
          </div>

          {/* Module Passport Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00e5ff]/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-[#00e5ff]/20 text-[#00e5ff]">
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#00e5ff] uppercase tracking-wider block">
                  МОДУЛЬ {activeModuleData.moduleNumber} // СЕКТОР 1 (HTB CJCA / CPTS)
                </span>
                <h3 className="text-sm sm:text-base font-bold text-[#c2f7ff]">
                  {activeModuleData.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={!isSector0Complete}
              onClick={() => {
                const incompleteLesson = activeModuleData.lessons.find((l) => !user.completedNodes.includes(l.lessonId));
                if (incompleteLesson) {
                  handleOpenModularLesson(incompleteLesson.lessonId);
                } else {
                  handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`);
                }
              }}
              className={`flex items-center gap-1.5 font-bold px-3 py-1.5 rounded text-xs transition-all self-start sm:self-auto ${
                isSector0Complete
                  ? 'bg-[#00e5ff] text-black hover:bg-[#c2f7ff] cursor-pointer shadow-[0_0_10px_rgba(0,229,255,0.3)]'
                  : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {activeModuleData.lessons.some((l) => user.completedNodes.includes(l.lessonId))
                ? `ПРОДОЛЖИТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`
                : `ОТКРЫТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`}
            </button>
          </div>

          <p className="text-xs text-gray-300 font-sans leading-relaxed">
            {activeModuleData.subtitle}
          </p>

          {/* Module Metrics Row */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#00e5ff]/80 bg-black/40 p-2 rounded border border-white/5">
            <span className="bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/20">
              ⏱ {activeModuleData.estimatedMinutes} МИН
            </span>
            <span className="bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/20">
              УРОКОВ: {activeModuleData.lessons.filter((l) => user.completedNodes.includes(l.lessonId)).length} / {activeModuleData.lessons.length}
            </span>
            <span className="bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/20">
              АТТЕСТАЦИЯ:{' '}
              {isModuleComplete(activeModuleData) ? (
                <span className="text-[#00e5ff] font-bold">СДАНА (+XP) ✓</span>
              ) : (
                <span className="text-gray-400">ТРЕБУЕТСЯ</span>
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
                  disabled={!isSector0Complete}
                  onClick={() => handleOpenModularLesson(lesson.lessonId)}
                  className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all ${
                    !isSector0Complete
                      ? 'bg-black/30 border-white/5 text-gray-500 cursor-not-allowed opacity-60'
                      : isLessonDone
                      ? 'bg-[#00222b] border-[#00e5ff]/40 text-[#00e5ff] cursor-pointer'
                      : 'bg-black/60 border-white/10 text-gray-300 hover:border-[#00e5ff]/40 hover:bg-[#00e5ff]/5 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-1">
                    {isLessonDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00e5ff] flex-shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#00e5ff]/40 flex-shrink-0" />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </div>
                  <span className="text-[10px] text-gray-500 font-sans flex-shrink-0">
                    {lesson.screens.length} экр.
                  </span>
                </button>
              );
            })}

            {/* Exam Chip */}
            <button
              type="button"
              disabled={!isSector0Complete}
              onClick={() =>
                handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`)
              }
              className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all ${
                !isSector0Complete
                  ? 'bg-black/30 border-white/5 text-gray-500 cursor-not-allowed opacity-60'
                  : isModuleComplete(activeModuleData)
                  ? 'bg-[#00222b] border-[#00e5ff]/40 text-[#00e5ff] cursor-pointer'
                  : 'bg-black/60 border-[#00e5ff]/20 text-[#00e5ff]/80 hover:bg-[#00e5ff]/10 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2">
                <Award className="w-3.5 h-3.5 text-[#00e5ff]" />
                <span className="font-bold">Финальный экзамен модуля</span>
              </div>
              <span className="text-[10px] bg-[#00e5ff]/10 px-1.5 py-0.5 rounded border border-[#00e5ff]/30 text-[#00e5ff]">
                {activeModuleData.quiz.length} вопр. (+{activeModuleData.examXp || 400} XP)
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sector 2 Modular Course: Modules 11..15 (Hacking Tools & Digital Forensics) */}
      {activeSectorId === 2 && (
        <div className="border border-[#ffb000]/50 bg-[#140d00] p-4 rounded-lg shadow-[0_0_15px_rgba(255,176,0,0.15)] space-y-3">
          {/* Top Status Banner */}
          {isSector1Complete ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs font-mono p-2.5 rounded bg-[#1f1500] border border-[#ffb000]/30 text-[#ffb000]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#ffb000] flex-shrink-0" />
                <span className="font-bold">ДОСТУП РАЗБЛОКИРОВАН // СЕКТОР 2: ИНСТРУМЕНТЫ ВЗЛОМА И ФОРЕНЗИКА</span>
              </div>
              <span className="text-[10px] bg-[#ffb000]/20 px-2 py-0.5 rounded border border-[#ffb000]/40 self-start sm:self-auto">
                ДОСТУП ПОЛУЧЕН: Сектор 1 успешно зачищен
              </span>
            </div>
          ) : (
            <div className="border border-[#ffb000]/40 bg-[#1f1500] p-3 rounded text-center space-y-1.5">
              <div className="flex items-center justify-center gap-1.5 text-xs text-[#ffb000] font-bold font-mono">
                <Lock className="w-3.5 h-3.5" />
                ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 1 (Networking & Traffic Analysis)
              </div>
              <p className="text-[11px] text-gray-300">
                Ознакомься со структурой модулей M11..M15 ниже. Запуск уроков и сдача экзаменов откроется после сдачи M10.
              </p>
            </div>
          )}

          {/* M11..M15 Compact Mobile Touch Selector */}
          <div className="grid grid-cols-5 gap-1.5 pb-2 border-b border-[#ffb000]/20">
            {[
              { num: 11, code: 'M11', title: 'Linux Privesc' },
              { num: 12, code: 'M12', title: 'Windows & AD' },
              { num: 13, code: 'M13', title: 'Shells & Metasploit' },
              { num: 14, code: 'M14', title: 'Passwords & PtH' },
              { num: 15, code: 'M15', title: 'DFIR & MITRE' }
            ].map((slot) => {
              const mod = sector2Modules.find((m) => m.moduleNumber === slot.num);
              const isAvailable = Boolean(mod);
              const isSelected = selectedSector2ModuleNum === slot.num;
              const isExamDone = mod && isModuleComplete(mod);

              if (isAvailable && mod) {
                return (
                  <button
                    key={slot.num}
                    type="button"
                    onClick={() => {
                      sound.playBeep(980, 0.03);
                      setSelectedSector2ModuleNum(slot.num);
                    }}
                    className={`min-h-[46px] rounded p-1 flex flex-col items-center justify-center transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#ffb000] text-black border-[#ffb000] font-bold shadow-[0_0_12px_rgba(255,176,0,0.4)]'
                        : isExamDone
                        ? 'bg-[#291a00] border-[#ffb000]/50 text-[#ffb000] hover:bg-[#ffb000]/10'
                        : 'bg-black/70 border-white/10 text-gray-300 hover:border-[#ffb000]/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs font-bold">{slot.code}</span>
                      {isExamDone && (
                        <CheckCircle2 className={`w-3 h-3 ${isSelected ? 'text-black' : 'text-[#ffb000]'}`} />
                      )}
                    </div>
                    <span className="text-[9px] font-mono opacity-80 leading-tight">
                      {isExamDone ? 'СДАН ✓' : 'АКТИВЕН'}
                    </span>
                  </button>
                );
              }

              return null;
            })}
          </div>

          {/* Module Passport Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#ffb000]/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-[#ffb000]/20 text-[#ffb000]">
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#ffb000] uppercase tracking-wider block">
                  ФЛАГМАНСКИЙ МОДУЛЬ {activeModuleData.moduleNumber} // СЕКТОР 2 (HACKING TOOLS & DFIR)
                </span>
                <h3 className="text-sm sm:text-base font-bold text-[#fff1cc]">
                  {activeModuleData.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={!isSector1Complete}
              onClick={() => {
                const incompleteLesson = activeModuleData.lessons.find((l) => !user.completedNodes.includes(l.lessonId));
                if (incompleteLesson) {
                  handleOpenModularLesson(incompleteLesson.lessonId);
                } else {
                  handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`);
                }
              }}
              className={`flex items-center gap-1.5 font-bold px-3 py-1.5 rounded text-xs transition-all self-start sm:self-auto ${
                !isSector1Complete
                  ? 'bg-black/40 text-gray-500 border border-white/10 cursor-not-allowed opacity-60'
                  : 'bg-[#ffb000] text-black hover:bg-[#fff1cc] cursor-pointer shadow-[0_0_10px_rgba(255,176,0,0.3)]'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {activeModuleData.lessons.some((l) => user.completedNodes.includes(l.lessonId))
                ? `ПРОДОЛЖИТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`
                : `ОТКРЫТЬ МОДУЛЬ ${activeModuleData.moduleNumber}`}
            </button>
          </div>

          <p className="text-xs text-gray-300 font-sans leading-relaxed">
            {activeModuleData.subtitle}
          </p>

          {/* Module Metrics Row */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#ffb000]/80 bg-black/40 p-2 rounded border border-white/5">
            <span className="bg-[#ffb000]/10 px-2 py-0.5 rounded border border-[#ffb000]/20">
              ⏱ {activeModuleData.estimatedMinutes} МИН
            </span>
            <span className="bg-[#ffb000]/10 px-2 py-0.5 rounded border border-[#ffb000]/20">
              УРОКОВ: {activeModuleData.lessons.filter((l) => user.completedNodes.includes(l.lessonId)).length} / {activeModuleData.lessons.length}
            </span>
            <span className="bg-[#ffb000]/10 px-2 py-0.5 rounded border border-[#ffb000]/20">
              АТТЕСТАЦИЯ:{' '}
              {isModuleComplete(activeModuleData) ? (
                <span className="text-[#ffb000] font-bold">СДАНА (+XP) ✓</span>
              ) : (
                <span className="text-gray-400">ТРЕБУЕТСЯ</span>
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
                  disabled={!isSector1Complete}
                  onClick={() => handleOpenModularLesson(lesson.lessonId)}
                  className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all ${
                    !isSector1Complete
                      ? 'bg-black/30 border-white/5 text-gray-500 cursor-not-allowed opacity-60'
                      : isLessonDone
                      ? 'bg-[#291a00] border-[#ffb000]/40 text-[#ffb000] cursor-pointer'
                      : 'bg-black/60 border-white/10 text-gray-300 hover:border-[#ffb000]/40 hover:bg-[#ffb000]/5 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-1">
                    {isLessonDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#ffb000] flex-shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#ffb000]/40 flex-shrink-0" />
                    )}
                    <span className="truncate">{lesson.title}</span>
                  </div>
                  <span className="text-[10px] text-gray-500 font-sans flex-shrink-0">
                    {lesson.screens.length} экр.
                  </span>
                </button>
              );
            })}

            {/* Exam Chip */}
            <button
              type="button"
              disabled={!isSector1Complete}
              onClick={() =>
                handleOpenModularLesson(`module_${String(activeModuleData.moduleNumber).padStart(2, '0')}_quiz`)
              }
              className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all ${
                !isSector1Complete
                  ? 'bg-black/30 border-white/5 text-gray-500 cursor-not-allowed opacity-60'
                  : isModuleComplete(activeModuleData)
                  ? 'bg-[#291a00] border-[#ffb000]/40 text-[#ffb000] cursor-pointer'
                  : 'bg-black/60 border-[#ffb000]/20 text-[#ffb000]/80 hover:bg-[#ffb000]/10 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2">
                <Award className="w-3.5 h-3.5 text-[#ffb000]" />
                <span className="font-bold">Финальный экзамен модуля</span>
              </div>
              <span className="text-[10px] bg-[#ffb000]/10 px-1.5 py-0.5 rounded border border-[#ffb000]/30 text-[#ffb000]">
                {activeModuleData.quiz.length} вопр. (+{activeModuleData.examXp || 450} XP)
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sector Boss Raid Card (SEC-0, SEC-1, SEC-2) */}
      {activeSectorId <= 2 && currentSector.bossChallenge && (
        <div
          className={`border p-4 rounded-lg space-y-3 ${
            activeSectorId === 2
              ? 'border-[#ffb000]/50 bg-[#140d00] shadow-[0_0_15px_rgba(255,176,0,0.15)]'
              : activeSectorId === 1
              ? 'border-[#00e5ff]/50 bg-[#00141b] shadow-[0_0_15px_rgba(0,229,255,0.15)]'
              : 'border-[#ff3366]/50 bg-[#140206] shadow-[0_0_15px_rgba(255,51,102,0.15)]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-[#ff3366]/20 text-[#ff3366]">
                <ShieldAlert className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-mono font-bold text-[#ff3366] uppercase tracking-wider block">
                  ФИНАЛЬНЫЙ БОСС-РЕЙД СЕКТОРА {activeSectorId}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-[#caffd8]">
                  {currentSector.bossChallenge.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              disabled={
                (activeSectorId === 1 && !isSector0Complete) ||
                (activeSectorId === 2 && !isSector1Complete)
              }
              onClick={() => handleStartBossRaid(activeSectorId)}
              className={`flex items-center justify-center gap-2 px-4 py-2 rounded text-xs font-mono font-bold transition-all ${
                (activeSectorId === 1 && !isSector0Complete) ||
                (activeSectorId === 2 && !isSector1Complete)
                  ? 'bg-black/40 text-gray-500 border border-white/10 cursor-not-allowed opacity-60'
                  : 'bg-[#ff3366] text-white hover:bg-[#ff6688] cursor-pointer shadow-[0_0_12px_rgba(255,51,102,0.4)]'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {user.completedNodes.includes(`boss_fight_${activeSectorId}`)
                ? `ПОВТОРИТЬ БОСС-РЕЙД СЕКТОРА ${activeSectorId}`
                : `ЗАПУСТИТЬ БОСС-РЕЙД СЕКТОРА ${activeSectorId}`}
            </button>
          </div>

          <p className="text-xs text-gray-300 font-sans leading-relaxed">
            {currentSector.bossChallenge.scenario}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono bg-black/40 p-2 rounded border border-white/5">
            <span className="bg-[#ff3366]/10 text-[#ff3366] px-2 py-0.5 rounded border border-[#ff3366]/20 font-bold">
              РЕЙД-ИНЦИДЕНТ: +300 XP
            </span>
            <span className="text-gray-400">
              ВОПРОСОВ: {currentSector.bossChallenge.questions.length} + ИТОГОВЫЙ ОТЧЕТ (INCIDENT REPORT)
            </span>
            <span className="ml-auto">
              {user.completedNodes.includes(`boss_fight_${activeSectorId}`) ? (
                <span className="text-[#00ff66] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-[#00ff66]" /> РЕЙД СДАН ✓
                </span>
              ) : (
                <span className="text-yellow-400 font-bold">НЕ ЗАВЕРШЕНО</span>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Higher Sectors Placeholder (SEC-3, SEC-4) */}
      {activeSectorId > 2 && (
        <div className="border border-[#00ff66]/20 bg-[#020d05] p-6 rounded-lg text-center space-y-3 max-w-xl mx-auto my-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#00ff66]/10 border border-[#00ff66]/30 text-[#00ff66]">
            {isSector2Complete ? (
              <CheckCircle2 className="w-6 h-6 text-[#00ff66]" />
            ) : (
              <Lock className="w-6 h-6" />
            )}
          </div>
          <h3 className="text-sm font-bold text-[#caffd8] uppercase font-mono">
            {currentSector.title} // {isSector2Complete ? 'ДОСТУП РАЗБЛОКИРОВАН' : 'ЗАБЛОКИРОВАНО'}
          </h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
            {currentSector.description}
          </p>
          <div className="text-[10px] font-mono text-[#00ff66]/80 bg-black/60 py-1.5 px-3 rounded inline-block border border-white/10">
            {isSector2Complete
              ? 'ДОСТУП ПОЛУЧЕН: Сектор 2 успешно зачищен. Лаборатории следующего сектора находятся в подготовке.'
              : 'ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 2 (Hacking Tools & DFIR)'}
          </div>
        </div>
      )}
    </div>
  );
};
