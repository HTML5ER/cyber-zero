import React, { useEffect, useState, useRef } from 'react';
import { CONSTRUCT_ZERO_FRAMES } from '../utils/asciiArt';
import { sound } from '../utils/soundEffects';
import { Terminal, RefreshCw, X, Play, ChevronDown, ChevronUp } from 'lucide-react';

interface ConstructZeroProps {
  emotion?: 'idle' | 'talking' | 'grinning' | 'angry' | 'glitch';
  customMessage?: string;
  onDismiss?: () => void;
  inline?: boolean;
  compact?: boolean;
}

const SILVERHAND_QUOTES = [
  "Проснись, самурай. Твой терминал только что просканировали, а ты даже права на /etc/shadow не проверил.",
  "Запомни: безопасность — это иллюзия корпоратов. Мы здесь, чтобы ломать их заборы и строить нормальные стены.",
  "Думаешь, `chmod 777` решит твои траблы? Ты бы ещё ключ под коврик положил и вывеску 'WELCOME' включил.",
  "В сети нет невиновных. Есть те, кого уже взломали, и те, кто об этом ещё не догадывается.",
  "Шевели извилинами, чумба. Ни один фаервол не спасёт от админа, забывшего сменить дефолтный пароль 'admin123'.",
  "Стрик держишь? Молодец. Один пропущенный день — и твоя кибердека превратится в кирпич.",
  "Не доверяй логам, пока не проверишь их контрольную сумму. Корпораты подделывают аудит на раз-два."
];

