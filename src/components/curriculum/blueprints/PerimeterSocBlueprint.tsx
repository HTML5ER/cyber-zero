import React, { useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

const NIST_PHASES = [
  { name: 'Identify', label: '1. Оценка активов', color: 'var(--status-info)' },
  { name: 'Protect', label: '2. NGFW и WAF', color: 'var(--accent)' },
  { name: 'Detect', label: '3. SIEM / EDR алерт', color: 'var(--status-warn)' },
  { name: 'Respond', label: '4. Изоляция в VLAN', color: 'var(--status-danger)' },
  { name: 'Recover', label: '5. Дамп ОЗУ и бэкап', color: 'var(--status-success)' }
];

export const PerimeterSocBlueprint: React.FC<BlueprintProps> = ({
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

  const currentPhaseIdx = activeStageIdx % NIST_PHASES.length;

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
        Периметр безопасности и SOC-реагирование (NIST CSF)
      </text>

      {/* Top NIST CSF 5-Phase Indicator Bar */}
      <g transform="translate(25, 48)">
        {NIST_PHASES.map((p, idx) => {
          const isActive = idx === currentPhaseIdx;
          const xPos = idx * 152;
          return (
            <g key={p.name} transform={`translate(${xPos}, 0)`}>
              <rect
                x="0"
                y="0"
                width="142"
                height="30"
                rx="6"
                fill={isActive ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
                stroke={isActive ? p.color : 'var(--border-subtle)'}
                strokeWidth={isActive ? '1.5' : '1'}
              />
              {isActive && (
                <rect x="0" y="5" width="2.5" height="20" rx="1" fill={p.color} />
              )}
              <text
                x="71"
                y="20"
                textAnchor="middle"
                fill={isActive ? p.color : 'var(--text-secondary)'}
                fontSize="12"
                fontWeight="500"
                fontFamily="var(--font-mono)"
              >
                0{idx + 1} {p.name}
              </text>
            </g>
          );
        })}
      </g>

      {/* 1. Left Attack Swarm Zone */}
      <g transform="translate(25, 88)">
        <rect
          x="0"
          y="0"
          width="184"
          height="210"
          rx="8"
          fill="var(--bg-surface)"
          stroke={currentPhaseIdx === 0 ? 'var(--status-danger)' : 'var(--border-subtle)'}
          strokeWidth={currentPhaseIdx === 0 ? '1.5' : '1'}
        />
        <rect
          x="10"
          y="10"
          width="164"
          height="26"
          rx="6"
          fill="var(--bg-elevated)"
        />
        <text
          x="92"
          y="27"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Внешние атаки
        </text>

        <text x="14" y="58" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
          · Ботнет скрипт-кидди
        </text>
        <text x="14" y="80" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
          · Скан nmap (2121)
        </text>
        <text x="14" y="102" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-mono)">
          · RTT таймаут: 15s
        </text>
        <text x="14" y="124" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
          · Фишинг и спуфинг
        </text>

        {/* Animated Probe Dots */}
        <line x1="20" y1="150" x2="164" y2="150" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="20" y1="170" x2="164" y2="170" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="20" y1="190" x2="164" y2="190" stroke="var(--border-subtle)" strokeWidth="1" strokeDasharray="3 3" />

        <circle cx="30" cy="150" r="3.5" fill="var(--status-danger)">
          <animate
            attributeName="cx"
            values="30;164;30"
            dur="1.6s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
        <circle cx="40" cy="170" r="3.5" fill="var(--status-danger)">
          <animate
            attributeName="cx"
            values="40;164;40"
            dur="2.0s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
        <circle cx="55" cy="190" r="3.5" fill="var(--status-warn)">
          <animate
            attributeName="cx"
            values="55;164;55"
            dur="2.4s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      </g>

      {/* 2. Center NGFW / WAF Barrier */}
      <g transform="translate(225, 88)">
        <rect
          x="0"
          y="0"
          width="148"
          height="210"
          rx="8"
          fill="var(--bg-surface)"
          stroke={currentPhaseIdx === 1 ? 'var(--accent)' : 'var(--border-subtle)'}
          strokeWidth={currentPhaseIdx === 1 ? '1.5' : '1'}
        />
        <rect x="10" y="10" width="128" height="26" rx="6" fill="var(--bg-elevated)" />
        <text
          x="74"
          y="27"
          textAnchor="middle"
          fill="var(--accent)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          NGFW и WAF
        </text>

        <text
          x="74"
          y="58"
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          DPI · IDS/IPS
        </text>

        <rect
          x="12"
          y="72"
          width="124"
          height="52"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--status-danger)"
          strokeWidth="1"
        />
        <text
          x="74"
          y="94"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          TCP RST · DROP
        </text>
        <text
          x="74"
          y="113"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Вредоносный шелл
        </text>

        <rect
          x="12"
          y="138"
          width="124"
          height="52"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--status-success)"
          strokeWidth="1"
        />
        <text
          x="74"
          y="160"
          textAnchor="middle"
          fill="var(--status-success)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          TLS Decrypt
        </text>
        <text
          x="74"
          y="179"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Чистый трафик
        </text>
      </g>

      {/* 3. Right Enterprise SOC & IR Quarantine Zone */}
      <g transform="translate(389, 88)">
        <rect
          x="0"
          y="0"
          width="386"
          height="210"
          rx="8"
          fill="var(--bg-surface)"
          stroke={currentPhaseIdx >= 2 ? 'var(--status-info)' : 'var(--border-subtle)'}
          strokeWidth={currentPhaseIdx >= 2 ? '1.5' : '1'}
        />
        <rect x="10" y="10" width="366" height="26" rx="6" fill="var(--bg-elevated)" />
        <text
          x="193"
          y="27"
          textAnchor="middle"
          fill="var(--status-info)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Enterprise SOC — изоляция и форензика
        </text>

        {/* EDR Sensor status */}
        <g transform="translate(18, 48)">
          <text x="0" y="16" fill="var(--text-primary)" fontSize="12" fontWeight="600" fontFamily="var(--font-sans)">
            EDR-сенсор:{' '}
            <tspan fill="var(--status-danger)">алерт антишифровальщика</tspan>
          </text>
          <text x="0" y="36" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            Аномалия: массовая перезапись файлов и vssadmin delete
          </text>
        </g>

        {/* Quarantine VLAN Box */}
        <g transform="translate(18, 96)">
          <rect
            x="0"
            y="0"
            width="350"
            height="98"
            rx="6"
            fill="var(--bg-terminal)"
            stroke={currentPhaseIdx === 3 ? 'var(--status-danger)' : 'var(--status-warn)'}
            strokeWidth="1"
          />
          <rect
            x="0"
            y="8"
            width="2.5"
            height="82"
            rx="1"
            fill={currentPhaseIdx === 3 ? 'var(--status-danger)' : 'var(--status-warn)'}
          />
          <text
            x="14"
            y="24"
            fill="var(--status-warn)"
            fontSize="12"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            SOC · Изоляция хоста (Quarantine VLAN)
          </text>
          <text x="14" y="45" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-sans)">
            · Порт коммутатора переведён в изолированный VLAN
          </text>
          <text x="14" y="64" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            · Питание не отключается для сохранения ключей
          </text>
          <text
            x="14"
            y="83"
            fill="var(--status-success)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            · Снятие дампа ОЗУ: LiME / FTK Imager
          </text>
        </g>
      </g>

      {/* Bottom Telemetry Bar */}
      <g transform="translate(25, 308)">
        <rect
          x="0"
          y="0"
          width="750"
          height="32"
          rx="6"
          fill="var(--bg-terminal)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text
          x="375"
          y="21"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-sans)"
        >
          SOAR Playbook активен: автоматическая блокировка и сохранение дампа ОЗУ
        </text>
      </g>
    </svg>
  );
};
