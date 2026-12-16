import React, { useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

const NIST_PHASES = [
  { name: 'IDENTIFY', label: '1. Оценка активов', color: '#00e5ff' },
  { name: 'PROTECT', label: '2. NGFW & WAF', color: 'var(--accent)' },
  { name: 'DETECT', label: '3. SIEM / EDR Алерт', color: '#ffb000' },
  { name: 'RESPOND', label: '4. Изоляция в VLAN', color: '#ff3366' },
  { name: 'RECOVER', label: '5. Дамп ОЗУ & Бэкап', color: '#a855f7' }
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
      <defs>
        <linearGradient id="soc-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040e0c" />
          <stop offset="100%" stopColor="#010504" />
        </linearGradient>
        <filter id="soc-glow-red" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="soc-glow-green" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#soc-grad-bg)" stroke="#1a3d34" strokeWidth="1.5" />

      {/* Header */}
      <text x="400" y="32" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
        ПЕРИМЕТР БЕЗОПАСНОСТИ &amp; SOC ИНЦИДЕНТ-РЕАКЦИЯ (NIST CSF)
      </text>

      {/* Top NIST CSF 5-Phase Indicator Bar */}
      <g transform="translate(25, 42)">
        {NIST_PHASES.map((p, idx) => {
          const isActive = idx === currentPhaseIdx;
          const xPos = idx * 152;
          return (
            <g key={p.name} transform={`translate(${xPos}, 0)`}>
              <rect
                x="0"
                y="0"
                width="142"
                height="32"
                rx="4"
                fill={isActive ? 'var(--bg-elevated)' : '#081210'}
                stroke={isActive ? p.color : '#1a3328'}
                strokeWidth={isActive ? '2' : '1'}
              />
              <text
                x="71"
                y="21"
                textAnchor="middle"
                fill={isActive ? p.color : '#88aa99'}
                fontSize="12"
                fontWeight="bold"
                fontFamily="monospace"
              >
                [{p.name}]
              </text>
            </g>
          );
        })}
      </g>

      {/* Main Layout: Left Attack Swarm, Center Firewall/WAF, Right Enterprise SOC Defense */}
      {/* 1. Left Attack Swarm Zone */}
      <g transform="translate(30, 85)">
        <rect
          x="0"
          y="0"
          width="180"
          height="215"
          rx="6"
          fill="#140408"
          stroke={currentPhaseIdx === 0 ? '#ff3366' : '#551522'}
          strokeWidth={currentPhaseIdx === 0 ? '2' : '1.5'}
        />
        <rect x="10" y="10" width="160" height="26" rx="4" fill="#26000c" />
        <text x="90" y="27" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          ВНЕШНИЕ АТАКИ
        </text>

        <text x="15" y="60" fill="#ffa0aa" fontSize="12" fontFamily="monospace">
          • Ботнет скрипт-кидди
        </text>
        <text x="15" y="82" fill="#ffa0aa" fontSize="12" fontFamily="monospace">
          • Скан nmap (Port 2121)
        </text>
        <text x="15" y="104" fill="#ffa0aa" fontSize="12" fontFamily="monospace">
          • RTT таймаут: 15s
        </text>
        <text x="15" y="126" fill="#ffa0aa" fontSize="12" fontFamily="monospace">
          • Фишинг / Spoofing
        </text>

        {/* Animated Bouncing Attack Dots */}
        <circle cx="40" cy="165" r="4" fill="#ff3366" filter="url(#soc-glow-red)">
          <animate
            attributeName="cx"
            values="40;170;40"
            dur="1.8s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
        <circle cx="60" cy="185" r="4" fill="#ffb000">
          <animate
            attributeName="cx"
            values="60;170;60"
            dur="2.2s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
        <circle cx="30" cy="145" r="3.5" fill="#ff3366">
          <animate
            attributeName="cx"
            values="30;170;30"
            dur="1.4s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      </g>

      {/* 2. Center NGFW / WAF Barrier */}
      <g transform="translate(230, 85)">
        <rect
          x="0"
          y="0"
          width="140"
          height="215"
          rx="6"
          fill="var(--bg-surface)"
          stroke={currentPhaseIdx === 1 ? 'var(--accent)' : '#1a4433'}
          strokeWidth={currentPhaseIdx === 1 ? '2.5' : '1.5'}
        />
        <rect x="10" y="10" width="120" height="26" rx="4" fill="var(--bg-elevated)" />
        <text x="70" y="27" textAnchor="middle" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace">
          NGFW &amp; WAF
        </text>

        <text x="70" y="62" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontWeight="bold" fontFamily="monospace">
          DPI &amp; IDS/IPS
        </text>
        <rect x="10" y="76" width="120" height="48" rx="4" fill="#24000c" stroke="#ff3366" strokeWidth="1" />
        <text x="70" y="96" textAnchor="middle" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
          TCP RST // DROP
        </text>
        <text x="70" y="114" textAnchor="middle" fill="#ffb0aa" fontSize="12" fontFamily="monospace">
          Вредоносный шелл
        </text>

        <rect x="10" y="136" width="120" height="48" rx="4" fill="var(--bg-elevated)" stroke="var(--accent)" strokeWidth="1" />
        <text x="70" y="156" textAnchor="middle" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
          TLS DECRYPT
        </text>
        <text x="70" y="174" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
          Чистый трафик
        </text>
      </g>

      {/* 3. Right Enterprise SOC & IR Quarantine Zone */}
      <g transform="translate(390, 85)">
        <rect
          x="0"
          y="0"
          width="380"
          height="215"
          rx="6"
          fill="#03141f"
          stroke={currentPhaseIdx >= 2 ? '#00e5ff' : '#102e3f'}
          strokeWidth={currentPhaseIdx >= 2 ? '2' : '1.5'}
        />
        <rect x="10" y="10" width="360" height="26" rx="4" fill="#082538" />
        <text x="190" y="27" textAnchor="middle" fill="#00e5ff" fontSize="13" fontWeight="bold" fontFamily="monospace">
          ENTERPRISE SOC // ИЗОЛЯЦИЯ &amp; ФОРЕНЗИКА
        </text>

        {/* EDR Sensor status */}
        <g transform="translate(20, 48)">
          <text x="0" y="18" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace">
            EDR СЕНСОР: <tspan fill="#ff3366">АНТИШИФРОВАЛЬЩИК АЛЕРТ</tspan>
          </text>
          <text x="0" y="38" fill="#a0d8ff" fontSize="12" fontFamily="monospace">
            Аномалия: массовая перезапись файлов &amp; vssadmin delete
          </text>
        </g>

        {/* Quarantine VLAN Box */}
        <g transform="translate(20, 96)">
          <rect
            x="0"
            y="0"
            width="340"
            height="95"
            rx="6"
            fill="#140810"
            stroke={currentPhaseIdx === 3 ? '#ff3366' : '#ffb000'}
            strokeWidth={currentPhaseIdx === 3 ? '2' : '1.5'}
          />
          <text x="15" y="24" fill="#ffb000" fontSize="12" fontWeight="bold" fontFamily="monospace">
            [SOC] ИЗОЛЯЦИЯ ХОСТА (QUARANTINE VLAN)
          </text>
          <text x="15" y="46" fill="#ffffff" fontSize="12" fontFamily="monospace">
            • Порт коммутатора переведен в изолированный VLAN
          </text>
          <text x="15" y="64" fill="#ffffff" fontSize="12" fontFamily="monospace">
            • Питание НЕ выключается (сохранение ключей)
          </text>
          <text x="15" y="82" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
            • Снятие дампа ОЗУ: LiME / FTK Imager
          </text>
        </g>
      </g>

      {/* Bottom Telemetry Bar */}
      <g transform="translate(30, 312)">
        <rect x="0" y="0" width="740" height="32" rx="4" fill="#020e0b" stroke="#103328" strokeWidth="1" />
        <text x="370" y="21" textAnchor="middle" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
          SOAR PLAYBOOK АКТИВЕН // АВТОМАТИЧЕСКАЯ БЛОКИРОВКА И СОХРАНЕНИЕ ДАМПА ОЗУ
        </text>
      </g>
    </svg>
  );
};
