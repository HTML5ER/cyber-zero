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
      <defs>
        <linearGradient id="piv-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040e14" />
          <stop offset="100%" stopColor="#01060a" />
        </linearGradient>
        <filter id="piv-glow-green" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="piv-glow-red" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#piv-grad-bg)" stroke="#1a3d44" strokeWidth="1.5" />

      {/* Header */}
      <text x="400" y="32" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
        СЕТЕВОЙ PIVOTING // DYNAMIC SSH TUNNEL &amp; SOCKS5 PROXY
      </text>

      {/* Subnet Labels */}
      <text x="140" y="54" textAnchor="middle" fill="#99ccff" fontSize="12" fontFamily="monospace">
        ВНЕШНЯЯ СЕТЬ (192.168.1.0/24)
      </text>
      <text x="660" y="54" textAnchor="middle" fill="#a0ffcc" fontSize="12" fontFamily="monospace">
        ЗАКРЫТЫЙ СЕГМЕНТ (10.10.10.0/24)
      </text>

      {/* Perimeter Firewall Boundary (middle) */}
      <g transform="translate(265, 55)">
        <line x1="0" y1="10" x2="0" y2="240" stroke="#ff3366" strokeWidth="2.5" strokeDasharray="6 4" />
        <rect x="-48" y="100" width="96" height="32" rx="4" fill="#240008" stroke="#ff3366" strokeWidth="1.5" />
        <text x="0" y="121" textAnchor="middle" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
          FIREWALL
        </text>
      </g>

      {/* Direct Attack Attempt line (blocked) */}
      <line x1="160" y1="105" x2="265" y2="105" stroke="#ff3366" strokeWidth="2" strokeDasharray="4 2" />
      <text x="210" y="95" textAnchor="middle" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
        [DROP DIRECT]
      </text>

      {/* SSH Tunnel Path (Green tube Kali -> Bastion -> DB) */}
      {stage >= 1 && (
        <g>
          {/* External SSH pipe */}
          <path
            d="M 160 215 L 360 215"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="5"
            strokeOpacity="0.8"
            filter="url(#piv-glow-green)"
          />
          {/* Internal proxychains pipe */}
          <path
            d="M 480 215 L 610 215"
            fill="none"
            stroke="#00e5ff"
            strokeWidth="5"
            strokeOpacity="0.8"
          />
        </g>
      )}

      {/* Animated Packets */}
      {stage >= 1 && (
        <circle cx="160" cy="215" r="5" fill="var(--accent)" filter="url(#piv-glow-green)">
          <animate
            attributeName="cx"
            values="160;420;670;160"
            dur="2.6s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      )}

      {/* ================= 1. KALI LINUX AUDITOR (LEFT) ================= */}
      <g transform="translate(25, 155)">
        <rect x="0" y="0" width="165" height="120" rx="8" fill="#051820" stroke="#00e5ff" strokeWidth="2" />
        <text x="82" y="24" textAnchor="middle" fill="#00e5ff" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [KALI] KALI LINUX
        </text>
        <text x="82" y="44" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace">
          192.168.1.15
        </text>
        <rect x="8" y="54" width="149" height="56" rx="4" fill="#020c10" stroke="#00e5ff" strokeWidth="1" />
        <text x="82" y="74" textAnchor="middle" fill="var(--accent)" fontSize="12" fontFamily="monospace">
          ssh -D 1080 user@jump
        </text>
        <text x="82" y="96" textAnchor="middle" fill="#a0d8ff" fontSize="12" fontFamily="monospace">
          proxychains psql
        </text>
      </g>

      {/* ================= 2. BASTION / JUMP HOST (CENTER) ================= */}
      <g transform="translate(340, 140)">
        <rect x="0" y="0" width="175" height="145" rx="8" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="2" />
        <text x="87" y="24" textAnchor="middle" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [JUMP] JUMP HOST
        </text>
        <text x="87" y="42" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
          Dual-Homed Bastion
        </text>
        {/* Eth0 */}
        <rect x="10" y="52" width="155" height="36" rx="4" fill="var(--bg-elevated)" />
        <text x="20" y="75" fill="var(--accent)" fontSize="12" fontFamily="monospace">
          eth0: 192.168.1.50
        </text>
        {/* Eth1 */}
        <rect x="10" y="96" width="155" height="36" rx="4" fill="var(--bg-elevated)" />
        <text x="20" y="119" fill="#00e5ff" fontSize="12" fontFamily="monospace">
          eth1: 10.10.10.2
        </text>
      </g>

      {/* ================= 3. INTERNAL DATABASE (RIGHT) ================= */}
      <g transform="translate(595, 155)">
        <rect x="0" y="0" width="175" height="120" rx="8" fill="#141a05" stroke="#ffb000" strokeWidth="2" />
        <text x="87" y="24" textAnchor="middle" fill="#ffb000" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [DB] INTERNAL DB
        </text>
        <text x="87" y="46" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace">
          IP: 10.10.10.50
        </text>
        <text x="87" y="68" textAnchor="middle" fill="#ffcc66" fontSize="12" fontFamily="monospace">
          Port: 5432 (PostgreSQL)
        </text>
        <rect x="10" y="80" width="155" height="30" rx="4" fill="#261d00" />
        <text
          x="87"
          y="100"
          textAnchor="middle"
          fill={stage >= 2 ? 'var(--accent)' : '#ffb000'}
          fontSize="12"
          fontWeight="bold"
          fontFamily="monospace"
        >
          {stage >= 2 ? 'SESSION ESTABLISHED' : 'FIREWALLED / HIDDEN'}
        </text>
      </g>

      {/* Command Readout Bar */}
      <g transform="translate(30, 310)">
        <rect x="0" y="0" width="740" height="34" rx="4" fill="#04121a" stroke="#103848" strokeWidth="1" />
        <text x="370" y="22" textAnchor="middle" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
          {stage === 0
            ? '[DROP] ПРЯМОЙ ДОСТУП ЗАБЛОКИРОВАН ФАЙРВОЛОМ (DROP ПАКЕТА)'
            : '[OK] ЗАШИФРОВАННЫЙ ТУННЕЛЬ: PROXYCHAINS ТРАНСЛИРУЕТ ЗАПРОС ЧЕРЕЗ SOCKS5:1080 НА ВНУТРЕННИЙ DB'}
        </text>
      </g>
    </svg>
  );
};
