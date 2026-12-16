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
  const quotePool = context.quotes.length > 0 ? context.quotes : ['HUGINN // ONLINE'];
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
    sound.playBeep(920, 0.05);
    setOverrideState(null);
    setQuoteIndex((prev) => (prev + 1) % quotePool.length);
  };

  const handleFeedPacket = () => {
    const msg = HUGINN_FEED_QUOTES[feedIndexRef.current % HUGINN_FEED_QUOTES.length];
    feedIndexRef.current += 1;
    pokeTimestampsRef.current = [];
    sound.playBeep(1180, 0.06);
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
        sound.playBeep(440, 0.06);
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
      className="fixed bottom-20 right-3 md:bottom-6 md:right-6 z-40 flex flex-col items-end gap-2"
    >
      {isOpen && (
        <div
          role="dialog"
          aria-label="HUGINN // RECON_AI"
          className="w-[min(calc(100vw-1.5rem),340px)] bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-strong)] rounded shadow-2xl p-3 space-y-3"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  context.needsAttention
                    ? 'bg-[var(--status-danger)] animate-pulse'
                    : 'bg-[var(--accent)]'
                }`}
              />
              <span className="font-mono text-xs font-bold text-[var(--accent)] truncate">
                HUGINN // RECON_AI
              </span>
              <span className="font-mono text-xs text-[var(--text-secondary)] border border-[var(--border-subtle)] bg-[var(--bg-terminal)] px-1.5 py-0.5 rounded flex-shrink-0">
                T{tierInfo.tier}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Закрыть подсказку Хугина"
              className="min-h-[44px] min-w-[44px] -mr-1.5 -my-1.5 flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={handleAvatarPoke}
              aria-label="Погладить или переключить реплику Хугина"
              className="flex-shrink-0 p-1.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] hover:border-[var(--accent)] cursor-pointer transition-colors"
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
              <p className="font-sans text-sm leading-snug text-[var(--text-primary)]">
                {activeQuote}
              </p>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                HP {user.lives}/{user.maxLives} · {user.streak}д · {trackLabel}
              </div>
            </div>
          </div>

          {/* Footer actions */}
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={handleNextThought}
              className="min-h-[44px] px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-primary)] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span>Ещё мысль</span>
            </button>
            <button
              type="button"
              onClick={handleFeedPacket}
              className="min-h-[44px] px-2.5 py-1.5 rounded bg-[var(--accent)]/15 border border-[var(--border-strong)] hover:bg-[var(--accent)]/25 text-[var(--accent)] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Угостить пакетом</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Открыть помощника Хугина"
        aria-expanded={isOpen}
        className="relative min-h-[52px] min-w-[52px] p-1 rounded bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] hover:border-[var(--accent)] shadow-lg backdrop-blur flex items-center justify-center cursor-pointer transition-colors"
      >
        <HuginnAvatar
          size="sm"
          emotion={activeEmotion}
          rank={user.rank}
          track={user.selectedTrack}
          interactive
        />
        {context.needsAttention && (
          <span
            data-testid="huginn-attention-dot"
            className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--status-danger)] animate-pulse"
          />
        )}
      </button>
    </div>
  );
};
