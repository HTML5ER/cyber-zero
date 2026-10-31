import React from 'react';
import { useGame } from '../context/GameContext';
import { MODULE_01_DATA } from '../data/module01Data';
import { MODULE_02_DATA } from '../data/module02Data';
import { DAILY_INCIDENT_DOSSIERS } from '../data/incidentsData';
import { ConstructZero } from './ConstructZero';
import { ASCII_BANNER } from '../utils/asciiArt';
import { sound } from '../utils/soundEffects';
import { Play, FileText, Zap, ShieldAlert, BookOpen } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user, setActiveSectorId, setActiveNodeId, setCurrentView } = useGame();

  // Check completion of Module 1 & Module 2
  const isModule1ExamDone = user.completedNodes.includes(MODULE_01_DATA.moduleId);
  const isModule2ExamDone = user.completedNodes.includes(MODULE_02_DATA.moduleId);

  // Active module in curriculum: Module 2 if Module 1 is complete, otherwise Module 1
  const activeModule = isModule1ExamDone ? MODULE_02_DATA : MODULE_01_DATA;

  const nextLesson =
    activeModule.lessons.find((l) => !user.completedNodes.includes(l.lessonId)) ||
    activeModule.lessons[0];

  const allLessonsDone = activeModule.lessons.every((l) =>
    user.completedNodes.includes(l.lessonId)
  );
  const isModuleExamDone = user.completedNodes.includes(activeModule.moduleId);

  const targetNodeId = allLessonsDone && !isModuleExamDone
    ? (activeModule.moduleNumber === 2 ? 'module_02_quiz' : 'module_01_quiz')
    : nextLesson.lessonId;

  const completedLessonsCount = activeModule.lessons.filter((l) =>
    user.completedNodes.includes(l.lessonId)
  ).length;

  const moduleProgress = isModuleExamDone
    ? 100
    : Math.round(((completedLessonsCount + (allLessonsDone ? 0.5 : 0)) / (activeModule.lessons.length + 1)) * 100);

  const dailyIncident = DAILY_INCIDENT_DOSSIERS[0]; // Stuxnet today

  const handleStartNode = (nodeId: string) => {
    sound.playBeep(1200, 0.05);
    setActiveSectorId(0);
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

  return (
    <div className="space-y-6 pb-12">
      {/* Mini ASCII Cyber Header */}
      <div className="hidden sm:block text-center select-none overflow-hidden text-[#00ff66]/30">
        <pre className="text-[7px] leading-[7px] inline-block font-mono">
          {ASCII_BANNER}
        </pre>
      </div>

      {/* Construct ZERO Interactive Companion */}
      <ConstructZero 
        customMessage={
          user.lives === 0
            ? "У тебя 0 единиц целостности! Система заблокирована. Быстро дуй в Блиц-игры и восстанови здоровье ядра!"
            : user.streak === 1
            ? "Первый день в сети? Не думай, что всё будет просто. Корпораты не спят. Жми 'ПРОДОЛЖИТЬ ОПЕРАЦИЮ' и покажи, на что способен."
            : undefined
        }
      />

      {/* Main Action Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Next Lesson Card (Duolingo Primary Action) */}
        <div className="md:col-span-2 border border-[#00ff66]/40 bg-[#020804] p-4 rounded shadow-[0_0_15px_rgba(0,255,102,0.1)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#00ff66]/60 border-b border-[#00ff66]/20 pb-2 mb-3">
              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#00ff66]">
                <BookOpen className="w-3.5 h-3.5" />
                АКТИВНЫЙ МОДУЛЬ {activeModule.moduleNumber} // {activeModule.title}
              </span>
              <span className="text-[10px] bg-[#00ff66]/10 px-2 py-0.5 rounded border border-[#00ff66]/30">
                ПРОГРЕСС ({moduleProgress}%)
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-[#caffd8] mb-1">
              {isModule1ExamDone && isModule2ExamDone
                ? 'МОДУЛИ 1 И 2 ПОЛНОСТЬЮ ОСВОЕНЫ!'
                : allLessonsDone && !isModuleExamDone
                ? `ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ ${activeModule.moduleNumber} (${activeModule.quiz.length} ВОПРОСОВ)`
                : nextLesson.title}
            </h3>
            <p className="text-xs text-[#00ff66]/70 leading-relaxed mb-4">
              {isModule1ExamDone && isModule2ExamDone
                ? 'Все фундаментальные навыки и техники атак сданы на отлично. Переходи к расследованиям инцидентов и CTF-челленджам.'
                : allLessonsDone && !isModuleExamDone
                ? `Все уроки пройдены! Пройди экзаменационное тестирование из ${activeModule.quiz.length} вопросов для подтверждения квалификации (+${activeModule.examXp || 300} XP).`
                : activeModule.subtitle}
            </p>

            {/* Progress Bar */}
            <div className="w-full bg-[#031508] border border-[#00ff66]/30 h-2 rounded overflow-hidden mb-4">
              <div 
                className="bg-[#00ff66] h-full box-glow-green transition-all duration-300"
                style={{ width: `${moduleProgress}%` }}
              ></div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <div className="text-[11px] text-[#00ff66]/50">
              [УРОКОВ СДАНО: {completedLessonsCount} / {activeModule.lessons.length}]
            </div>
            <button
              onClick={() => handleStartNode(targetNodeId)}
              className="flex items-center gap-2 bg-[#00ff66] text-black font-bold px-4 py-2 rounded text-xs hover:bg-[#caffd8] hover:shadow-[0_0_15px_#00ff66] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-black" />
              ПРОДОЛЖИТЬ ОПЕРАЦИЮ
            </button>
          </div>
        </div>


        {/* Daily Streak & Integrity Card */}
        <div className="border border-[#00ff66]/30 bg-[#020804] p-4 rounded flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-[#ffb000] flex items-center justify-between border-b border-[#ffb000]/30 pb-2 mb-3">
              <span>ПРОТОКОЛ АКТИВНОСТИ</span>
              <span className="text-xs">🔥 {user.streak} ДНЕЙ</span>
            </div>

            <p className="text-xs text-[#00ff66]/70 mb-3">
              Выполняйте ежедневные задания, расследования или блицы для защиты стрейка.
            </p>

            {/* 7-day streak visual tracker */}
            <div className="flex items-center justify-between gap-1 mb-4">
              {['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'].map((day, idx) => (
                <div 
                  key={day} 
                  className={`flex-1 text-center py-1.5 rounded border text-[10px] font-bold ${
                    idx < (user.streak % 7 || 1)
                      ? 'bg-[#ffb000]/20 border-[#ffb000] text-[#ffb000]'
                      : 'bg-black/40 border-[#00ff66]/20 text-[#00ff66]/40'
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>
          </div>

          {/* System Integrity & Restore */}
          <div className="pt-2 border-t border-[#00ff66]/20">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="flex items-center gap-1 text-[#ff3366]">
                <ShieldAlert className="w-3.5 h-3.5" />
                ЦЕЛОСТНОСТЬ СИСТЕМЫ:
              </span>
              <span className="font-bold text-[#ff3366]">{user.lives}/{user.maxLives}</span>
            </div>

            {user.lives < user.maxLives && (
              <button
                onClick={handleOpenBlitz}
                className="w-full bg-[#ff3366]/20 border border-[#ff3366] text-[#ff3366] hover:bg-[#ff3366] hover:text-black py-1.5 rounded text-xs font-bold transition-all text-center"
              >
                РЕШИТЬ БЛИЦ И ВОССТАНОВИТЬ (+HP)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Second Row: Daily Case & Mini Games Spotlight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily Incident Dossier Spotlight */}
        <div 
          onClick={handleOpenIncidents}
          className="cursor-pointer group border border-[#00e5ff]/40 bg-[#02080a] p-4 rounded hover:border-[#00e5ff] transition-all"
        >
          <div className="flex items-center justify-between text-xs text-[#00e5ff]/70 border-b border-[#00e5ff]/30 pb-2 mb-2">
            <span className="font-bold text-[#00e5ff] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              ЧЁРНЫЙ АРХИВ // РАССЛЕДОВАНИЕ ДНЯ
            </span>
            <span className="text-[10px] bg-[#00e5ff]/10 px-2 py-0.5 rounded text-[#00e5ff]">
              +{100} XP
            </span>
          </div>

          <h4 className="text-sm font-bold text-[#c2f7ff] group-hover:text-glow-cyan mb-1">
            {dailyIncident.title} ({dailyIncident.year})
          </h4>
          <p className="text-xs text-[#00e5ff]/80 line-clamp-2 mb-3">
            {dailyIncident.dossierSummary}
          </p>

          <div className="flex items-center justify-between text-[11px] text-[#00e5ff]/60">
            <span>ВЕКТОР: 0-DAY & AIR-GAP BREACH</span>
            <span className="group-hover:translate-x-1 transition-transform text-[#00e5ff] font-bold">
              ОТКРЫТЬ ДОСЬЕ →
            </span>
          </div>
        </div>

        {/* Blitz Arcade Spotlight */}
        <div 
          onClick={handleOpenBlitz}
          className="cursor-pointer group border border-[#ffb000]/40 bg-[#080602] p-4 rounded hover:border-[#ffb000] transition-all"
        >
          <div className="flex items-center justify-between text-xs text-[#ffb000]/70 border-b border-[#ffb000]/30 pb-2 mb-2">
            <span className="font-bold text-[#ffb000] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              БЛИЦ-ТЕРМИНАЛ // МИНИ-ИГРЫ НА ВРЕМЯ
            </span>
            <span className="text-[10px] bg-[#ffb000]/10 px-2 py-0.5 rounded text-[#ffb000]">
              РАЗБЛОКИРОВАНО
            </span>
          </div>

          <h4 className="text-sm font-bold text-[#fff1cc] group-hover:text-glow-amber mb-1">
            CLI Speed Assembly & Cyber Blitz (60 сек)
          </h4>
          <p className="text-xs text-[#ffb000]/80 line-clamp-2 mb-3">
            Собирайте шелл-команды на скорость и отвечайте на шквал экспресс-вопросов для разгона множителя комбо и восстановления жизней.
          </p>

          <div className="flex items-center justify-between text-[11px] text-[#ffb000]/60">
            <span>РЕЖИМ: АДАПТИВНЫЙ ПОД СЕКТОР 0</span>
            <span className="group-hover:translate-x-1 transition-transform text-[#ffb000] font-bold">
              ЗАПУСТИТЬ ТАЙМЕР →
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
