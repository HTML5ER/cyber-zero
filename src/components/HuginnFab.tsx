import React, { useContext, useEffect, useRef, useState } from 'react';
import { Cpu, RefreshCw, X } from 'lucide-react';
import { GameContext } from '../context/useGame';
import { sound } from '../utils/soundEffects';
import { HuginnAvatar } from './HuginnAvatar';
import {
  HUGINN_FEED_QUOTES,
  HUGINN_POKE_QUOTES,
  getHuginnTierInfo,
  resolveHuginnContext,
  type HuginnEmotion,
  type HuginnScreenContext
} from '../data/huginnDialogues';
import type { SpecializationTrack, UserRank } from '../types';

const FALLBACK_USER = {
  lives: 5,
  maxLives: 5,
  streak: 1,
  rank: 'trainee' as UserRank,
  selectedTrack: 'core' as SpecializationTrack,
  completedNodes: [] as string[]
};

const TRACK_LABEL_MAP: Record<SpecializationTrack, string> = {
  core: 'Core',
  blue: 'Blue Team',
  red: 'Red Team',
  purple: 'Purple Team'
};

export const HuginnFab: React.FC = () => {
  const gameCtx = useContext(GameContext);
  const user = gameCtx?.user ?? FALLBACK_USER;
  const screen: HuginnScreenContext = gameCtx?.currentView ?? 'dashboard';

  const [isOpen, setIsOpen] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [overrideState, setOverrideState] = useState<{
    emotion: HuginnEmotion;
    message: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pokeTimestampsRef = useRef<number[]>([]);
  const pokeIndexRef = useRef(0);
  const feedIndexRef = useRef(0);

  const context = resolveHuginnContext({
    lives: user.lives,
    maxLives: user.maxLives,
    streak: user.streak,
    rank: user.rank,
    selectedTrack: user.selectedTrack,
    screen,
    completedCount: user.completedNodes.length
  });

  const tierInfo = getHuginnTierInfo(user.rank);
  const quotePool = context.quotes.length > 0 ? context.quotes : ['На связи.'];
  const activeQuote =
    overrideState?.message ?? quotePool[quoteIndex % quotePool.length];
  const activeEmotion: HuginnEmotion = overrideState?.emotion ?? context.emotion;

  // Reset transient override when navigating between views
  const [prevScreen, setPrevScreen] = useState(screen);
  if (screen !== prevScreen) {
    setPrevScreen(screen);
    setOverrideState(null);
    setQuoteIndex(0);
  }

  // Close on Escape or click outside when open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    sound.playBeep(980, 0.04);
    setIsOpen((prev) => !prev);
  };

  const handleNextThought = () => {
    sound.playBeep(920, 0.04);
    setOverrideState(null);
    setQuoteIndex((prev) => (prev + 1) % quotePool.length);
  };

  const handleFeedPacket = () => {
    const msg = HUGINN_FEED_QUOTES[feedIndexRef.current % HUGINN_FEED_QUOTES.length];
    feedIndexRef.current += 1;
    pokeTimestampsRef.current = [];
    sound.playBeep(1180, 0.05);
    setOverrideState({ emotion: 'proud', message: msg });
  };

  const handleAvatarPoke = () => {
    const now = Date.now();
    const recent = pokeTimestampsRef.current.filter((ts) => now - ts <= 4000);
    recent.push(now);
    pokeTimestampsRef.current = recent;

    if (recent.length >= 5) {
      const pokeEmotion: HuginnEmotion = recent.length >= 7 ? 'glitch' : 'angry';
      const msg = HUGINN_POKE_QUOTES[pokeIndexRef.current % HUGINN_POKE_QUOTES.length];
      pokeIndexRef.current += 1;
      if (pokeEmotion === 'glitch') {
        sound.playError();
      } else {
        sound.playBeep(440, 0.05);
      }
      setOverrideState({ emotion: pokeEmotion, message: msg });
      return;
    }

    handleNextThought();
  };

  const trackLabel = TRACK_LABEL_MAP[user.selectedTrack ?? 'core'] ?? 'Core';

  return (
    <div
      ref={containerRef}
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 flex flex-col items-end gap-2"
    >
      {isOpen && (
        <div
          role="dialog"
          aria-label="Huginn — помощник"
          className="w-[min(calc(100vw-2rem),352px)] bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-lg p-4 space-y-4 transition-[transform,opacity] duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  context.needsAttention
                    ? 'bg-[var(--status-danger)]'
                    : 'bg-[var(--accent)]'
                }`}
              />
              <span className="font-sans text-sm font-medium text-[var(--text-primary)] truncate">
                Huginn
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)] border border-[var(--border-subtle)] bg-[var(--bg-terminal)] px-2 py-0.5 rounded-md flex-shrink-0">
                T{tierInfo.tier}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Закрыть подсказку Хугина"
              className="min-h-[44px] min-w-[44px] -mr-2 -my-2 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors duration-150"
            >
              <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={handleAvatarPoke}
              aria-label="Погладить или переключить реплику Хугина"
              className="flex-shrink-0 p-1 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer transition-colors duration-150 active:scale-[0.98]"
            >
              <HuginnAvatar
                size="md"
                emotion={activeEmotion}
                rank={user.rank}
                track={user.selectedTrack}
                interactive
              />
            </button>

            <div className="flex-1 min-w-0 space-y-2">
              <p className="font-sans text-sm leading-relaxed text-[var(--text-primary)]">
                {activeQuote}
              </p>
              <div className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                HP {user.lives}/{user.maxLives} · {user.streak} дн. · {trackLabel}
              </div>
            </div>
          </div>

          {/* Footer actions */}
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={handleNextThought}
              className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] font-sans text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
            >
              <RefreshCw className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Ещё мысль</span>
            </button>
            <button
              type="button"
              onClick={handleFeedPacket}
              className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] hover:bg-[var(--bg-terminal)] text-[var(--text-primary)] font-sans text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
            >
              <Cpu className="w-4 h-4 shrink-0 text-[var(--accent)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Угостить пакетом</span>
            </button>
          </div>
        </div>
      )}

      {/* Low-profile Matte Dock Button */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Открыть помощника Хугина"
        aria-expanded={isOpen}
        className="relative w-11 h-11 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] shadow-lg flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.98]"
      >
        <HuginnAvatar
          size="xs"
          emotion={activeEmotion}
          rank={user.rank}
          track={user.selectedTrack}
          interactive
        />
        {context.needsAttention && (
          <span
            data-testid="huginn-attention-dot"
            className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--status-danger)] ring-2 ring-[var(--bg-base)]"
          />
        )}
      </button>
    </div>
  );
};
