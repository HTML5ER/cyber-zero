import React, { useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

export const SshPivotingBlueprint: React.FC<BlueprintProps> = ({
  activeStageIdx,
  isPlaying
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

  const stage = Math.min(2, activeStageIdx);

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
      <line x1="24" y1="39" x2="776" y2="39" stroke="var(--border-subtle)" strokeWidth="1" />

      {/* Header */}
      <text
        x="400"
        y="30"
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="13"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        Сетевой pivoting — динамический SSH-туннель и SOCKS5-прокси
      </text>

      {/* Subnet Labels */}
      <text
        x="140"
        y="58"
        textAnchor="middle"
        fill="var(--text-secondary)"
        fontSize="12"
        fontFamily="var(--font-mono)"
      >
        Внешняя сеть (192.168.1.0/24)
      </text>
      <text
        x="655"
        y="58"
        textAnchor="middle"
        fill="var(--text-secondary)"
        fontSize="12"
        fontFamily="var(--font-mono)"
      >
        Закрытый сегмент (10.10.10.0/24)
      </text>

      {/* Perimeter Firewall Boundary */}
      <g transform="translate(265, 62)">
        <line
          x1="0"
          y1="8"
          x2="0"
          y2="232"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />
        <rect
          x="-46"
          y="96"
          width="92"
          height="30"
          rx="6"
          fill="var(--bg-surface)"
          stroke="var(--status-danger)"
          strokeWidth="1"
        />
        <text
          x="0"
          y="115"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Firewall
        </text>
      </g>

      {/* Direct Attack Attempt line (blocked) */}
      <line
        x1="150"
        y1="106"
        x2="265"
        y2="106"
        stroke="var(--status-danger)"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <text
        x="206"
        y="96"
        textAnchor="middle"
        fill="var(--status-danger)"
        fontSize="12"
        fontWeight="500"
        fontFamily="var(--font-mono)"
      >
        DROP direct
      </text>

      {/* SSH Tunnel Path (Kali -> Bastion -> DB) */}
      {stage >= 1 && (
        <g>
          {/* External SSH pipe */}
          <path
            d="M 192 215 L 340 215"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeDasharray="6 3"
          />
          {/* Internal proxychains pipe */}
          <path
            d="M 516 215 L 594 215"
            fill="none"
            stroke="var(--status-info)"
            strokeWidth="2.5"
            strokeDasharray="6 3"
          />
        </g>
      )}

      {/* Animated Packets */}
      {stage >= 1 && (
        <circle cx="192" cy="215" r="4.5" fill="var(--accent)">
          <animate
            attributeName="cx"
            values="192;428;594;192"
            dur="2.6s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      )}

      {/* ================= 1. KALI LINUX AUDITOR (LEFT) ================= */}
      <g transform="translate(26, 152)">
        <rect
          x="0"
          y="0"
          width="166"
          height="124"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--status-info)"
          strokeWidth="1.5"
        />
        <rect x="0" y="10" width="2.5" height="104" rx="1" fill="var(--status-info)" />
        <text
          x="83"
          y="24"
          textAnchor="middle"
          fill="var(--status-info)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Kali Linux
        </text>
        <text
          x="83"
          y="44"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          192.168.1.15
        </text>
        <rect
          x="10"
          y="54"
          width="146"
          height="58"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text
          x="83"
          y="75"
          textAnchor="middle"
          fill="var(--accent)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          ssh -D 1080 jump
        </text>
        <text
          x="83"
          y="97"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          proxychains psql
        </text>
      </g>

      {/* ================= 2. BASTION / JUMP HOST (CENTER) ================= */}
      <g transform="translate(340, 140)">
        <rect
          x="0"
          y="0"
          width="176"
          height="146"
          rx="8"
          fill="var(--bg-surface)"
          stroke={stage >= 1 ? 'var(--accent)' : 'var(--border-strong)'}
          strokeWidth={stage >= 1 ? '1.5' : '1'}
        />
        <rect x="0" y="10" width="2.5" height="126" rx="1" fill="var(--accent)" />
        <text
          x="88"
          y="24"
          textAnchor="middle"
          fill="var(--accent)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Jump Host
        </text>
        <text
          x="88"
          y="42"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Dual-Homed Bastion
        </text>
        {/* Eth0 */}
        <rect
          x="12"
          y="54"
          width="152"
          height="36"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text x="20" y="76" fill="var(--accent)" fontSize="12" fontFamily="var(--font-mono)">
          eth0: 192.168.1.50
        </text>
        {/* Eth1 */}
        <rect
          x="12"
          y="98"
          width="152"
          height="36"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text x="20" y="120" fill="var(--status-info)" fontSize="12" fontFamily="var(--font-mono)">
          eth1: 10.10.10.2
        </text>
      </g>

      {/* ================= 3. INTERNAL DATABASE (RIGHT) ================= */}
      <g transform="translate(594, 152)">
        <rect
          x="0"
          y="0"
          width="178"
          height="124"
          rx="8"
          fill="var(--bg-surface)"
          stroke={stage >= 2 ? 'var(--status-success)' : 'var(--status-warn)'}
          strokeWidth="1.5"
        />
        <rect
          x="0"
          y="10"
          width="2.5"
          height="104"
          rx="1"
          fill={stage >= 2 ? 'var(--status-success)' : 'var(--status-warn)'}
        />
        <text
          x="89"
          y="24"
          textAnchor="middle"
          fill="var(--status-warn)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Internal DB
        </text>
        <text
          x="89"
          y="46"
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          IP: 10.10.10.50
        </text>
        <text
          x="89"
          y="67"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          Port: 5432 (PostgreSQL)
        </text>
        <rect
          x="12"
          y="80"
          width="154"
          height="30"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text
          x="89"
          y="100"
          textAnchor="middle"
          fill={stage >= 2 ? 'var(--status-success)' : 'var(--status-warn)'}
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          {stage >= 2 ? 'Session established' : 'Firewalled / hidden'}
        </text>
      </g>

      {/* Command Readout Bar */}
      <g transform="translate(26, 308)">
        <rect
          x="0"
          y="0"
          width="748"
          height="32"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text
          x="374"
          y="21"
          textAnchor="middle"
          fill={stage === 0 ? 'var(--status-danger)' : 'var(--status-success)'}
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-sans)"
        >
          {stage === 0
            ? 'Прямой доступ заблокирован файрволом (DROP пакета)'
            : 'Зашифрованный туннель: proxychains направляет запрос через SOCKS5:1080 на БД'}
        </text>
      </g>
    </svg>
  );
};
