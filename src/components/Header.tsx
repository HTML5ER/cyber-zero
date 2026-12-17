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
  User
} from 'lucide-react';

const NAV_TABS = [
  { id: 'dashboard', index: '01', label: 'Статус', icon: Terminal },
  { id: 'roadmap', index: '02', label: 'Карта', icon: Map },
  { id: 'incidents', index: '03', label: 'Кейсы', icon: FolderSearch },
  { id: 'blitz', index: '04', label: 'Блиц', icon: Zap },
  { id: 'profile', index: '05', label: 'Досье', icon: User }
] as const;

const THEME_META = {
  matrix: { label: 'Обсидиан', short: 'OBS' },
  amber: { label: 'Охра', short: 'OCH' },
  cyan: { label: 'Кобальт', short: 'COB' }
} as const;

function pluralDaysRu(n: number): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${n} дней`;
  if (last === 1) return `${n} день`;
  if (last >= 2 && last <= 4) return `${n} дня`;
  return `${n} дней`;
}

export const Header: React.FC = () => {
  const { user, toggleSound, setTheme, currentView, setCurrentView } = useGame();

  const handleNav = (view: typeof currentView) => {
    sound.playBeep(980, 0.04);
    setCurrentView(view);
  };

  const handleCycleTheme = () => {
    setTheme(user.theme === 'matrix' ? 'amber' : user.theme === 'amber' ? 'cyan' : 'matrix');
  };

  const rankDef = getRankDefinition(user.rank);
  const themeInfo = THEME_META[user.theme] ?? THEME_META.matrix;
  const isLowLives = user.lives <= 2;

  return (
    <>
      {/* Desktop Left Navigation Rail (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between w-[248px] shrink-0 sticky top-0 h-screen bg-[var(--bg-rail)] border-r border-[var(--border-subtle)] p-4 select-none">
        <div>
          {/* Brand Header */}
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            aria-label="Перейти на главную панель CYBER//ZERO"
            className="w-full text-left flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-[var(--bg-surface)] transition-colors duration-150 cursor-pointer min-h-[44px]"
          >
            <HuginnAvatar
              size="xs"
              emotion={isLowLives ? 'angry' : 'idle'}
              rank={user.rank}
              track={user.selectedTrack}
              className="shrink-0"
            />
            <div className="min-w-0">
              <div className="font-sans text-[15px] font-semibold tracking-tight text-[var(--text-primary)] leading-tight truncate">
                CYBERZERO
              </div>
              <div className="font-mono text-xs text-[var(--text-muted)] truncate mt-0.5">
                {user.username}
              </div>
            </div>
          </button>

          {/* Primary Navigation */}
          <div className="mt-6">
            <div className="px-3 mb-2 text-xs font-normal text-[var(--text-muted)]">
              Навигация
            </div>
            <nav aria-label="Основная навигация" className="flex flex-col gap-1">
              {NAV_TABS.map((tab) => {
                const isActive = currentView === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    type="button"
                    key={tab.id}
                    onClick={() => handleNav(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative h-9 px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-[var(--accent)]"
                      />
                    )}
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-5 flex items-center justify-center shrink-0">
                        <Icon
                          className={`w-[18px] h-[18px] ${
                            isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                          }`}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="truncate">{tab.label}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[var(--text-muted)] shrink-0">
                      {tab.index}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Operator Telemetry & Instrument Controls */}
        <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 space-y-3">
            {/* Rank Link */}
            <button
              type="button"
              onClick={() => handleNav('profile')}
              aria-label={`Квалификация: L${rankDef.level} ${rankDef.titleRu}. Открыть профиль`}
              title={`Квалификация: L${rankDef.level} ${rankDef.titleRu} (${rankDef.titleEn})`}
              className="w-full flex items-center justify-between gap-2 text-left rounded-md hover:bg-[var(--bg-elevated)] px-1 py-1 -mx-1 transition-colors duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs tabular-nums px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0">
                  L{rankDef.level}
                </span>
                <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {rankDef.shortTitle}
                </span>
              </span>
            </button>

            {/* Compact Tabular Metrics */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <div
                title="Целостность системы (HP). Ошибки в квизах снимают 1 HP, восстановление доступно в Блице"
                className="min-w-0"
              >
                <div className="text-xs text-[var(--text-muted)]">HP</div>
                <div
                  className={`font-mono text-xs font-medium tabular-nums mt-0.5 ${
                    isLowLives ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {user.lives}/{user.maxLives}
                </div>
              </div>
              <div title={`Серия активности: ${pluralDaysRu(user.streak)}`} className="min-w-0">
                <div className="text-xs text-[var(--text-muted)]">Серия</div>
                <div className="font-mono text-xs font-medium tabular-nums text-[var(--text-primary)] mt-0.5">
                  {user.streak} д
                </div>
              </div>
              <div title={`Накопленный опыт: ${user.xp} XP`} className="min-w-0">
                <div className="text-xs text-[var(--text-muted)]">Опыт</div>
                <div className="font-mono text-xs font-medium tabular-nums text-[var(--accent)] mt-0.5 truncate">
                  {user.xp}
                </div>
              </div>
            </div>
          </div>

          {/* Sound & Palette Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              aria-pressed={user.soundEnabled}
              title={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
            >
              {user.soundEnabled ? (
                <Volume2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[var(--status-danger)]" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleCycleTheme}
              aria-label={`Переключить палитру (текущая: ${themeInfo.label})`}
              title="Переключить палитру (Обсидиан / Охра / Кобальт)"
              className="h-9 flex-1 px-3 inline-flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0"
                />
                <span className="truncate">{themeInfo.label}</span>
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)] shrink-0">
                {themeInfo.short}
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Top Bar (< lg) */}
      <header className="lg:hidden sticky top-0 z-50 h-[52px] bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="h-full px-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            aria-label="CYBERZERO — главная"
            className="flex items-center gap-2 min-w-0 min-h-[36px] text-left cursor-pointer rounded-lg"
          >
            <HuginnAvatar
              size="xs"
              emotion={isLowLives ? 'angry' : 'idle'}
              rank={user.rank}
              track={user.selectedTrack}
              className="shrink-0"
            />
            <span className="font-sans text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
              CYBERZERO
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Tabular Metrics */}
            <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
              <span
                title="Целостность системы (HP)"
                className={`inline-flex items-center gap-1 ${
                  isLowLives ? 'text-[var(--status-danger)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>{user.lives}/{user.maxLives}</span>
              </span>

              <span
                title={`Серия: ${pluralDaysRu(user.streak)}`}
                className="inline-flex items-center gap-1 text-[var(--text-secondary)]"
              >
                <Flame className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>{user.streak}д</span>
              </span>

              <span
                title={`Опыт: ${user.xp} XP`}
                className="inline-flex items-center gap-1 text-[var(--accent)] font-medium"
              >
                <span>{user.xp}</span>
                <span className="hidden sm:inline text-[var(--text-muted)] font-normal">XP</span>
              </span>
            </div>

            {/* Sound & Palette Toggles */}
            <div className="flex items-center gap-1 pl-2 border-l border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={user.soundEnabled ? 'Выключить звук' : 'Включить звук'}
                aria-pressed={user.soundEnabled}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors duration-150 cursor-pointer"
              >
                {user.soundEnabled ? (
                  <Volume2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[var(--status-danger)]" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleCycleTheme}
                aria-label={`Переключить палитру (текущая: ${themeInfo.label})`}
                title={`Палитра: ${themeInfo.label}`}
                className="min-w-[36px] min-h-[36px] px-2 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
              >
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                <span>{themeInfo.short}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Bottom Tab Bar (< lg) */}
      <nav
        aria-label="Мобильная навигация"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] safe-area-bottom"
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
                className={`relative min-h-[56px] py-2 px-1 flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'text-[var(--text-primary)] bg-[var(--bg-elevated)]/60'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[var(--accent)]"
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
