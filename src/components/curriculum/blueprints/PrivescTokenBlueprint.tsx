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
        Эскалация привилегий — имперсонация токенов и capabilities
      </text>

      {/* Left Box: Ring 3 User Mode */}
      <g transform="translate(28, 48)">
        <rect
          x="0"
          y="0"
          width="356"
          height="128"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <rect x="0" y="10" width="2.5" height="108" rx="1" fill="var(--status-info)" />
        <rect x="12" y="10" width="332" height="26" rx="6" fill="var(--bg-elevated)" />
        <text
          x="178"
          y="27"
          textAnchor="middle"
          fill="var(--status-info)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Ring 3 · User Mode (Low Integrity)
        </text>

        <text x="18" y="56" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-sans)">
          Учётная запись:{' '}
          <tspan fill="var(--status-warn)" fontWeight="500" fontFamily="var(--font-mono)">
            www-data / Standard User
          </tspan>
        </text>
        <text x="18" y="77" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
          Права: SeImpersonatePrivilege / cap_setuid
        </text>
        <text x="18" y="97" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
          Промпт:{' '}
          <tspan fill="var(--status-warn)" fontWeight="600" fontFamily="var(--font-mono)">
            $
          </tspan>{' '}
          (ограниченный доступ к файлам)
        </text>
        <text x="18" y="117" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-mono)">
          whoami /priv || getcap -r / 2&gt;/dev/null
        </text>
      </g>

      {/* Right Box: Ring 0 Kernel Mode */}
      <g transform="translate(416, 48)">
        <rect
          x="0"
          y="0"
          width="356"
          height="128"
          rx="8"
          fill={isElevated ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={isElevated ? 'var(--status-danger)' : 'var(--border-strong)'}
          strokeWidth={isElevated ? '1.5' : '1'}
        />
        <rect
          x="0"
          y="10"
          width="2.5"
          height="108"
          rx="1"
          fill={isElevated ? 'var(--status-danger)' : 'var(--text-muted)'}
        />
        <rect x="12" y="10" width="332" height="26" rx="6" fill="var(--bg-terminal)" />
        <text
          x="178"
          y="27"
          textAnchor="middle"
          fill={isElevated ? 'var(--status-danger)' : 'var(--text-secondary)'}
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Ring 0 · Kernel и System (Max Integrity)
        </text>

        <text x="18" y="56" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-sans)">
          Учётная запись:{' '}
          <tspan
            fill={isElevated ? 'var(--accent)' : 'var(--text-muted)'}
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {isElevated ? 'NT AUTHORITY\\SYSTEM · root' : 'Locked / Restricted'}
          </tspan>
        </text>
        <text x="18" y="77" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
          Токен: Primary Token с доступом к SAM / LSASS
        </text>
        <text x="18" y="97" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
          Промпт:{' '}
          <tspan fill="var(--accent)" fontWeight="600" fontFamily="var(--font-mono)">
            #
          </tspan>{' '}
          (полный контроль над ОС)
        </text>
        <text x="18" y="117" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-sans)">
          Защита: LAPS рандомизирует локальные пароли
        </text>
      </g>

      {/* Central Escalation Vector Showcase */}
      <g transform="translate(28, 184)">
        <rect
          x="0"
          y="0"
          width="744"
          height="116"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <rect x="12" y="8" width="720" height="26" rx="6" fill="var(--bg-terminal)" />
        <text
          x="372"
          y="25"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Векторы эскалации — механика повышения привилегий
        </text>

        {/* Card 1: Linux Capabilities */}
        <g transform="translate(14, 42)">
          <rect
            x="0"
            y="0"
            width="230"
            height="64"
            rx="6"
            fill={stage === 0 ? 'var(--bg-elevated)' : 'var(--bg-terminal)'}
            stroke={stage === 0 ? 'var(--status-info)' : 'var(--border-subtle)'}
            strokeWidth={stage === 0 ? '1.5' : '1'}
          />
          {stage === 0 && (
            <rect x="0" y="8" width="2.5" height="48" rx="1" fill="var(--status-info)" />
          )}
          <text
            x="12"
            y="20"
            fill="var(--status-info)"
            fontSize="12"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            01 Linux Capabilities
          </text>
          <text x="12" y="38" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-mono)">
            /usr/bin/python3 cap_setuid
          </text>
          <text x="12" y="55" fill="var(--status-success)" fontSize="12" fontFamily="var(--font-mono)">
            setuid(0) → # root
          </text>
        </g>

        {/* Card 2: Windows Named Pipe / Token */}
        <g transform="translate(257, 42)">
          <rect
            x="0"
            y="0"
            width="230"
            height="64"
            rx="6"
            fill={stage === 1 ? 'var(--bg-elevated)' : 'var(--bg-terminal)'}
            stroke={stage === 1 ? 'var(--status-danger)' : 'var(--border-subtle)'}
            strokeWidth={stage === 1 ? '1.5' : '1'}
          />
          {stage === 1 && (
            <rect x="0" y="8" width="2.5" height="48" rx="1" fill="var(--status-danger)" />
          )}
          <text
            x="12"
            y="20"
            fill="var(--status-danger)"
            fontSize="12"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            02 GodPotato и токены
          </text>
          <text x="12" y="38" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-mono)">
            DCOM Pipe Impersonation
          </text>
          <text x="12" y="55" fill="var(--status-warn)" fontSize="12" fontFamily="var(--font-mono)">
            Токен SYSTEM → cmd.exe
          </text>
        </g>

        {/* Card 3: Post-Exploit Migration */}
        <g transform="translate(500, 42)">
          <rect
            x="0"
            y="0"
            width="230"
            height="64"
            rx="6"
            fill={stage === 2 ? 'var(--bg-elevated)' : 'var(--bg-terminal)'}
            stroke={stage === 2 ? 'var(--accent)' : 'var(--border-subtle)'}
            strokeWidth={stage === 2 ? '1.5' : '1'}
          />
          {stage === 2 && (
            <rect x="0" y="8" width="2.5" height="48" rx="1" fill="var(--accent)" />
          )}
          <text
            x="12"
            y="20"
            fill="var(--accent)"
            fontSize="12"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            03 Meterpreter и LAPS
          </text>
          <text x="12" y="38" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-mono)">
            migrate rundll32 → svchost
          </text>
          <text x="12" y="55" fill="var(--status-info)" fontSize="12" fontFamily="var(--font-mono)">
            LAPS блокирует Pass-the-Hash
          </text>
        </g>
      </g>

      {/* Bottom Summary Bar */}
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
          fill={isElevated ? 'var(--status-danger)' : 'var(--text-secondary)'}
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-sans)"
        >
          {isElevated
            ? 'Привилегии повышены: токен SYSTEM активирован, полный доступ к ядру'
            : 'Базовый уровень: анализ прав доступа и векторов эскалации'}
        </text>
      </g>
    </svg>
  );
};
