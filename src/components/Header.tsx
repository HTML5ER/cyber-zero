import React from 'react';
import { useGame } from '../context/GameContext';
import { getRankDefinition } from '../data/rankRegistry';
import { MINI_ZERO_ICON } from '../utils/asciiArt';
import { sound } from '../utils/soundEffects';
import { ShieldAlert, Flame, Zap, Volume2, VolumeX } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, toggleSound, setTheme, currentView, setCurrentView } = useGame();

  const handleNav = (view: typeof currentView) => {
    sound.playBeep(980, 0.04);
    setCurrentView(view);
  };

  const getThemeColorClass = () => {
    if (user.theme === 'amber') return 'text-[#ffb000] border-[#ffb000]/40';
    if (user.theme === 'cyan') return 'text-[#00e5ff] border-[#00e5ff]/40';
    return 'text-[#00ff66] border-[#00ff66]/40';
  };

  return (
    <header className="sticky top-0 z-50 bg-[#020503]/95 border-b border-[#00ff66]/30 backdrop-blur-md">
      {/* Top Status Bar */}
      <div className="max-w-4xl mx-auto px-2 sm:px-3 py-2 flex items-center justify-between gap-1.5 sm:gap-2 text-xs">
        {/* Logo and Terminal Identifier */}
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          aria-label="Перейти на главную панель CYBER//ZERO"
          className="text-left cursor-pointer flex items-center gap-2 group select-none bg-transparent border-0 p-0 min-w-0 overflow-hidden"
        >
          <pre className="hidden sm:block text-[8px] leading-tight text-[#00ff66] group-hover:text-glow-green flex-shrink-0">
            {MINI_ZERO_ICON}
          </pre>
          <div className="min-w-0">
            <div className="font-bold tracking-wider sm:tracking-widest text-[#00ff66] text-xs sm:text-sm group-hover:text-glow-green flex items-center gap-1.5 truncate">
              <span className="truncate">CYBER//ZERO</span>
              <span className="hidden sm:inline text-[9px] px-1 bg-[#00ff66]/10 border border-[#00ff66]/40 rounded text-[#00ff66] flex-shrink-0">
                TMA
              </span>
            </div>
            <div className="text-[10px] text-[#00ff66]/60 font-mono truncate">
              {user.username}
            </div>
          </div>
        </button>

        {/* Gamification Stats: Lives, Streak, XP */}
        <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
          {/* Lives (System Integrity) */}
          <div 
            title="Целостность системы (System Integrity). Ошибки в квизах снимают 1 HP. Восстановление в Блиц-играх!"
            className="flex items-center gap-1 bg-[#ff3366]/10 border border-[#ff3366]/40 px-1.5 sm:px-2 py-1 rounded text-[#ff3366]"
          >
            <ShieldAlert className="w-3 sm:w-3.5 h-3 sm:h-3.5 animate-pulse" />
            <span className="font-bold text-[11px] sm:text-xs">{user.lives}/{user.maxLives}</span>
          </div>

          {/* Daily Streak */}
          <div 
            title={`Дневной стрейк активности: ${user.streak} дн.`}
            className="flex items-center gap-1 bg-[#ffb000]/10 border border-[#ffb000]/40 px-1.5 sm:px-2 py-1 rounded text-[#ffb000]"
          >
            <Flame className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#ffb000]" />
            <span className="font-bold text-[11px] sm:text-xs">{user.streak}д</span>
          </div>

          {/* Professional Rank Badge */}
          {(() => {
            const rankDef = getRankDefinition(user.rank);
            return (
              <button
                type="button"
                onClick={() => handleNav('profile')}
                aria-label={`Квалификация: L${rankDef.level} ${rankDef.titleRu}. Открыть профиль`}
                title={`Квалификация: [L${rankDef.level}] ${rankDef.titleRu} (${rankDef.titleEn}) — клик для открытия профиля`}
                className={`cursor-pointer hidden sm:flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-bold border transition-all ${rankDef.bgColor} ${rankDef.borderColor} ${rankDef.color} hover:brightness-125`}
              >
                <span className="text-[10px] opacity-75 font-mono">[L{rankDef.level}]</span>
                <span>{rankDef.shortTitle}</span>
              </button>
            );
          })()}

          {/* XP */}
          <div 
            title={`Текущий опыт: ${user.xp} XP`}
            className="flex items-center gap-1 bg-[#00ff66]/10 border border-[#00ff66]/40 px-1.5 sm:px-2 py-1 rounded text-[#00ff66]"
          >
            <Zap className="w-3.5 h-3.5 text-[#00ff66]" />
            <span className="font-bold text-[11px] sm:text-xs">{user.xp} XP</span>
          </div>

          {/* Theme and Sound Toggles */}
          <div className="flex items-center gap-1 pl-1 border-l border-[#00ff66]/20">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              aria-pressed={user.soundEnabled}
              title={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              className="p-1 hover:bg-[#00ff66]/20 border border-transparent hover:border-[#00ff66]/40 rounded text-[#00ff66] cursor-pointer"
            >
              {user.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#ff3366]" />}
            </button>

            <button
              type="button"
              onClick={() => setTheme(user.theme === 'matrix' ? 'amber' : user.theme === 'amber' ? 'cyan' : 'matrix')}
              aria-label={`Переключить палитру терминала (текущая: ${user.theme})`}
              title="Переключить палитру терминала (Matrix Green / Cyber Amber / Neon Cyan)"
              className="text-[10px] font-bold px-1.5 py-0.5 border border-[#00ff66]/40 hover:bg-[#00ff66]/20 rounded text-[#00ff66] cursor-pointer"
            >
              {user.theme.toUpperCase().slice(0, 3)}
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Duolingo Style Terminal Menu) */}
      <nav className="max-w-4xl mx-auto px-1 sm:px-2 flex items-center justify-around overflow-x-auto text-[10px] sm:text-xs font-mono border-t border-[#00ff66]/20">
        {[
          { id: 'dashboard', label: '01//STATUS', short: 'STATUS' },
          { id: 'roadmap', label: '02//ROADMAP', short: 'MAP' },
          { id: 'incidents', label: '03//ARCHIVE', short: 'CASES' },
          { id: 'blitz', label: '04//BLITZ', short: 'BLITZ' },
          { id: 'profile', label: '05//DOSSIER', short: 'DOSSIER' }
        ].map((tab) => {
          const isActive = currentView === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => handleNav(tab.id as typeof currentView)}
              className={`py-2 px-1.5 sm:px-2.5 transition-all duration-150 relative border-b-2 whitespace-nowrap cursor-pointer flex-shrink-0 ${
                isActive
                  ? `${getThemeColorClass()} border-current font-bold bg-[#00ff66]/10`
                  : 'text-[#00ff66]/60 border-transparent hover:text-[#00ff66] hover:bg-[#00ff66]/5'
              }`}
            >
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.short}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-current box-glow-green"></span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
