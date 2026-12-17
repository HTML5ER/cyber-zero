import React, { useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

export const ArpMitmBlueprint: React.FC<BlueprintProps> = ({
  activeStageIdx,
  isPlaying,
  lessonTitle
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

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

  // Phase 0: Normal connection, Phase 1: ARP Poisoning, Phase 2: Traffic intercepted via MITM loop
  const phase = Math.min(2, activeStageIdx);

  const animStyle = {
    animationPlayState: isPlaying ? 'running' : 'paused'
  };

  const isEmailAuth = /spf|dkim|dmarc|почт|email|smtp/i.test(lessonTitle || '');
  const headerTitle = isEmailAuth
    ? 'Антиспуфинг почты — валидация SPF, DKIM и DMARC'
    : 'L2 MITM перехват — ARP Spoofing и анализ трафика';

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 360"
      className="w-full h-auto select-none block"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Instrument Plate */}
      <rect
        x="10"
        y="10"
        width="780"
        height="340"
        rx="12"
        fill="var(--bg-base)"
        stroke="var(--border-subtle)"
        strokeWidth="1"
      />
      <line x1="24" y1="42" x2="776" y2="42" stroke="var(--border-subtle)" strokeWidth="1" />

      {/* Header */}
      <text
        x="400"
        y="31"
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="13"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        {headerTitle}
      </text>

      {/* Normal vs Intercepted Network Paths */}
      {phase === 0 ? (
        <line
          x1="250"
          y1="120"
          x2="550"
          y2="120"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />
      ) : (
        <path
          d="M 160 120 Q 400 240, 400 240 Q 400 240, 640 120"
          fill="none"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
          strokeDasharray="5 3"
        />
      )}

      {/* Animated Packets */}
      {phase === 0 ? (
        <circle cx="250" cy="120" r="4.5" fill="var(--accent)">
          <animate
            attributeName="cx"
            values="250;550;250"
            dur="2.5s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      ) : (
        <circle cx="160" cy="120" r="5" fill="var(--status-warn)">
          <animate
            attributeName="cx"
            values="160;400;640;400;160"
            dur="3.2s"
            repeatCount="indefinite"
            style={animStyle}
          />
          <animate
            attributeName="cy"
            values="120;240;120;240;120"
            dur="3.2s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      )}

      {/* ================= 1. VICTIM NODE (LEFT) ================= */}
      <g transform="translate(44, 68)">
        <rect
          x="0"
          y="0"
          width="206"
          height="104"
          rx="8"
          fill="var(--bg-surface)"
          stroke={phase >= 1 ? 'var(--status-danger)' : 'var(--border-strong)'}
          strokeWidth={phase >= 1 ? '1.5' : '1'}
        />
        <rect
          x="0"
          y="10"
          width="2.5"
          height="84"
          rx="1"
          fill={phase >= 1 ? 'var(--status-danger)' : 'var(--status-info)'}
        />
        <text
          x="103"
          y="25"
          textAnchor="middle"
          fill="var(--status-info)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          HOST · Жертва
        </text>
        <text
          x="103"
          y="47"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          IP: 192.168.1.10
        </text>
        <text
          x="103"
          y="67"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          MAC: 00:AA:11:22:33:44
        </text>
        <text
          x="103"
          y="89"
          textAnchor="middle"
          fill={phase >= 1 ? 'var(--status-danger)' : 'var(--status-success)'}
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          {phase >= 1 ? 'ARP-кэш отравлен' : 'ARP-кэш: легитимный'}
        </text>
      </g>

      {/* ================= 2. GATEWAY NODE (RIGHT) ================= */}
      <g transform="translate(550, 68)">
        <rect
          x="0"
          y="0"
          width="206"
          height="104"
          rx="8"
          fill="var(--bg-surface)"
          stroke={phase >= 1 ? 'var(--status-danger)' : 'var(--border-strong)'}
          strokeWidth={phase >= 1 ? '1.5' : '1'}
        />
        <rect
          x="0"
          y="10"
          width="2.5"
          height="84"
          rx="1"
          fill={phase >= 1 ? 'var(--status-danger)' : 'var(--accent)'}
        />
        <text
          x="103"
          y="25"
          textAnchor="middle"
          fill="var(--accent)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          GW · Шлюз (Router)
        </text>
        <text
          x="103"
          y="47"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          IP: 192.168.1.1
        </text>
        <text
          x="103"
          y="67"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          MAC: 00:BB:22:33:44:55
        </text>
        <text
          x="103"
          y="89"
          textAnchor="middle"
          fill={phase >= 1 ? 'var(--status-danger)' : 'var(--status-success)'}
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          {phase >= 1 ? 'ARP-кэш отравлен' : 'ARP-кэш: легитимный'}
        </text>
      </g>

      {/* ================= 3. ATTACKER MITM NODE (BOTTOM CENTER) ================= */}
      <g transform="translate(274, 188)">
        <rect
          x="0"
          y="0"
          width="252"
          height="106"
          rx="8"
          fill="var(--bg-elevated)"
          stroke={phase >= 1 ? 'var(--status-danger)' : 'var(--border-strong)'}
          strokeWidth={phase >= 1 ? '1.5' : '1'}
        />
        <rect
          x="0"
          y="10"
          width="2.5"
          height="86"
          rx="1"
          fill="var(--status-danger)"
        />
        <text
          x="126"
          y="25"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          MITM · Атакующий прокси
        </text>
        <text
          x="126"
          y="47"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          IP: 192.168.1.66
        </text>
        <text
          x="126"
          y="67"
          textAnchor="middle"
          fill="var(--status-warn)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          MAC: 00:CC:66:77:88:99
        </text>
        <text
          x="126"
          y="89"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          arpspoof -i eth0 -t 192.168.1.10
        </text>
      </g>

      {/* Explanatory telemetry bar */}
      <g transform="translate(28, 308)">
        <rect
          x="0"
          y="0"
          width="744"
          height="32"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text
          x="372"
          y="21"
          textAnchor="middle"
          fill={phase >= 1 ? 'var(--status-warn)' : 'var(--text-secondary)'}
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-sans)"
        >
          {phase >= 1
            ? 'Gratuitous ARP Reply: трафик шлюза и жертвы замкнут на MAC атакующего'
            : 'Нормальный режим: обмен пакетами напрямую со шлюзом'}
        </text>
      </g>
    </svg>
  );
};
