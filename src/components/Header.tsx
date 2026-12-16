import React from 'react';
import { useGame } from '../context/useGame';
import { getRankDefinition } from '../data/rankRegistry';
import { HuginnAvatar } from './HuginnAvatar';
import { sound } from '../utils/soundEffects';
import {
  ShieldAlert,
  Flame,
  Zap,
  Volume2,
  VolumeX,
  Terminal,
  Map,
  FolderSearch,
  User,
} from 'lucide-react';

const NAV_TABS = [
  { id: 'dashboard', label: '01//STATUS', short: 'Status', icon: Terminal },
  { id: 'roadmap', label: '02//ROADMAP', short: 'Map', icon: Map },
  { id: 'incidents', label: '03//ARCHIVE', short: 'Cases', icon: FolderSearch },
  { id: 'blitz', label: '04//BLITZ', short: 'Blitz', icon: Zap },
  { id: 'profile', label: '05//DOSSIER', short: 'Dossier', icon: User },
] as const;

export const Header: React.FC = () => {
  const { user, toggleSound, setTheme, currentView, setCurrentView } = useGame();

  const handleNav = (view: typeof currentView) => {
    sound.playBeep(980, 0.04);
    setCurrentView(view);
  };

  const rankDef = getRankDefinition(user.rank);

  return (
    <>
      <header className="sticky top-0 z-50 bg-[var(--bg-surface)]/95 border-b border-[var(--border-subtle)] backdrop-blur-md">
        {/* Top Status Bar */}
        <div className="max-w-4xl mx-auto px-2.5 sm:px-3 h-12 md:h-auto md:py-2 flex items-center justify-between gap-1.5 sm:gap-2 text-xs">
          {/* Logo and Terminal Identifier */}
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            aria-label="Перейти на главную панель CYBER//ZERO"
            className="text-left cursor-pointer flex items-center gap-2 group select-none bg-transparent border-0 p-0 min-w-0 min-h-[36px] overflow-hidden rounded"
          >
            <HuginnAvatar
              size="xs"
              emotion={user.lives <= 2 ? 'angry' : 'idle'}
              rank={user.rank}
              track={user.selectedTrack}
              className="flex-shrink-0"
            />
            <div className="min-w-0">
              <div className="font-mono font-bold tracking-wider sm:tracking-widest text-[var(--accent)] text-xs sm:text-sm group-hover:text-glow-green flex items-center gap-1.5 truncate">
                <span className="truncate">CYBER//ZERO</span>
                <span className="hidden sm:inline text-xs px-1.5 py-0.5 bg-[var(--accent)]/10 border border-[var(--border-strong)] rounded text-[var(--accent)] flex-shrink-0">
                  TMA
                </span>
              </div>
              <div className="hidden md:block text-xs text-[var(--text-secondary)] font-mono truncate">
                {user.username}
              </div>
            </div>
          </button>

          {/* Gamification Stats: Lives, Streak, Rank, XP, Controls */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            {/* Lives (System Integrity) */}
            <div
              title="Целостность системы (System Integrity). Ошибки в квизах снимают 1 HP. Восстановление в Блиц-играх!"
              className="flex items-center gap-1 bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/40 px-1.5 sm:px-2 py-1 rounded text-[var(--status-danger)] font-mono"
            >
              <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="font-bold text-xs">{user.lives}/{user.maxLives}</span>
            </div>

            {/* Daily Streak */}
            <div
              title={`Дневной стрейк активности: ${user.streak} дн.`}
              className="flex items-center gap-1 bg-[var(--status-warn)]/10 border border-[var(--status-warn)]/40 px-1.5 sm:px-2 py-1 rounded text-[var(--status-warn)] font-mono"
            >
              <Flame className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="font-bold text-xs">{user.streak}д</span>
            </div>

            {/* Professional Rank Badge (desktop) */}
            <button
              type="button"
              onClick={() => handleNav('profile')}
              aria-label={`Квалификация: L${rankDef.level} ${rankDef.titleRu}. Открыть профиль`}
              title={`Квалификация: [L${rankDef.level}] ${rankDef.titleRu} (${rankDef.titleEn}) — клик для открытия профиля`}
              className={`cursor-pointer hidden md:flex items-center gap-1.5 px-2 py-1 rounded text-xs font-mono font-bold border transition-all min-h-[36px] ${rankDef.bgColor} ${rankDef.borderColor} ${rankDef.color} hover:brightness-125`}
            >
              <span className="opacity-80 font-mono">[L{rankDef.level}]</span>
              <span>{rankDef.shortTitle}</span>
            </button>

            {/* XP */}
            <div
              title={`Текущий опыт: ${user.xp} XP`}
              className="flex items-center gap-1 bg-[var(--accent)]/10 border border-[var(--border-strong)] px-1.5 sm:px-2 py-1 rounded text-[var(--accent)] font-mono"
            >
              <Zap className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
              <span className="font-bold text-xs">
                {user.xp}
                <span className="hidden sm:inline"> XP</span>
              </span>
            </div>

            {/* Theme and Sound Toggles */}
            <div className="flex items-center gap-1 pl-1 border-l border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
                aria-pressed={user.soundEnabled}
                title={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center hover:bg-[var(--accent)]/15 border border-transparent hover:border-[var(--border-strong)] rounded text-[var(--accent)] cursor-pointer transition-colors"
              >
                {user.soundEnabled ? (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[var(--status-danger)]" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setTheme(user.theme === 'matrix' ? 'amber' : user.theme === 'amber' ? 'cyan' : 'matrix')}
                aria-label={`Переключить палитру терминала (текущая: ${user.theme})`}
                title="Переключить палитру терминала (Matrix Green / Cyber Amber / Neon Cyan)"
                className="min-w-[36px] min-h-[36px] px-2 inline-flex items-center justify-center text-xs font-mono font-bold border border-[var(--border-strong)] hover:bg-[var(--accent)]/15 rounded text-[var(--accent)] cursor-pointer transition-colors"
              >
                {user.theme.toUpperCase().slice(0, 3)}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Navigation Tabs */}
        <nav
          aria-label="Основная навигация"
          className="hidden md:flex max-w-4xl mx-auto px-2 items-center justify-around text-xs font-mono border-t border-[var(--border-subtle)]"
        >
          {NAV_TABS.map((tab) => {
            const isActive = currentView === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => handleNav(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2.5 px-3 transition-all duration-150 relative border-b-2 whitespace-nowrap cursor-pointer flex-shrink-0 ${
                  isActive
                    ? 'text-[var(--accent)] border-[var(--accent)] font-bold bg-[var(--accent)]/10'
                    : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--accent)]/5'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Мобильная навигация"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[var(--bg-surface)]/95 backdrop-blur border-t border-[var(--border-subtle)] safe-area-bottom"
      >
        <div className="grid grid-cols-5 items-stretch">
          {NAV_TABS.map((tab) => {
            const isActive = currentView === tab.id;
            const Icon = tab.icon;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => handleNav(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[52px] py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--accent)] bg-[var(--accent)]/10 border-t-2 border-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-t-2 border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span className="leading-none">{tab.short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
