import React, { useState, useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

export const WormVsVirusBlueprint: React.FC<BlueprintProps> = ({
  activeStageIdx,
  isPlaying
}) => {
  const [userTriggeredVirus, setUserTriggeredVirus] = useState(false);
  const [autoWormStage, setAutoWormStage] = useState(0);
  const [prevStageIdx, setPrevStageIdx] = useState(activeStageIdx);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Reset userTriggeredVirus to DORMANT whenever stage changes
  if (prevStageIdx !== activeStageIdx) {
    setPrevStageIdx(activeStageIdx);
    setUserTriggeredVirus(false);
    if (activeStageIdx === 0) {
      setAutoWormStage(0);
    }
  }

  // Synchronize SMIL pause/play with isPlaying
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (typeof svg.pauseAnimations === 'function' && typeof svg.unpauseAnimations === 'function') {
      try {
        if (isPlaying) {
          svg.unpauseAnimations();
        } else {
          svg.pauseAnimations();
        }
      } catch {
        // Fallback for environments lacking SMIL controls
      }
    }
  }, [isPlaying]);

  // Auto-progress worm infection ticker (SRV-02..SRV-04) every 900ms when playing
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setAutoWormStage((prev) => (prev < 3 ? prev + 1 : prev));
    }, 900);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Virus is infected only when user manually triggers the payload via simulated click
  const isVirusInfected = userTriggeredVirus;

  // Worm propagation: combine activeStageIdx with autonomous worm ticker
  const wormStage = Math.min(3, Math.max(activeStageIdx, autoWormStage));

  const animStyle = {
    animationPlayState: isPlaying ? 'running' : 'paused'
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 360"
      className="w-full h-auto select-none block"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="wvv-grad-virus" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a1a0f" />
          <stop offset="100%" stopColor="var(--bg-terminal)" />
        </linearGradient>
        <linearGradient id="wvv-grad-worm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a0a0f" />
          <stop offset="100%" stopColor="#080204" />
        </linearGradient>
        <filter id="wvv-glow-green" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="wvv-glow-red" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Split-screen backgrounds */}
      {/* Left pane: File Virus */}
      <rect x="10" y="10" width="380" height="340" rx="8" fill="url(#wvv-grad-virus)" stroke={isVirusInfected ? '#ff3366' : 'var(--accent)'} strokeWidth="1.5" />
      {/* Right pane: Network Worm */}
      <rect x="410" y="10" width="380" height="340" rx="8" fill="url(#wvv-grad-worm)" stroke="#ff3366" strokeWidth="1.5" />

      {/* Center Divider */}
      <line x1="400" y1="10" x2="400" y2="350" stroke="#33443b" strokeDasharray="6 4" strokeWidth="2" />

      {/* ================= LEFT SIDE: FILE VIRUS ================= */}
      <g>
        {/* Header */}
        <rect x="25" y="22" width="350" height="32" rx="4" fill="var(--bg-elevated)" stroke="var(--accent)" strokeWidth="1" />
        <text x="40" y="43" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
          ФАЙЛОВЫЙ ВИРУС // ТРЕБУЕТ КЛИК ЖЕРТВЫ
        </text>

        {/* File Icon & Container */}
        <g transform="translate(45, 75)">
          <rect
            x="0"
            y="0"
            width="310"
            height="130"
            rx="6"
            fill={isVirusInfected ? '#26000c' : 'var(--bg-terminal)'}
            stroke={isVirusInfected ? '#ff3366' : '#00e5ff'}
            strokeWidth="1.5"
          />

          {/* Desktop File Graphic */}
          <rect x="20" y="20" width="46" height="58" rx="4" fill="var(--bg-elevated)" stroke={isVirusInfected ? '#ff3366' : 'var(--accent)'} strokeWidth="1.5" />
          <polygon points="50,20 66,36 50,36" fill={isVirusInfected ? '#ff3366' : 'var(--accent)'} />
          <text x="23" y="60" fill="#ffffff" fontSize="12" fontWeight="bold" fontFamily="monospace">.EXE</text>

          {/* File Metadata */}
          <text x="80" y="38" fill="#ffffff" fontSize="14" fontWeight="bold" fontFamily="monospace">
            invoice_crack.exe
          </text>
          <text x="80" y="58" fill="#aaccbb" fontSize="12" fontFamily="monospace">
            Размер: 1.4 MB | MD5: e4d909c2...
          </text>
          <text
            x="80"
            y="80"
            fill={isVirusInfected ? '#ff3366' : '#00e5ff'}
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {isVirusInfected ? 'СТАТУС: INFECTED // PAYLOAD RUNNING' : 'СТАТУС: DORMANT // ЖДЕТ ЗАПУСКА'}
          </text>

          {/* Alert banner if infected */}
          {isVirusInfected && (
            <text x="80" y="105" fill="#ffb000" fontSize="12" fontWeight="bold" fontFamily="monospace">
              [!] INJECT: EXPLORER.EXE [4092]
            </text>
          )}
        </g>

        {/* Big Touch-Friendly Interactive Button */}
        <g
          data-testid="trigger-virus-exe"
          role="button"
          tabIndex={0}
          onClick={() => setUserTriggeredVirus(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setUserTriggeredVirus(true);
            }
          }}
          className="cursor-pointer"
        >
          <rect
            x="45"
            y="225"
            width="310"
            height="50"
            rx="8"
            fill={isVirusInfected ? '#330011' : 'var(--bg-elevated)'}
            stroke={isVirusInfected ? '#ff3366' : 'var(--accent)'}
            strokeWidth="2"
            filter={isVirusInfected ? 'url(#wvv-glow-red)' : 'url(#wvv-glow-green)'}
          />
          <text
            x="200"
            y="256"
            textAnchor="middle"
            fill={isVirusInfected ? '#ff3366' : 'var(--accent)'}
            fontSize="14"
            fontWeight="bold"
            fontFamily="monospace"
            letterSpacing="1"
          >
            {isVirusInfected ? '[!] ВИРУС АКТИВИРОВАН' : '[EXEC] ЗАПУСТИТЬ .EXE ЖЕРТВОЙ'}
          </text>
        </g>

        <text x="200" y="305" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
          {isVirusInfected
            ? 'Вирус внедрён: шифрует диск локально'
            : 'Без клика мыши вирус безопасен и спит'}
        </text>
      </g>

      {/* ================= RIGHT SIDE: NETWORK WORM ================= */}
      <g>
        {/* Header */}
        <rect x="425" y="22" width="350" height="32" rx="4" fill="#220008" stroke="#ff3366" strokeWidth="1" />
        <text x="440" y="43" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
          СЕТЕВОЙ ЧЕРВЬ // АВТОНОМНЫЙ ЭКСПЛОЙТ SMB
        </text>

        {/* 4 Servers Mesh Topology: SRV-01..SRV-04 */}
        <line x1="500" y1="120" x2="700" y2="120" stroke="#ff3366" strokeWidth="1.5" strokeDasharray="4 2" />
        <line x1="500" y1="120" x2="500" y2="230" stroke="#ff3366" strokeWidth="1.5" strokeDasharray="4 2" />
        <line x1="700" y1="120" x2="700" y2="230" stroke="#ff3366" strokeWidth="1.5" strokeDasharray="4 2" />
        <line x1="500" y1="230" x2="700" y2="230" stroke="#ff3366" strokeWidth="1.5" strokeDasharray="4 2" />
        <line x1="500" y1="120" x2="700" y2="230" stroke="#ff3366" strokeWidth="1" strokeOpacity="0.4" />

        {/* Animated SMB Packets */}
        <circle cx="500" cy="120" r="5" fill="#ff3366" filter="url(#wvv-glow-red)">
          <animate
            attributeName="cx"
            values="500;700;700;500;500"
            dur="2.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
          <animate
            attributeName="cy"
            values="120;120;230;230;120"
            dur="2.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
        <circle cx="700" cy="120" r="4" fill="#ffb000">
          <animate
            attributeName="cy"
            values="120;230;120"
            dur="1.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>

        {/* Server 1: SRV-01 */}
        <g transform="translate(440, 90)">
          <rect x="0" y="0" width="120" height="60" rx="6" fill="#33000b" stroke="#ff3366" strokeWidth="2" />
          <text x="60" y="24" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace">
            SRV-01
          </text>
          <text x="60" y="44" textAnchor="middle" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
            INFECTED // C2
          </text>
        </g>

        {/* Server 2: SRV-02 */}
        <g transform="translate(640, 90)">
          <rect
            x="0"
            y="0"
            width="120"
            height="60"
            rx="6"
            fill={wormStage >= 1 ? '#33000b' : '#0d1820'}
            stroke={wormStage >= 1 ? '#ff3366' : '#00e5ff'}
            strokeWidth="2"
          />
          <text x="60" y="24" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace">
            SRV-02
          </text>
          <text
            x="60"
            y="44"
            textAnchor="middle"
            fill={wormStage >= 1 ? '#ff3366' : '#00e5ff'}
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {wormStage >= 1 ? 'SMB:445 PWNED' : 'PORT 445 OPEN'}
          </text>
        </g>

        {/* Server 3: SRV-03 */}
        <g transform="translate(440, 200)">
          <rect
            x="0"
            y="0"
            width="120"
            height="60"
            rx="6"
            fill={wormStage >= 2 ? '#33000b' : '#0d1820'}
            stroke={wormStage >= 2 ? '#ff3366' : '#00e5ff'}
            strokeWidth="2"
          />
          <text x="60" y="24" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace">
            SRV-03
          </text>
          <text
            x="60"
            y="44"
            textAnchor="middle"
            fill={wormStage >= 2 ? '#ff3366' : '#00e5ff'}
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {wormStage >= 2 ? 'MS17-010 RCE' : 'PORT 445 OPEN'}
          </text>
        </g>

        {/* Server 4: SRV-04 */}
        <g transform="translate(640, 200)">
          <rect
            x="0"
            y="0"
            width="120"
            height="60"
            rx="6"
            fill={wormStage >= 3 ? '#33000b' : '#0d1820'}
            stroke={wormStage >= 3 ? '#ff3366' : '#00e5ff'}
            strokeWidth="2"
          />
          <text x="60" y="24" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace">
            SRV-04
          </text>
          <text
            x="60"
            y="44"
            textAnchor="middle"
            fill={wormStage >= 3 ? '#ff3366' : '#00e5ff'}
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            {wormStage >= 3 ? 'ENCRYPTED // LOCKED' : 'TARGET HOST'}
          </text>
        </g>

        {/* Bottom Worm Telemetry Badge */}
        <rect x="440" y="280" width="320" height="48" rx="6" fill="#150308" stroke="#ff3366" strokeWidth="1.5" />
        <text x="600" y="300" textAnchor="middle" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
          [!] ЭКСПЛОЙТ: ETERNALBLUE // SMBv1 RCE
        </text>
        <text x="600" y="318" textAnchor="middle" fill="#ffb000" fontSize="12" fontWeight="bold" fontFamily="monospace">
          [20s] SUBNET LOCKDOWN: АВТОНОМНОЕ ЗАРАЖЕНИЕ
        </text>
      </g>
    </svg>
  );
};
