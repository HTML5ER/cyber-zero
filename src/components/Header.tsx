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
      <div className="max-w-4xl mx-auto px-3 py-2 flex items-center justify-between gap-2 text-xs">
        {/* Logo and Terminal Identifier */}
        <div 
          onClick={() => handleNav('dashboard')}
          className="cursor-pointer flex items-center gap-2 group select-none"
        >
          <pre className="text-[8px] leading-tight text-[#00ff66] group-hover:text-glow-green">
            {MINI_ZERO_ICON}
          </pre>
          <div>
            <div className="font-bold tracking-widest text-[#00ff66] text-sm group-hover:text-glow-green flex items-center gap-1.5">
              <span>CYBER//ZERO</span>
              <span className="text-[9px] px-1 bg-[#00ff66]/10 border border-[#00ff66]/40 rounded text-[#00ff66]">
                TMA
              </span>
            </div>
            <div className="text-[10px] text-[#00ff66]/60 font-mono">
              NETSEC_NODE: {user.username}
            </div>
          </div>
        </div>

        {/* Gamification Stats: Lives, Streak, XP */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Lives (System Integrity) */}
          <div 
            title="Целостность системы (System Integrity). Ошибки в квизах снимают 1 HP. Восстановление в Блиц-играх!"
            className="flex items-center gap-1 bg-[#ff3366]/10 border border-[#ff3366]/40 px-2 py-1 rounded text-[#ff3366]"
          >
            <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
            <span className="font-bold text-xs">{user.lives}/{user.maxLives}</span>
          </div>

          {/* Daily Streak */}
          <div 
            title={`Дневной стрейк активности: ${user.streak} дн.`}
            className="flex items-center gap-1 bg-[#ffb000]/10 border border-[#ffb000]/40 px-2 py-1 rounded text-[#ffb000]"
          >
            <Flame className="w-3.5 h-3.5 text-[#ffb000]" />
            <span className="font-bold text-xs">{user.streak}д</span>
          </div>

          {/* Professional Rank Badge */}
          {(() => {
            const rankDef = getRankDefinition(user.rank);
            return (
              <div 
                onClick={() => handleNav('profile')}
                title={`Квалификация: [L${rankDef.level}] ${rankDef.titleRu} (${rankDef.titleEn}) — клик для открытия профиля`}
                className={`cursor-pointer hidden sm:flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-bold border transition-all ${rankDef.bgColor} ${rankDef.borderColor} ${rankDef.color} hover:brightness-125`}
              >
                <span className="text-[10px] opacity-75 font-mono">[L{rankDef.level}]</span>
                <span>{rankDef.shortTitle}</span>
              </div>
            );
          })()}

          {/* XP */}
          <div 
            title={`Текущий опыт: ${user.xp} XP`}
            className="flex items-center gap-1 bg-[#00ff66]/10 border border-[#00ff66]/40 px-2 py-1 rounded text-[#00ff66]"
          >
            <Zap className="w-3.5 h-3.5 text-[#00ff66]" />
            <span className="font-bold text-xs">{user.xp} XP</span>
          </div>

          {/* Theme and Sound Toggles */}
          <div className="hidden sm:flex items-center gap-1 pl-1 border-l border-[#00ff66]/20">
            <button
              onClick={toggleSound}
              title={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              className="p-1 hover:bg-[#00ff66]/20 border border-transparent hover:border-[#00ff66]/40 rounded text-[#00ff66]"
            >
              {user.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#ff3366]" />}
            </button>

            <button
              onClick={() => setTheme(user.theme === 'matrix' ? 'amber' : user.theme === 'amber' ? 'cyan' : 'matrix')}
              title="Переключить палитру терминала (Matrix Green / Cyber Amber / Neon Cyan)"
              className="text-[10px] font-bold px-1.5 py-0.5 border border-[#00ff66]/40 hover:bg-[#00ff66]/20 rounded text-[#00ff66]"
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
