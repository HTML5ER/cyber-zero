import React, { useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { SECTORS_DATA } from '../data/roadmapData';
import { CURRICULUM_MODULES_LIST } from '../data/curriculumRegistry';
import { sound } from '../utils/soundEffects';
import { CheckCircle2, Lock, Play, ChevronLeft, ChevronRight, BookOpen, Award } from 'lucide-react';

export const RoadmapView: React.FC = () => {
  const { user, activeSectorId, setActiveSectorId, setActiveNodeId, setCurrentView } = useGame();
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const [selectedModuleNum, setSelectedModuleNum] = useState<number>(() => {
    const firstModule = CURRICULUM_MODULES_LIST[0];
    const secondModule = CURRICULUM_MODULES_LIST[1];
    if (firstModule && user.completedNodes.includes(firstModule.moduleId) && secondModule) {
      return secondModule.moduleNumber;
    }
    return firstModule ? firstModule.moduleNumber : 1;
  });

  const activeModuleData =
    CURRICULUM_MODULES_LIST.find((m) => m.moduleNumber === selectedModuleNum) ||
    CURRICULUM_MODULES_LIST[0];

  const currentSector = SECTORS_DATA.find((s) => s.id === activeSectorId) || SECTORS_DATA[0];

  const handleSelectSector = (id: number) => {
    sound.playBeep(920, 0.04);
    setActiveSectorId(id);
  };

  const handleOpenModularLesson = (lessonId: string) => {
    sound.playBeep(1150, 0.05);
    setActiveSectorId(0);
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

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (tabsContainerRef.current && e.deltaY !== 0) {
      tabsContainerRef.current.scrollLeft += e.deltaY;
    }
  };

  const isSector0Complete = CURRICULUM_MODULES_LIST.every((m) => user.completedNodes.includes(m.moduleId));
  const completedModulesCount = CURRICULUM_MODULES_LIST.filter((m) => user.completedNodes.includes(m.moduleId)).length;

  return (
    <div className="space-y-6 pb-16">
      {/* Sector Switcher Bar with Arrow Controls & Wheel Support */}
      <div className="relative flex items-center gap-1 border-b border-[#00ff66]/20 pb-2">
        {/* Scroll Left Button */}
        <button
          onClick={() => scrollTabs('left')}
          title="Прокрутить влево"
          className="p-1.5 rounded bg-black/60 border border-[#00ff66]/30 hover:border-[#00ff66] text-[#00ff66] hover:bg-[#00ff66]/20 transition-colors flex-shrink-0 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scrollable Tabs Container */}
        <div 
          ref={tabsContainerRef}
          onWheel={handleWheel}
          className="flex-1 flex items-center gap-2 overflow-x-auto scroll-smooth py-1 px-1 select-none"
          style={{ scrollbarWidth: 'thin' }}
        >
          {SECTORS_DATA.map((sector) => {
            const isActive = sector.id === activeSectorId;
            const isLocked = sector.id > 0 && !isSector0Complete;
            return (
              <button
                key={sector.id}
                onClick={() => handleSelectSector(sector.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded text-xs font-mono font-bold whitespace-nowrap transition-all border flex-shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#00ff66]/20 border-[#00ff66] text-[#00ff66] shadow-[0_0_10px_rgba(0,255,102,0.2)]'
                    : isLocked
                    ? 'bg-black/30 border-gray-800 text-gray-600 cursor-not-allowed'
                    : 'bg-[#020804] border-[#00ff66]/20 text-[#00ff66]/60 hover:text-[#00ff66] hover:border-[#00ff66]/40'
                }`}
              >
                {isLocked ? <Lock className="w-3.5 h-3.5" /> : <span>{sector.code}</span>}
                <span>{sector.title.split('(')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Scroll Right Button */}
        <button
          onClick={() => scrollTabs('right')}
          title="Прокрутить вправо"
          className="p-1.5 rounded bg-black/60 border border-[#00ff66]/30 hover:border-[#00ff66] text-[#00ff66] hover:bg-[#00ff66]/20 transition-colors flex-shrink-0 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Sector Overview Header */}
      <div className="border border-[#00ff66]/30 bg-[#020804] p-4 rounded">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00ff66]/20 pb-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/30 rounded">
              {currentSector.code}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-[#caffd8]">
              {currentSector.title}
            </h2>
          </div>
          <div className="text-xs text-[#00ff66]/60 font-mono">
            {activeSectorId === 0
              ? `ПРОГРЕСС: ${completedModulesCount} / 5 МОДУЛЕЙ`
              : 'СТАТУС: ЗАБЛОКИРОВАНО'}
          </div>
        </div>
        <p className="text-xs text-[#00ff66]/70">
          {currentSector.description}
        </p>
      </div>

      {/* Featured Modular Course: Modules 1..5 (Fundamental IT Skills) */}
      {activeSectorId === 0 && (
        <div className="border border-[#00ff66]/50 bg-[#020d05] p-4 rounded-lg shadow-[0_0_15px_rgba(0,255,102,0.15)] space-y-3">
          {/* M01..M05 Compact Mobile Touch Selector */}
          <div className="grid grid-cols-5 gap-1.5 pb-2 border-b border-[#00ff66]/20">
            {[
              { num: 1, code: 'M01', title: 'Основы ИБ' },
              { num: 2, code: 'M02', title: 'Атаки и техники' },
              { num: 3, code: 'M03', title: 'Безопасность ОС' },
              { num: 4, code: 'M04', title: 'Сети и крипто' },
              { num: 5, code: 'M05', title: 'Облака и K8s' }
            ].map((slot) => {
              const mod = CURRICULUM_MODULES_LIST.find((m) => m.moduleNumber === slot.num);
              const isAvailable = Boolean(mod);
              const isSelected = selectedModuleNum === slot.num;
              const isExamDone = mod && user.completedNodes.includes(mod.moduleId);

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

              // Locked future module slot (M03..M05)
              return (
                <button
                  key={slot.num}
                  type="button"
                  onClick={() => sound.playError()}
                  title={`${slot.code}: ${slot.title} (Скоро)`}
                  className="min-h-[46px] rounded p-1 flex flex-col items-center justify-center border border-dashed border-white/15 bg-black/40 text-gray-500 cursor-not-allowed opacity-60"
                >
                  <div className="flex items-center gap-0.5 text-gray-500">
                    <Lock className="w-2.5 h-2.5" />
                    <span className="font-mono text-[11px] font-bold">{slot.code}</span>
                  </div>
                  <span className="text-[8px] font-mono text-gray-600 tracking-tighter">СКОРО</span>
                </button>
              );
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
                  ФЛАГМАНСКИЙ МОДУЛЬ {activeModuleData.moduleNumber} // ROADMAP.SH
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
                  handleOpenModularLesson(`module_0${activeModuleData.moduleNumber}_quiz`);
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
              {user.completedNodes.includes(activeModuleData.moduleId) ? (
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
                handleOpenModularLesson(`module_0${activeModuleData.moduleNumber}_quiz`)
              }
              className={`p-2 rounded border text-left flex items-center justify-between text-xs font-mono transition-all cursor-pointer ${
                user.completedNodes.includes(activeModuleData.moduleId)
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

      {/* Locked Higher Sectors Placeholder */}
      {activeSectorId > 0 && (
        <div className="border border-[#00ff66]/20 bg-[#020d05] p-6 rounded-lg text-center space-y-3 max-w-xl mx-auto my-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#00ff66]/10 border border-[#00ff66]/30 text-[#00ff66]">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-[#caffd8] uppercase font-mono">
            {currentSector.title} // ЗАБЛОКИРОВАНО
          </h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
            {currentSector.description}
          </p>
          <div className="text-[10px] font-mono text-[#00ff66]/80 bg-black/60 py-1.5 px-3 rounded inline-block border border-white/10">
            ТРЕБУЕТСЯ: Завершить аттестацию по всем модулям Сектора 0 (Fundamental IT Skills)
          </div>
        </div>
      )}
    </div>
  );
};
