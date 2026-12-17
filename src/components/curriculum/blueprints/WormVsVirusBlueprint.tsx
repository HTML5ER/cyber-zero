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
      {/* Split-screen Instrument Plates */}
      {/* Left pane: File Virus */}
      <rect
        x="10"
        y="10"
        width="380"
        height="340"
        rx="12"
        fill="var(--bg-base)"
        stroke={isVirusInfected ? 'var(--status-danger)' : 'var(--border-subtle)'}
        strokeWidth={isVirusInfected ? '1.5' : '1'}
      />
      {/* Right pane: Network Worm */}
      <rect
        x="410"
        y="10"
        width="380"
        height="340"
        rx="12"
        fill="var(--bg-base)"
        stroke="var(--border-subtle)"
        strokeWidth="1"
      />

      {/* Center Divider */}
      <line
        x1="400"
        y1="18"
        x2="400"
        y2="342"
        stroke="var(--border-strong)"
        strokeDasharray="4 4"
        strokeWidth="1"
      />

      {/* ================= LEFT SIDE: FILE VIRUS ================= */}
      <g>
        {/* Header */}
        <rect
          x="24"
          y="22"
          width="352"
          height="32"
          rx="6"
          fill="var(--bg-surface)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <rect
          x="24"
          y="27"
          width="2.5"
          height="22"
          rx="1"
          fill={isVirusInfected ? 'var(--status-danger)' : 'var(--accent)'}
        />
        <text
          x="38"
          y="42"
          fill={isVirusInfected ? 'var(--status-danger)' : 'var(--accent)'}
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Файловый вирус — требует клик жертвы
        </text>

        {/* File Icon & Container */}
        <g transform="translate(38, 72)">
          <rect
            x="0"
            y="0"
            width="324"
            height="132"
            rx="8"
            fill="var(--bg-surface)"
            stroke={isVirusInfected ? 'var(--status-danger)' : 'var(--border-strong)'}
            strokeWidth={isVirusInfected ? '1.5' : '1'}
          />

          {/* Desktop File Graphic */}
          <rect
            x="18"
            y="20"
            width="46"
            height="58"
            rx="6"
            fill="var(--bg-elevated)"
            stroke={isVirusInfected ? 'var(--status-danger)' : 'var(--accent)'}
            strokeWidth="1"
          />
          <polygon
            points="48,20 64,36 48,36"
            fill={isVirusInfected ? 'var(--status-danger)' : 'var(--accent)'}
          />
          <text
            x="41"
            y="60"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="12"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            .EXE
          </text>

          {/* File Metadata */}
          <text
            x="78"
            y="38"
            fill="var(--text-primary)"
            fontSize="14"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            invoice_crack.exe
          </text>
          <text
            x="78"
            y="58"
            fill="var(--text-secondary)"
            fontSize="12"
            fontFamily="var(--font-mono)"
          >
            Размер: 1.4 MB · MD5: e4d909c2
          </text>
          <text
            x="78"
            y="82"
            fill={isVirusInfected ? 'var(--status-danger)' : 'var(--status-info)'}
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            {isVirusInfected
              ? 'Статус: Infected · payload running'
              : 'Статус: Dormant · ждёт запуска'}
          </text>

          {/* Alert banner if infected */}
          {isVirusInfected && (
            <text
              x="78"
              y="108"
              fill="var(--status-warn)"
              fontSize="12"
              fontWeight="500"
              fontFamily="var(--font-mono)"
            >
              Inject: explorer.exe [PID 4092]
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
            x="38"
            y="224"
            width="324"
            height="48"
            rx="8"
            fill={isVirusInfected ? 'var(--bg-elevated)' : 'var(--text-primary)'}
            stroke={isVirusInfected ? 'var(--status-danger)' : 'var(--text-primary)'}
            strokeWidth="1.5"
          />
          <text
            x="200"
            y="253"
            textAnchor="middle"
            fill={isVirusInfected ? 'var(--status-danger)' : 'var(--bg-base)'}
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-sans)"
          >
            {isVirusInfected ? 'Вирус активирован' : 'Запустить .exe жертвой'}
          </text>
        </g>

        <text
          x="200"
          y="304"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          {isVirusInfected
            ? 'Вирус внедрён: шифрует диск локально'
            : 'Без клика пользователя файл неактивен'}
        </text>
      </g>

      {/* ================= RIGHT SIDE: NETWORK WORM ================= */}
      <g>
        {/* Header */}
        <rect
          x="424"
          y="22"
          width="352"
          height="32"
          rx="6"
          fill="var(--bg-surface)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <rect x="424" y="27" width="2.5" height="22" rx="1" fill="var(--status-danger)" />
        <text
          x="438"
          y="42"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Сетевой червь — автономный эксплойт SMB
        </text>

        {/* 4 Servers Mesh Topology: SRV-01..SRV-04 */}
        <line
          x1="500"
          y1="118"
          x2="700"
          y2="118"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line
          x1="500"
          y1="118"
          x2="500"
          y2="226"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line
          x1="700"
          y1="118"
          x2="700"
          y2="226"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line
          x1="500"
          y1="226"
          x2="700"
          y2="226"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line
          x1="500"
          y1="118"
          x2="700"
          y2="226"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />

        {/* Animated SMB Packets */}
        <circle cx="500" cy="118" r="4.5" fill="var(--status-danger)">
          <animate
            attributeName="cx"
            values="500;700;700;500;500"
            dur="2.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
          <animate
            attributeName="cy"
            values="118;118;226;226;118"
            dur="2.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
        <circle cx="700" cy="118" r="3.5" fill="var(--status-warn)">
          <animate
            attributeName="cy"
            values="118;226;118"
            dur="1.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>

        {/* Server 1: SRV-01 */}
        <g transform="translate(436, 86)">
          <rect
            x="0"
            y="0"
            width="128"
            height="62"
            rx="8"
            fill="var(--bg-elevated)"
            stroke="var(--status-danger)"
            strokeWidth="1.5"
          />
          <text
            x="64"
            y="25"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            SRV-01
          </text>
          <text
            x="64"
            y="46"
            textAnchor="middle"
            fill="var(--status-danger)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            Infected · C2
          </text>
        </g>

        {/* Server 2: SRV-02 */}
        <g transform="translate(636, 86)">
          <rect
            x="0"
            y="0"
            width="128"
            height="62"
            rx="8"
            fill={wormStage >= 1 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
            stroke={wormStage >= 1 ? 'var(--status-danger)' : 'var(--status-info)'}
            strokeWidth={wormStage >= 1 ? '1.5' : '1'}
          />
          <text
            x="64"
            y="25"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            SRV-02
          </text>
          <text
            x="64"
            y="46"
            textAnchor="middle"
            fill={wormStage >= 1 ? 'var(--status-danger)' : 'var(--status-info)'}
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            {wormStage >= 1 ? 'SMB:445 pwned' : 'Port 445 open'}
          </text>
        </g>

        {/* Server 3: SRV-03 */}
        <g transform="translate(436, 194)">
          <rect
            x="0"
            y="0"
            width="128"
            height="62"
            rx="8"
            fill={wormStage >= 2 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
            stroke={wormStage >= 2 ? 'var(--status-danger)' : 'var(--status-info)'}
            strokeWidth={wormStage >= 2 ? '1.5' : '1'}
          />
          <text
            x="64"
            y="25"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            SRV-03
          </text>
          <text
            x="64"
            y="46"
            textAnchor="middle"
            fill={wormStage >= 2 ? 'var(--status-danger)' : 'var(--status-info)'}
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            {wormStage >= 2 ? 'MS17-010 RCE' : 'Port 445 open'}
          </text>
        </g>

        {/* Server 4: SRV-04 */}
        <g transform="translate(636, 194)">
          <rect
            x="0"
            y="0"
            width="128"
            height="62"
            rx="8"
            fill={wormStage >= 3 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
            stroke={wormStage >= 3 ? 'var(--status-danger)' : 'var(--status-info)'}
            strokeWidth={wormStage >= 3 ? '1.5' : '1'}
          />
          <text
            x="64"
            y="25"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="13"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            SRV-04
          </text>
          <text
            x="64"
            y="46"
            textAnchor="middle"
            fill={wormStage >= 3 ? 'var(--status-danger)' : 'var(--status-info)'}
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            {wormStage >= 3 ? 'Encrypted · lock' : 'Target host'}
          </text>
        </g>

        {/* Bottom Worm Telemetry Badge */}
        <rect
          x="436"
          y="278"
          width="328"
          height="52"
          rx="8"
          fill="var(--bg-terminal)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <rect x="436" y="286" width="2.5" height="36" rx="1" fill="var(--status-danger)" />
        <text
          x="600"
          y="299"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Эксплойт: EternalBlue · SMBv1 RCE
        </text>
        <text
          x="600"
          y="319"
          textAnchor="middle"
          fill="var(--status-warn)"
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-sans)"
        >
          20 с · Автономное заражение подсети
        </text>
      </g>
    </svg>
  );
};
