import React from 'react';
import { useGame } from '../context/GameContext';
import { getNextIncompleteCurriculumAction } from '../data/curriculumRegistry';
import { computeUserRank, getNextRankProgress } from '../data/rankRegistry';
import { DAILY_INCIDENT_DOSSIERS } from '../data/incidentsData';
import { ConstructZero } from './ConstructZero';
import { ASCII_BANNER } from '../utils/asciiArt';
import { sound } from '../utils/soundEffects';
import { Play, FileText, Zap, ShieldAlert, BookOpen } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user, setActiveSectorId, setActiveNodeId, setCurrentView } = useGame();

  const currentRank = computeUserRank(user);
  const nextRankProgress = getNextRankProgress(user);

  // Determine current active item dynamically via Curriculum Registry
  const nextAction = getNextIncompleteCurriculumAction(user.completedNodes);
  const activeModule = nextAction.module;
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
        className="cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#020d05] border border-[#00ff66]/30 hover:border-[#00ff66] px-3.5 py-2.5 rounded transition-all shadow-[0_0_10px_rgba(0,255,102,0.05)]"
      >
        <div className="flex items-center gap-2.5">
          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${currentRank.borderColor} ${currentRank.bgColor} ${currentRank.color}`}>
            L{currentRank.level} // {currentRank.titleRu}
          </span>
          <span className="text-xs text-gray-300 font-sans hidden md:inline">
            {currentRank.competencies.slice(0, 2).join(' • ')}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          {nextRankProgress.nextRank ? (
            <>
              <span className="text-[11px] text-gray-400">След. аттестация:</span>
              <span className="text-[#caffd8] font-bold">L{nextRankProgress.nextRank.level}</span>
              <span className="text-[#00ff66] font-bold">({nextRankProgress.overallPercentage}%)</span>
              <span className="text-[10px] text-gray-500">→</span>
            </>
          ) : (
            <span className="text-[#00ffea] font-bold text-[11px]">МАКСИМАЛЬНАЯ КВАЛИФИКАЦИЯ ★</span>
          )}
        </div>
      </div>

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
              {nextAction.isAllCompleted
                ? 'ВСЕ МОДУЛИ ПРОГРАММЫ ПОЛНОСТЬЮ ОСВОЕНЫ!'
                : allLessonsDone && !isModuleExamDone
                ? `ФИНАЛЬНЫЙ ЭКЗАМЕН МОДУЛЯ ${activeModule.moduleNumber} (${activeModule.quiz.length} ВОПРОСОВ)`
                : nextAction.label}
            </h3>
            <p className="text-xs text-[#00ff66]/70 leading-relaxed mb-4">
              {nextAction.isAllCompleted
                ? 'Все фундаментальные навыки и техники атак сданы на отлично. Переходи к расследованиям инцидентов и CTF-челленджам.'
                : allLessonsDone && !isModuleExamDone
                ? `Все уроки пройдены! Пройди экзаменационное тестирование из ${activeModule.quiz.length} вопросов для подтверждения квалификации (+${activeModule.examXp || 250} XP).`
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
              onClick={() => handleStartNode(nextAction.targetNodeId)}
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
                    idx < litDays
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
          className="cursor-pointer group border border-[#ffb000]/40 bg-[#080602] p-4 rounded hover:border-[#ffb000] transition-all"
        >
          <div className="flex items-center justify-between text-xs text-[#ffb000]/70 border-b border-[#ffb000]/30 pb-2 mb-2">
            <span className="font-bold text-[#ffb000] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              БЛИЦ-ТЕРМИНАЛ // МИНИ-ИГРЫ НА ВРЕМЯ
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded ${
                isBlitzUnlocked
                  ? 'bg-[#ffb000]/10 text-[#ffb000]'
                  : 'bg-[#ff3366]/10 text-[#ff3366] border border-[#ff3366]/30'
              }`}
            >
              {isBlitzUnlocked ? 'РАЗБЛОКИРОВАНО' : `ЗАБЛОКИРОВАНО (${user.completedNodes.length}/2)`}
            </span>
          </div>

          <h4 className="text-sm font-bold text-[#fff1cc] group-hover:text-glow-amber mb-1">
            CLI Speed Assembly & Cyber Blitz (60 сек)
          </h4>
          <p className="text-xs text-[#ffb000]/80 line-clamp-2 mb-3">
            Собирайте шелл-команды на скорость и отвечайте на шквал экспресс-вопросов для разгона множителя комбо и восстановления жизней.
          </p>

          <div className="flex items-center justify-between text-[11px] text-[#ffb000]/60">
            <span>
              {activeModule.sectorId === 2 || hasSector2Unlocked
                ? 'РЕЖИМ: СЕКТОР 0..2 (OS, AD & ATTACKS)'
                : activeModule.sectorId === 1 || hasSector1Unlocked
                ? 'РЕЖИМ: СЕКТОР 0 + СЕКТОР 1 (NETWORKING)'
                : 'РЕЖИМ: АДАПТИВНЫЙ ПОД СЕКТОР 0'}
            </span>
            <span className="group-hover:translate-x-1 transition-transform text-[#ffb000] font-bold">
              ЗАПУСТИТЬ ТАЙМЕР →
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
