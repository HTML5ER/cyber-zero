import React, { useContext, useEffect, useRef, useState } from 'react';
import { RefreshCw, X, Play, ChevronDown, ChevronUp, Cpu } from 'lucide-react';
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
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [overrideState, setOverrideState] = useState<{
    emotion: HuginnEmotion;
    message: string;
  } | null>(null);
  const [displayedText, setDisplayedText] = useState('');

  const pokeTimestampsRef = useRef<number[]>([]);
  const pokeIndexRef = useRef(0);
  const feedIndexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSoundAtRef = useRef(0);

  const baseEmotion: HuginnEmotion = emotion
    ? mapLegacyEmotion(emotion)
    : context.emotion;

  const activeEmotion: HuginnEmotion = overrideState?.emotion ?? baseEmotion;
  const quotePool = context.quotes.length > 0 ? context.quotes : ['HUGINN // ONLINE'];
  const fullText =
    overrideState?.message ??
    customMessage ??
    quotePool[currentQuoteIndex % quotePool.length];

  const [prevFullText, setPrevFullText] = useState(fullText);
  if (fullText !== prevFullText) {
    setPrevFullText(fullText);
    setDisplayedText('');
  }

  // Clear override if customMessage or event changes
  const contextKey = `${customMessage ?? ''}::${event ?? ''}::${screen}`;
  const [prevContextKey, setPrevContextKey] = useState(contextKey);
  if (contextKey !== prevContextKey) {
    setPrevContextKey(contextKey);
    if (overrideState) setOverrideState(null);
    setCurrentQuoteIndex(0);
  }

  // Typewriter effect driving 'talking' beak animation
  useEffect(() => {
    let idx = 0;

    timerRef.current = setInterval(() => {
      if (idx < fullText.length) {
        setDisplayedText(fullText.slice(0, idx + 1));
        const now = Date.now();
        if (idx % 3 === 0 && now - lastSoundAtRef.current >= 85) {
          sound.playKeyClick();
          lastSoundAtRef.current = now;
        }
        idx++;
      } else {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      }
    }, 28);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [fullText]);

  const finishTypingNow = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setDisplayedText(fullText);
  };

  const handleNextQuote = () => {
    if (displayedText.length < fullText.length) {
      finishTypingNow();
      return;
    }
    setOverrideState(null);
    sound.playBeep(920, 0.05);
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
        sound.playBeep(440, 0.06);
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
    sound.playBeep(1180, 0.06);
    setOverrideState({ emotion: 'proud', message: msg });
  };

  const handleContainerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      handleNextQuote();
    }
  };

  const isTyping = displayedText.length < fullText.length;
  const avatarEmotion: HuginnEmotion =
    isTyping && activeEmotion === 'idle' ? 'talking' : activeEmotion;

  const renderCompactStrip = (visibilityClass: string) => (
    <div
      onKeyDown={handleContainerKeyDown}
      className={`${visibilityClass} border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 rounded min-h-[72px] flex items-center gap-3 ${inline ? 'w-full' : ''}`}
    >
      <button
        type="button"
        onClick={handleAvatarPoke}
        aria-label="Переключить мысль HUGINN"
        title="Кликни на Хугина, чтобы переключить мысль"
        className="relative flex-shrink-0 min-w-[44px] min-h-[44px] p-1 rounded bg-[var(--bg-terminal)] border border-[var(--border-strong)] hover:border-[var(--accent)] flex items-center justify-center cursor-pointer transition-colors"
      >
        <HuginnAvatar
          size="sm"
          emotion={avatarEmotion}
          rank={user.rank}
          track={user.selectedTrack}
          interactive
        />
        {context.needsAttention && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--status-danger)] animate-pulse" />
        )}
      </button>

      <div
        onClick={() => {
          if (displayedText.length < fullText.length) {
            finishTypingNow();
          } else {
            handleNextQuote();
          }
        }}
        className="flex-1 min-w-0 cursor-pointer"
      >
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-mono text-xs font-bold text-[var(--accent)] uppercase tracking-wider truncate">
            HUGINN // RECON_AI
          </span>
          <span className="hidden sm:inline font-mono text-xs text-[var(--text-secondary)]">
            {context.badgeText}
          </span>
        </div>
        <p className="font-sans text-sm leading-snug text-[var(--text-primary)] line-clamp-2">
          {displayedText}
          <span className="inline-block w-1.5 h-3.5 bg-[var(--accent)] ml-1 align-middle animate-blink" />
        </p>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        {showFeedButton && (
          <button
            type="button"
            onClick={handleFeedPacket}
            aria-label="Угостить Хугина SYN-пакетом"
            className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--accent)] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Пакет</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleNextQuote}
          aria-label="Перезагрузить мысль HUGINN"
          className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">[TAB]</span>
        </button>

        {!compact && (
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            aria-label="Развернуть панель HUGINN"
            className="sm:hidden min-h-[44px] min-w-[44px] p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Скрыть HUGINN"
            className="min-h-[44px] min-w-[44px] p-2 rounded border border-[var(--border-subtle)] text-[var(--status-danger)] hover:bg-[var(--status-danger)]/15 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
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
        className={`${mobileExpanded ? 'block' : 'hidden sm:block'} border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 rounded relative ${inline ? 'w-full' : 'my-3'}`}
      >
        {/* Top Header Tag */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 mb-2.5 text-xs font-mono tracking-wider">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-block w-2 h-2 animate-pulse rounded-full flex-shrink-0 ${
                context.needsAttention ? 'bg-[var(--status-danger)]' : 'bg-[var(--accent)]'
              }`}
            />
            <span className="font-bold text-[var(--accent)] uppercase truncate">
              HUGINN // RECON_AI
            </span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-xs text-[var(--text-secondary)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded bg-[var(--bg-terminal)]">
              T{tierInfo.tier} · {tierInfo.titleRu}
            </span>
            {mobileExpanded && (
              <button
                type="button"
                onClick={() => setMobileExpanded(false)}
                aria-label="Свернуть панель HUGINN"
                className="sm:hidden min-h-[44px] min-w-[44px] text-[var(--text-secondary)] hover:text-[var(--accent)] p-1 rounded flex items-center justify-center cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Скрыть HUGINN"
                className="min-h-[44px] min-w-[44px] text-[var(--status-danger)] hover:bg-[var(--status-danger)]/20 px-2 py-1 rounded text-xs font-mono font-bold transition-colors flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
          {/* Interactive SVG Cyber-Raven Avatar */}
          <button
            type="button"
            onClick={handleAvatarPoke}
            aria-label="Переключить мысль HUGINN"
            title="Кликни на Хугина, чтобы переключить мысль"
            className="cursor-pointer group flex-shrink-0 select-none bg-[var(--bg-terminal)] border border-[var(--border-subtle)] hover:border-[var(--accent)] p-2.5 rounded transition-all duration-200 text-center w-full sm:w-[144px] flex flex-col items-center justify-center gap-1.5"
          >
            <HuginnAvatar
              size="md"
              emotion={avatarEmotion}
              rank={user.rank}
              track={user.selectedTrack}
              interactive
            />
            <div className="text-xs text-[var(--text-secondary)] font-mono uppercase tracking-tight group-hover:text-[var(--accent)] flex items-center justify-center gap-1">
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>РЕПЛИКА</span>
            </div>
          </button>

          {/* Dialogue Box */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-between self-stretch">
            <div
              onClick={() => {
                if (displayedText.length < fullText.length) {
                  finishTypingNow();
                }
              }}
              className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-3 rounded font-sans text-sm leading-relaxed text-[var(--text-primary)] relative min-h-[96px] flex flex-col justify-start cursor-pointer"
            >
              <div>
                <span className="text-[var(--accent)] font-mono font-bold mr-1.5">&gt;&gt;</span>
                {displayedText}
                <span className="inline-block w-2 h-3.5 bg-[var(--accent)] ml-1 align-middle animate-blink" />
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2 mt-2 text-xs text-[var(--text-secondary)] font-mono">
              <span className="text-[var(--text-secondary)]">{context.badgeText}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFeedPacket}
                  className="min-h-[44px] px-3 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--accent)] font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Пакет</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextQuote}
                  aria-label="Перезагрузить мысль HUGINN"
                  className="min-h-[44px] px-3 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>[TAB]</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
