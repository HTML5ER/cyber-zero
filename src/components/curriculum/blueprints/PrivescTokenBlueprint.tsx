import React, { useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

export const PrivescTokenBlueprint: React.FC<BlueprintProps> = ({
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

  const stage = activeStageIdx % 3;
  const isElevated = activeStageIdx >= 1;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 360"
      className="w-full h-auto select-none block"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="priv-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a030c" />
          <stop offset="100%" stopColor="#030005" />
        </linearGradient>
        <filter id="priv-glow-gold" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="priv-glow-red" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#priv-grad-bg)" stroke="#381040" strokeWidth="1.5" />

      {/* Header */}
      <text x="400" y="32" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
        ЭСКАЛАЦИЯ ПРИВИЛЕГИЙ // TOKEN IMPERSONATION &amp; CAPABILITIES
      </text>

      {/* Left Box: Ring 3 User Mode */}
      <g transform="translate(30, 46)">
        <rect
          x="0"
          y="0"
          width="350"
          height="130"
          rx="8"
          fill="#0d141e"
          stroke="#00e5ff"
          strokeWidth="1.5"
        />
        <rect x="10" y="8" width="330" height="26" rx="4" fill="#002233" />
        <text x="175" y="26" textAnchor="middle" fill="#00e5ff" fontSize="13" fontWeight="bold" fontFamily="monospace">
          RING 3 // USER MODE (LOW INTEGRITY)
        </text>

        <text x="20" y="56" fill="#ffffff" fontSize="13" fontFamily="monospace">
          Учётная запись: <tspan fill="#ffb000" fontWeight="bold">www-data / Standard User</tspan>
        </text>
        <text x="20" y="78" fill="#a0ccff" fontSize="12" fontFamily="monospace">
          Привилегии: SeImpersonatePrivilege / cap_setuid
        </text>
        <text x="20" y="98" fill="#a0ccff" fontSize="12" fontFamily="monospace">
          Промпт: <tspan fill="#ffb000" fontWeight="bold">$</tspan> (Ограниченный доступ к файлам)
        </text>
        <text x="20" y="118" fill="#a0ccff" fontSize="12" fontFamily="monospace">
          Команда: whoami /priv || getcap -r / 2&gt;/dev/null
        </text>
      </g>

      {/* Right Box: Ring 0 Kernel Mode */}
      <g transform="translate(420, 46)">
        <rect
          x="0"
          y="0"
          width="350"
          height="130"
          rx="8"
          fill={isElevated ? '#24000c' : '#140810'}
          stroke={isElevated ? '#ff3366' : '#552233'}
          strokeWidth={isElevated ? '2' : '1.5'}
          filter={isElevated ? 'url(#priv-glow-red)' : undefined}
        />
        <rect x="10" y="8" width="330" height="26" rx="4" fill={isElevated ? '#380014' : '#200a14'} />
        <text x="175" y="26" textAnchor="middle" fill={isElevated ? '#ff3366' : '#ff8899'} fontSize="13" fontWeight="bold" fontFamily="monospace">
          RING 0 // KERNEL &amp; SYSTEM (MAX INTEGRITY)
        </text>

        <text x="20" y="56" fill="#ffffff" fontSize="13" fontFamily="monospace">
          Учётная запись: <tspan fill={isElevated ? 'var(--accent)' : '#ff8899'} fontWeight="bold">
            {isElevated ? 'NT AUTHORITY\\SYSTEM // root' : 'LOCKED / RESTRICTED'}
          </tspan>
        </text>
        <text x="20" y="78" fill="#ffb0aa" fontSize="12" fontFamily="monospace">
          Токен: Primary Token с доступом к SAM/LSASS
        </text>
        <text x="20" y="98" fill="#ffb0aa" fontSize="12" fontFamily="monospace">
          Промпт: <tspan fill="var(--accent)" fontWeight="bold">#</tspan> (Полный контроль над ОС)
        </text>
        <text x="20" y="118" fill="#ffb0aa" fontSize="12" fontFamily="monospace">
          Защита: LAPS рандомизирует локальные пароли
        </text>
      </g>

      {/* Central Escalation Vector Exploit Showcase */}
      <g transform="translate(30, 185)">
        <rect x="0" y="0" width="740" height="118" rx="8" fill="#080310" stroke="#ffb000" strokeWidth="1.5" />
        <rect x="10" y="8" width="720" height="26" rx="4" fill="#1c1200" />
        <text x="370" y="26" textAnchor="middle" fill="#ffb000" fontSize="13" fontWeight="bold" fontFamily="monospace">
          ВЕКТОРЫ ЭСКАЛАЦИИ // PRIVILEGE ELEVATION MECHANICS
        </text>

        {/* 3 Escalation Cards */}
        {/* Card 1: Linux Capabilities */}
        <g transform="translate(15, 42)">
          <rect
            x="0"
            y="0"
            width="226"
            height="66"
            rx="5"
            fill={stage === 0 ? '#102235' : '#0c1624'}
            stroke={stage === 0 ? '#00e5ff' : '#183448'}
            strokeWidth={stage === 0 ? '2' : '1'}
          />
          <text x="10" y="20" fill="#00e5ff" fontSize="12" fontWeight="bold" fontFamily="monospace">
            1. LINUX CAPABILITIES
          </text>
          <text x="10" y="38" fill="#ffffff" fontSize="12" fontFamily="monospace">
            /usr/bin/python3 cap_setuid
          </text>
          <text x="10" y="56" fill="var(--accent)" fontSize="12" fontFamily="monospace">
            setuid(0) → # root
          </text>
        </g>

        {/* Card 2: Windows Named Pipe / Token */}
        <g transform="translate(257, 42)">
          <rect
            x="0"
            y="0"
            width="226"
            height="66"
            rx="5"
            fill={stage === 1 ? '#350f1f' : '#240c16'}
            stroke={stage === 1 ? '#ff3366' : '#4a1526'}
            strokeWidth={stage === 1 ? '2' : '1'}
          />
          <text x="10" y="20" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
            2. GODPOTATO &amp; TOKENS
          </text>
          <text x="10" y="38" fill="#ffffff" fontSize="12" fontFamily="monospace">
            DCOM Pipe Impersonation
          </text>
          <text x="10" y="56" fill="#ffb000" fontSize="12" fontFamily="monospace">
            Токен SYSTEM → cmd.exe
          </text>
        </g>

        {/* Card 3: Post-Exploit Migration */}
        <g transform="translate(499, 42)">
          <rect
            x="0"
            y="0"
            width="226"
            height="66"
            rx="5"
            fill={stage === 2 ? '#16331e' : '#122416'}
            stroke={stage === 2 ? 'var(--accent)' : '#1e4828'}
            strokeWidth={stage === 2 ? '2' : '1'}
          />
          <text x="10" y="20" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
            3. METERPRETER &amp; LAPS
          </text>
          <text x="10" y="38" fill="#ffffff" fontSize="12" fontFamily="monospace">
            migrate rundll32 → svchost
          </text>
          <text x="10" y="56" fill="#00e5ff" fontSize="12" fontFamily="monospace">
            LAPS Pass-the-Hash блок
          </text>
        </g>
      </g>

      {/* Bottom Summary Bar */}
      <g transform="translate(30, 312)">
        <rect x="0" y="0" width="740" height="32" rx="4" fill="#05010a" stroke="#2c1438" strokeWidth="1" />
        <text x="370" y="21" textAnchor="middle" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
          {isElevated
            ? '[!] ПРИВИЛЕГИИ ПОВЫШЕНЫ: ТОКЕН SYSTEM АКТИВИРОВАН, ПОЛНЫЙ ДОСТУП К ЯДРУ'
            : '[LOCK] БАЗОВЫЙ УРОВЕНЬ: АНАЛИЗ ПРАВ ДОСТУПА И ВЕКТОРОВ ЭСКАЛАЦИИ'}
        </text>
      </g>
    </svg>
  );
};