export const ConstructZero: React.FC<ConstructZeroProps> = ({
  emotion = 'idle',
  customMessage,
  onDismiss,
  inline = false,
  compact = false
}) => {
  const [frame, setFrame] = useState<'idle' | 'talking1' | 'talking2' | 'grinning' | 'angry' | 'glitch'>('idle');
  const [displayedText, setDisplayedText] = useState('');
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const fullText = customMessage || SILVERHAND_QUOTES[currentQuoteIndex];
  const [prevFullText, setPrevFullText] = useState(fullText);
  if (fullText !== prevFullText) {
    setPrevFullText(fullText);
    setDisplayedText('');
  }

  const mouthToggleRef = useRef(false);
  const emotionRef = useRef(emotion);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSoundAtRef = useRef(0);

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  // Typewriter effect & smooth talking animation
  useEffect(() => {
    let idx = 0;
    let mouthTick = 0;

    timerRef.current = setInterval(() => {
      if (idx < fullText.length) {
        setDisplayedText(fullText.slice(0, idx + 1));
        const now = Date.now();
        if (idx % 3 === 0 && now - lastSoundAtRef.current >= 85) {
          sound.playKeyClick();
          lastSoundAtRef.current = now;
        }
        idx++;
        mouthTick++;

        // Toggle mouth frame only every 4th character (~120ms) for smooth natural talking
        if (mouthTick % 4 === 0) {
          const currentEmotion = emotionRef.current;
          if (currentEmotion === 'idle' || currentEmotion === 'talking') {
            mouthToggleRef.current = !mouthToggleRef.current;
            setFrame(mouthToggleRef.current ? 'talking1' : 'talking2');
          }
        }
      } else {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const currentEmotion = emotionRef.current;
        if (currentEmotion === 'grinning') setFrame('grinning');
        else if (currentEmotion === 'angry') setFrame('angry');
        else if (currentEmotion === 'glitch') setFrame('glitch');
        else setFrame('idle');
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
    const currentEmotion = emotionRef.current;
    if (currentEmotion === 'grinning') setFrame('grinning');
    else if (currentEmotion === 'angry') setFrame('angry');
    else if (currentEmotion === 'glitch') setFrame('glitch');
    else setFrame('idle');
  };

  // Next quote (or skip typing if still animating)
  const handleNextQuote = () => {
    if (displayedText.length < fullText.length) {
      finishTypingNow();
      return;
    }
    sound.playBeep(920, 0.05);
    setCurrentQuoteIndex((prev) => (prev + 1) % SILVERHAND_QUOTES.length);
  };

  const handleContainerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      handleNextQuote();
    }
  };

  const getFrameArt = () => {
    if (emotion === 'angry') return CONSTRUCT_ZERO_FRAMES.angry;
    if (emotion === 'glitch') return CONSTRUCT_ZERO_FRAMES.glitch;
    if (emotion === 'grinning') return CONSTRUCT_ZERO_FRAMES.grinning;
    if (frame === 'talking1') return CONSTRUCT_ZERO_FRAMES.talking1;
    if (frame === 'talking2') return CONSTRUCT_ZERO_FRAMES.talking2;
    return CONSTRUCT_ZERO_FRAMES.idle;
  };

  const renderCompactStrip = (visibilityClass: string) => (
    <div
      onKeyDown={handleContainerKeyDown}
      className={`${visibilityClass} border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2.5 rounded min-h-[72px] flex items-center gap-3 ${inline ? 'w-full' : ''}`}
    >
      {/* Compact Terminal Avatar Badge */}
      <button
        type="button"
        onClick={handleNextQuote}
        aria-label="Переключить мысль Конструкта ZERO"
        title="Кликни, чтобы переключить мысль Конструкта"
        className="relative flex-shrink-0 w-11 h-11 rounded bg-[var(--bg-terminal)] border border-[var(--border-strong)] hover:border-[var(--accent)] text-[var(--accent)] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
      >
        <Terminal className="w-4 h-4" />
        <span className="font-mono text-xs font-bold leading-none">Z0</span>
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
      </button>

      {/* Readable Typed Quote */}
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
          <span className="font-mono text-xs font-bold text-[var(--accent)] uppercase tracking-wider">
            ZERO // ROGUE_AI
          </span>
        </div>
        <p className="font-sans text-sm leading-snug text-[var(--text-primary)] line-clamp-2">
          {displayedText}
          <span className="inline-block w-1.5 h-3.5 bg-[var(--accent)] ml-1 align-middle animate-blink" />
        </p>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          type="button"
          onClick={handleNextQuote}
          aria-label="Перезагрузить мысль Конструкта ZERO"
          className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">[TAB]</span>
        </button>

        {!compact && (
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            aria-label="Развернуть терминал Конструкта ZERO"
            className="sm:hidden min-h-[44px] min-w-[44px] p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Скрыть Конструкта ZERO"
            className="min-h-[44px] min-w-[44px] p-2 rounded border border-[var(--border-subtle)] text-[var(--status-danger)] hover:bg-[var(--status-danger)]/15 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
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
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 bg-[var(--accent)] animate-pulse rounded-full" />
            <span className="font-bold text-[var(--accent)] uppercase">КОНСТРУКТ // ZERO [ROGUE_AI]</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-secondary)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded bg-[var(--bg-terminal)]">
              SILVERHAND_CORE v2.077
            </span>
            {mobileExpanded && (
              <button
                type="button"
                onClick={() => setMobileExpanded(false)}
                aria-label="Свернуть терминал Конструкта ZERO"
                className="sm:hidden text-[var(--text-secondary)] hover:text-[var(--accent)] p-1 rounded cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Скрыть Конструкта ZERO"
                className="text-[var(--status-danger)] hover:bg-[var(--status-danger)]/20 px-1.5 py-0.5 rounded text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                [X]
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
          {/* Animated ASCII Face - Strictly Fixed Dimensions to prevent ANY layout shift */}
          <div
            role="button"
            tabIndex={0}
            onClick={handleNextQuote}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNextQuote();
              }
            }}
            aria-label="Переключить мысль Конструкта ZERO"
            title="Кликни, чтобы переключить мысль Конструкта"
            className="cursor-pointer group flex-shrink-0 select-none bg-[var(--bg-terminal)] border border-[var(--border-subtle)] hover:border-[var(--accent)] p-2 rounded transition-all duration-200 text-center w-[184px] h-[126px] flex flex-col items-center justify-between overflow-hidden"
          >
            <pre className="text-[9.5px] sm:text-[10px] leading-tight text-[var(--accent)] font-mono overflow-hidden m-0 p-0 block w-full h-[96px]">
              {getFrameArt()}
            </pre>
            <div className="text-xs text-[var(--text-secondary)] font-mono uppercase tracking-tight group-hover:text-[var(--accent)] w-full flex items-center justify-center gap-1">
              <Play className="w-3 h-3 fill-current" />
              <span>РЕПЛИКА</span>
            </div>
          </div>

          {/* Dialogue Box - Stable Minimum Height */}
          <div className="flex-1 min-w-0 w-full flex flex-col justify-between self-stretch">
            <div
              onClick={() => {
                if (displayedText.length < fullText.length) {
                  finishTypingNow();
                }
              }}
              className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-2.5 rounded font-sans text-sm leading-relaxed text-[var(--text-primary)] relative min-h-[88px] flex flex-col justify-start cursor-pointer"
            >
              <div>
                <span className="text-[var(--accent)] font-mono font-bold mr-1.5">&gt;&gt;</span>
                {displayedText}
                <span className="inline-block w-2 h-3.5 bg-[var(--accent)] ml-1 align-middle animate-blink" />
              </div>
            </div>

            <div className="flex justify-between items-center mt-2 text-xs text-[var(--text-secondary)] font-mono">
              <span>НАСТАВНИК: ДЖОННИ СИЛЬВЕРХЕНД</span>
              <button
                type="button"
                onClick={handleNextQuote}
                aria-label="Перезагрузить мысль Конструкта ZERO"
                className="hover:text-[var(--accent)] cursor-pointer bg-transparent border-0 p-0 text-inherit font-mono"
              >
                ПЕРЕЗАГРУЗИТЬ МЫСЛЬ [TAB]
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
