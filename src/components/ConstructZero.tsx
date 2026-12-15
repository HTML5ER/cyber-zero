import React, { useEffect, useState, useRef } from 'react';
import { CONSTRUCT_ZERO_FRAMES } from '../utils/asciiArt';
import { sound } from '../utils/soundEffects';

interface ConstructZeroProps {
  emotion?: 'idle' | 'talking' | 'grinning' | 'angry' | 'glitch';
  customMessage?: string;
  onDismiss?: () => void;
  inline?: boolean;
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
  inline = false
}) => {
  const [frame, setFrame] = useState<'idle' | 'talking1' | 'talking2' | 'grinning' | 'angry' | 'glitch'>('idle');
  const [displayedText, setDisplayedText] = useState('');
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);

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

  return (
    <div
      onKeyDown={handleContainerKeyDown}
      className={`border border-[#00ff66]/40 bg-[#020704]/90 p-3 sm:p-4 rounded shadow-[0_0_15px_rgba(0,255,102,0.15)] relative min-h-[160px] ${inline ? 'w-full' : 'my-4'}`}
    >
      {/* Top Header Tag */}
      <div className="flex items-center justify-between border-b border-[#00ff66]/30 pb-2 mb-3 text-xs tracking-wider">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-[#00ff66] animate-pulse rounded-full"></span>
          <span className="font-bold text-[#00ff66] uppercase">КОНСТРУКТ // ZERO [ROGUE_AI]</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#00ff66]/60 border border-[#00ff66]/30 px-1 py-0.5 rounded">
            SILVERHAND_CORE v2.077
          </span>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Скрыть Конструкта ZERO"
              className="text-[#ff3366] hover:bg-[#ff3366]/20 px-1.5 py-0.5 text-xs font-bold transition-colors cursor-pointer"
            >
              [X]
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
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
          className="cursor-pointer group flex-shrink-0 select-none bg-black/80 border border-[#00ff66]/30 hover:border-[#00ff66] p-2 rounded transition-all duration-200 text-center w-[190px] h-[135px] flex flex-col items-center justify-between overflow-hidden"
        >
          <pre className="text-[9.5px] sm:text-[10.5px] leading-tight text-[#00ff66] font-mono group-hover:text-glow-green overflow-hidden m-0 p-0 block w-full h-[105px]">
            {getFrameArt()}
          </pre>
          <div className="text-[9px] text-[#00ff66]/60 uppercase tracking-tighter group-hover:text-[#00ff66] w-full text-center">
            [▶ СЛЕДУЮЩАЯ РЕПЛИКА]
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
            className="bg-[#010402] border border-[#00ff66]/20 p-3 rounded font-mono text-xs sm:text-sm leading-relaxed text-[#caffd8] relative min-h-[96px] flex flex-col justify-start cursor-pointer"
          >
            <div>
              <span className="text-[#00ff66] font-bold mr-1.5">&gt;&gt;</span>
              {displayedText}
              <span className="inline-block w-2 h-3.5 bg-[#00ff66] ml-1 align-middle animate-blink"></span>
            </div>
          </div>

          <div className="flex justify-between items-center mt-2 text-[10px] sm:text-[11px] text-[#00ff66]/50 font-mono">
            <span>НАСТАВНИК: ДЖОННИ СИЛЬВЕРХЕНД</span>
            <button
              type="button"
              onClick={handleNextQuote}
              aria-label="Перезагрузить мысль Конструкта ZERO"
              className="hover:text-[#00ff66] cursor-pointer bg-transparent border-0 p-0 text-inherit font-mono"
            >
              ПЕРЕЗАГРУЗИТЬ МЫСЛЬ [TAB]
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
