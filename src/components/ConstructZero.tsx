import React, { useContext, useRef, useState } from 'react';
import { RefreshCw, X, ChevronDown, ChevronUp, Cpu } from 'lucide-react';
import { GameContext } from '../context/useGame';
import { sound } from '../utils/soundEffects';
import { HuginnAvatar } from './HuginnAvatar';
import {
  HUGINN_FEED_QUOTES,
  HUGINN_POKE_QUOTES,
  getHuginnTierInfo,
  mapLegacyEmotion,
  resolveHuginnContext,
  type HuginnEmotion,
  type HuginnEvent,
  type HuginnScreenContext
} from '../data/huginnDialogues';
import type { SpecializationTrack, UserRank } from '../types';

export interface ConstructZeroProps {
  emotion?: HuginnEmotion | 'grinning';
  customMessage?: string;
  onDismiss?: () => void;
  inline?: boolean;
  compact?: boolean;
  screen?: HuginnScreenContext;
  event?: HuginnEvent;
  showFeedButton?: boolean;
}

const FALLBACK_USER = {
  lives: 5,
  maxLives: 5,
  streak: 1,
  rank: 'trainee' as UserRank,
  selectedTrack: 'core' as SpecializationTrack,
  completedNodes: [] as string[]
};

export const ConstructZero: React.FC<ConstructZeroProps> = ({
  emotion,
  customMessage,
  onDismiss,
  inline = false,
  compact = false,
  screen = 'global',
  event,
  showFeedButton = false
}) => {
  const gameCtx = useContext(GameContext);
  const user = gameCtx?.user ?? FALLBACK_USER;

  const context = resolveHuginnContext({
    lives: user.lives,
    maxLives: user.maxLives,
    streak: user.streak,
    rank: user.rank,
    selectedTrack: user.selectedTrack,
    screen,
    event,
    completedCount: user.completedNodes.length
  });

  const tierInfo = getHuginnTierInfo(user.rank);

  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [dismissedCustomMessage, setDismissedCustomMessage] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [overrideState, setOverrideState] = useState<{
    emotion: HuginnEmotion;
    message: string;
  } | null>(null);

  const pokeTimestampsRef = useRef<number[]>([]);
  const pokeIndexRef = useRef(0);
  const feedIndexRef = useRef(0);

  const baseEmotion: HuginnEmotion = emotion
    ? mapLegacyEmotion(emotion)
    : context.emotion;

  const activeEmotion: HuginnEmotion = overrideState?.emotion ?? baseEmotion;
  const quotePool = context.quotes.length > 0 ? context.quotes : ['На связи.'];
  const activeCustomMessage = !dismissedCustomMessage ? customMessage : undefined;
  const fullText =
    overrideState?.message ??
    activeCustomMessage ??
    quotePool[currentQuoteIndex % quotePool.length];

  // Clear override and custom-message dismissal when customMessage, event, or screen changes
  const contextKey = `${customMessage ?? ''}::${event ?? ''}::${screen}`;
  const [prevContextKey, setPrevContextKey] = useState(contextKey);
  if (contextKey !== prevContextKey) {
    setPrevContextKey(contextKey);
    if (overrideState) setOverrideState(null);
    if (dismissedCustomMessage) setDismissedCustomMessage(false);
    setCurrentQuoteIndex(0);
  }

  const handleNextQuote = () => {
    const hadOverride = overrideState !== null;
    setOverrideState(null);
    sound.playBeep(920, 0.04);

    if (customMessage && !dismissedCustomMessage) {
      setDismissedCustomMessage(true);
      const nextIdx =
        quotePool.length > 1 && quotePool[0] === customMessage ? 1 : 0;
      setCurrentQuoteIndex(nextIdx);
      return;
    }

    if (hadOverride && customMessage) {
      setDismissedCustomMessage(true);
    }

    setCurrentQuoteIndex((prev) => (prev + 1) % quotePool.length);
  };

  const handleAvatarPoke = (e: React.MouseEvent<HTMLButtonElement>) => {
    const now = e.timeStamp;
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

    handleNextQuote();
  };

  const handleFeedPacket = () => {
    const msg = HUGINN_FEED_QUOTES[feedIndexRef.current % HUGINN_FEED_QUOTES.length];
    feedIndexRef.current += 1;
    pokeTimestampsRef.current = [];
    sound.playBeep(1180, 0.05);
    setOverrideState({ emotion: 'proud', message: msg });
  };

  const handleContainerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      handleNextQuote();
    }
  };

  const isAlert = activeEmotion === 'angry' || activeEmotion === 'glitch';
  const leftBarClass = isAlert
    ? 'border-l-2 border-l-[var(--status-danger)]'
    : 'border-l-2 border-l-[var(--accent)]';

  const renderCompactStrip = (visibilityClass: string) => (
    <div
      onKeyDown={handleContainerKeyDown}
      className={`${visibilityClass} bg-[var(--bg-surface)] border border-[var(--border-subtle)] ${leftBarClass} px-4 py-3 rounded-xl grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 ${inline ? 'w-full' : ''}`}
    >
      <button
        type="button"
        onClick={handleAvatarPoke}
        aria-label="Переключить мысль Huginn"
        title="Нажмите на Huginn, чтобы переключить заметку"
        className="col-start-1 row-start-1 sm:row-span-2 self-center relative flex-shrink-0 min-w-[44px] min-h-[44px] p-1 rounded-lg bg-[var(--bg-terminal)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.98]"
      >
        <HuginnAvatar
          size="sm"
          emotion={activeEmotion}
          rank={user.rank}
          track={user.selectedTrack}
          interactive
        />
        {context.needsAttention && (
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--status-danger)] ring-2 ring-[var(--bg-surface)]" />
        )}
      </button>

      <div className="col-start-2 row-start-1 min-w-0 flex flex-wrap items-center gap-2">
        <span className="font-sans text-sm font-medium text-[var(--text-primary)] truncate">
          Huginn
        </span>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)] bg-[var(--bg-terminal)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-md flex-shrink-0">
          T{tierInfo.tier}
        </span>
        <span className="font-sans text-xs text-[var(--text-secondary)] truncate">
          {context.badgeText}
        </span>
      </div>

      <div className="col-start-3 row-start-1 sm:row-span-2 self-center flex items-center gap-2 flex-shrink-0">
        {showFeedButton && (
          <button
            type="button"
            onClick={handleFeedPacket}
            aria-label="Угостить Хугина SYN-пакетом"
            className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] font-sans text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
          >
            <Cpu className="w-4 h-4 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">Пакет</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleNextQuote}
          aria-label="Перезагрузить мысль Huginn"
          className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-sans text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
        >
          <RefreshCw className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <kbd className="hidden sm:inline-flex items-center font-mono text-xs text-[var(--text-muted)] bg-[var(--bg-terminal)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-md">
            Tab
          </kbd>
        </button>

        {!compact && (
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            aria-label="Развернуть панель Huginn"
            className="sm:hidden min-h-[44px] min-w-[44px] p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.98]"
          >
            <ChevronDown className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Скрыть Huginn"
            className="min-h-[44px] min-w-[44px] p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:border-[var(--border-strong)] flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-[0.98]"
          >
            <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        onClick={handleNextQuote}
        className="col-span-3 sm:col-span-1 sm:col-start-2 row-start-2 min-w-0 border-t border-[var(--border-subtle)] pt-2 sm:border-t-0 sm:pt-0 cursor-pointer"
      >
        <p className="font-sans text-sm leading-relaxed text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 break-words">
          {fullText}
        </p>
      </div>
    </div>
  );

  if (compact) {
    return renderCompactStrip('');
  }

  return (
    <>
      {!mobileExpanded && renderCompactStrip('sm:hidden')}

      <div
        onKeyDown={handleContainerKeyDown}
        className={`${mobileExpanded ? 'block' : 'hidden sm:block'} bg-[var(--bg-surface)] border border-[var(--border-subtle)] ${leftBarClass} p-5 rounded-2xl relative ${inline ? 'w-full' : 'my-4'}`}
      >
        {/* Header Row */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 mb-4 gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${
                context.needsAttention ? 'bg-[var(--status-danger)]' : 'bg-[var(--accent)]'
              }`}
            />
            <span className="font-sans text-sm font-medium text-[var(--text-primary)] truncate">
              Huginn
            </span>
            <span className="font-sans text-xs text-[var(--text-secondary)] truncate">
              {context.badgeText}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-md bg-[var(--bg-terminal)]">
              T{tierInfo.tier} · {tierInfo.titleRu}
            </span>
            {mobileExpanded && (
              <button
                type="button"
                onClick={() => setMobileExpanded(false)}
                aria-label="Свернуть панель Huginn"
                className="sm:hidden min-h-[44px] min-w-[44px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-2 rounded-lg flex items-center justify-center cursor-pointer transition-colors duration-150"
              >
                <ChevronUp className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Скрыть Huginn"
                className="min-h-[44px] min-w-[44px] text-[var(--text-secondary)] hover:text-[var(--status-danger)] p-2 rounded-lg transition-colors duration-150 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
          {/* Interactive Obsidian Raven Portrait */}
          <button
            type="button"
            onClick={handleAvatarPoke}
            aria-label="Переключить мысль Huginn"
            title="Нажмите на Huginn, чтобы переключить заметку"
            className="cursor-pointer group flex-shrink-0 select-none bg-[var(--bg-terminal)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-3 rounded-xl transition-colors duration-150 active:scale-[0.98] flex flex-col items-center justify-center gap-2"
          >
            <HuginnAvatar
              size="md"
              emotion={activeEmotion}
              rank={user.rank}
              track={user.selectedTrack}
              interactive
            />
          </button>

          {/* Dialogue Body */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-between self-stretch gap-3">
            <div
              onClick={handleNextQuote}
              className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-4 rounded-xl font-sans text-sm leading-relaxed text-[var(--text-primary)] min-h-[88px] flex flex-col justify-center cursor-pointer transition-colors duration-150 hover:border-[var(--border-strong)]"
            >
              <p className="break-words">{fullText}</p>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2">
              <span className="font-sans text-xs text-[var(--text-muted)]">
                Нажмите на текст или Tab для следующей заметки
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFeedPacket}
                  aria-label="Угостить Хугина SYN-пакетом"
                  className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] font-sans text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
                >
                  <Cpu className="w-4 h-4 text-[var(--text-secondary)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Пакет</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextQuote}
                  aria-label="Перезагрузить мысль Huginn"
                  className="min-h-[44px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-sans text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
                >
                  <RefreshCw className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  <kbd className="font-mono text-xs text-[var(--text-muted)] bg-[var(--bg-terminal)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-md">
                    Tab
                  </kbd>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
