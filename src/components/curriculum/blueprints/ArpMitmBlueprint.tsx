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
    ? 'АНТИСПУФИНГ ПОЧТЫ // ВАЛИДАЦИЯ SPF, DKIM И DMARC'
    : 'L2 MITM ПЕРЕХВАТ // ARP SPOOFING & ТРАФИК-АНАЛИЗ';

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 360"
      className="w-full h-auto select-none block"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="arp-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a050f" />
          <stop offset="100%" stopColor="#030108" />
        </linearGradient>
        <filter id="arp-glow-orange" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="arp-glow-red" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#arp-grad-bg)" stroke="#301540" strokeWidth="1.5" />

      {/* Header */}
      <text x="400" y="32" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
        {headerTitle}
      </text>

      {/* Normal vs Intercepted Network Paths */}
      {phase === 0 ? (
        // Legitimate direct path
        <line x1="160" y1="120" x2="640" y2="120" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="6 3" />
      ) : (
        // MITM loop through attacker (160,120) -> (400, 240) -> (640, 120)
        <path
          d="M 160 120 Q 400 240, 400 240 Q 400 240, 640 120"
          fill="none"
          stroke="#ff3366"
          strokeWidth="3"
          filter="url(#arp-glow-red)"
        />
      )}

      {/* Animated Packets */}
      {phase === 0 ? (
        <circle cx="160" cy="120" r="5" fill="var(--accent)">
          <animate
            attributeName="cx"
            values="160;640;160"
            dur="2.5s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      ) : (
        <circle cx="160" cy="120" r="6" fill="#ffb000" filter="url(#arp-glow-orange)">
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
      <g transform="translate(50, 75)">
        <rect x="0" y="0" width="200" height="98" rx="8" fill="#001824" stroke="#00e5ff" strokeWidth="2" />
        <text x="100" y="24" textAnchor="middle" fill="#00e5ff" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [HOST] ЖЕРТВА
        </text>
        <text x="100" y="46" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace">
          IP: 192.168.1.10
        </text>
        <text x="100" y="66" textAnchor="middle" fill="#99bbcc" fontSize="12" fontFamily="monospace">
          MAC: 00:AA:11:22:33:44
        </text>
        <text
          x="100"
          y="86"
          textAnchor="middle"
          fill={phase >= 1 ? '#ff3366' : 'var(--accent)'}
          fontSize="12"
          fontWeight="bold"
          fontFamily="monospace"
        >
          {phase >= 1 ? 'ARP CACHE POISONED!' : 'ARP кэш: легитимный'}
        </text>
      </g>

      {/* ================= 2. GATEWAY NODE (RIGHT) ================= */}
      <g transform="translate(550, 75)">
        <rect x="0" y="0" width="200" height="98" rx="8" fill="var(--bg-elevated)" stroke="var(--accent)" strokeWidth="2" />
        <text x="100" y="24" textAnchor="middle" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [GW] ШЛЮЗ (ROUTER)
        </text>
        <text x="100" y="46" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace">
          IP: 192.168.1.1
        </text>
        <text x="100" y="66" textAnchor="middle" fill="#99bbcc" fontSize="12" fontFamily="monospace">
          MAC: 00:BB:22:33:44:55
        </text>
        <text
          x="100"
          y="86"
          textAnchor="middle"
          fill={phase >= 1 ? '#ff3366' : 'var(--accent)'}
          fontSize="12"
          fontWeight="bold"
          fontFamily="monospace"
        >
          {phase >= 1 ? 'ARP CACHE POISONED!' : 'ARP кэш: легитимный'}
        </text>
      </g>

      {/* ================= 3. ATTACKER MITM NODE (BOTTOM CENTER) ================= */}
      <g transform="translate(280, 190)">
        <rect
          x="0"
          y="0"
          width="240"
          height="105"
          rx="8"
          fill="#2b0010"
          stroke="#ff3366"
          strokeWidth="2"
          filter="url(#arp-glow-red)"
        />
        <text x="120" y="24" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [MITM] АТАКУЮЩИЙ PROXY
        </text>
        <text x="120" y="46" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace">
          IP: 192.168.1.66
        </text>
        <text x="120" y="66" textAnchor="middle" fill="#ffb000" fontSize="12" fontFamily="monospace">
          MAC: 00:CC:66:77:88:99
        </text>
        <text x="120" y="88" textAnchor="middle" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
          arpspoof -i eth0 -t 192.168.1.10
        </text>
      </g>

      {/* Explanatory telemetry bar */}
      <g transform="translate(30, 310)">
        <rect x="0" y="0" width="740" height="34" rx="4" fill="#0f0514" stroke="#441a55" strokeWidth="1" />
        <text x="370" y="22" textAnchor="middle" fill="#ffb000" fontSize="12" fontWeight="bold" fontFamily="monospace">
          {phase >= 1
            ? '[!] GRATUITOUS ARP REPLY: ТРАФИК ШЛЮЗА И ЖЕРТВЫ ЗАМКНУТ НА MAC АТАКУЮЩЕГО'
            : '[OK] НОРМАЛЬНЫЙ РЕЖИМ: ОБМЕН ПАКЕТАМИ НАПРЯМУЮ СО ШЛЮЗОМ'}
        </text>
      </g>
    </svg>
  );
};
