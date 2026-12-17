import React, { useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

export const StuxnetScadaBlueprint: React.FC<BlueprintProps> = ({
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

  const currentStage = activeStageIdx % 4;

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

      {/* Top SCADA Pipeline Stages */}
      <g transform="translate(25, 22)">
        {/* Step 1: USB Flash */}
        <rect
          x="0"
          y="0"
          width="170"
          height="54"
          rx="8"
          fill={currentStage >= 0 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentStage >= 0 ? 'var(--status-warn)' : 'var(--border-subtle)'}
          strokeWidth={currentStage === 0 ? '1.5' : '1'}
        />
        <text
          x="85"
          y="23"
          textAnchor="middle"
          fill="var(--status-warn)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          1. USB Flash Drive
        </text>
        <text
          x="85"
          y="42"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          Air-Gap Breach (.lnk)
        </text>

        {/* Step 2: WinCC Step 7 */}
        <rect
          x="195"
          y="0"
          width="170"
          height="54"
          rx="8"
          fill={currentStage >= 1 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentStage >= 1 ? 'var(--status-danger)' : 'var(--border-subtle)'}
          strokeWidth={currentStage === 1 ? '1.5' : '1'}
        />
        <text
          x="280"
          y="23"
          textAnchor="middle"
          fill={currentStage >= 1 ? 'var(--status-danger)' : 'var(--text-secondary)'}
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          2. WinCC / Step 7
        </text>
        <text
          x="280"
          y="42"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          DLL Hijack и MITM
        </text>

        {/* Step 3: PLC Rootkit */}
        <rect
          x="390"
          y="0"
          width="170"
          height="54"
          rx="8"
          fill={currentStage >= 2 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentStage >= 2 ? 'var(--status-danger)' : 'var(--border-subtle)'}
          strokeWidth={currentStage === 2 ? '1.5' : '1'}
        />
        <text
          x="475"
          y="23"
          textAnchor="middle"
          fill={currentStage >= 2 ? 'var(--status-danger)' : 'var(--text-secondary)'}
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          3. PLC Rootkit
        </text>
        <text
          x="475"
          y="42"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          S7-300 / 400 Payload
        </text>

        {/* Step 4: Centrifuges */}
        <rect
          x="585"
          y="0"
          width="165"
          height="54"
          rx="8"
          fill={currentStage >= 3 ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentStage >= 3 ? 'var(--status-danger)' : 'var(--border-subtle)'}
          strokeWidth={currentStage >= 3 ? '1.5' : '1'}
        />
        <text
          x="667"
          y="23"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          4. Центрифуги
        </text>
        <text
          x="667"
          y="42"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          IR-1 Rotor Cascade
        </text>
      </g>

      {/* Connection pipeline lines */}
      <line x1="195" y1="49" x2="220" y2="49" stroke="var(--status-warn)" strokeWidth="1.5" />
      <line x1="390" y1="49" x2="415" y2="49" stroke="var(--status-danger)" strokeWidth="1.5" />
      <line x1="585" y1="49" x2="610" y2="49" stroke="var(--status-danger)" strokeWidth="1.5" />

      {/* Main Dual-Display: Left Operator HMI (Spoofed), Right Physical Reality (Destroyed) */}
      {/* Left Box: Operator HMI Screen */}
      <g transform="translate(25, 94)">
        <rect
          x="0"
          y="0"
          width="364"
          height="238"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <rect x="0" y="10" width="2.5" height="218" rx="1" fill="var(--status-success)" />
        <rect x="12" y="12" width="340" height="28" rx="6" fill="var(--bg-elevated)" />
        <text
          x="182"
          y="31"
          textAnchor="middle"
          fill="var(--status-success)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Консоль оператора HMI · SCADA
        </text>

        {/* Spoofed Display Readout */}
        <g transform="translate(20, 56)">
          <text x="0" y="18" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            Статус:{' '}
            <tspan fill="var(--status-success)" fontWeight="600" fontFamily="var(--font-mono)">
              каскад стабилен (номинал)
            </tspan>
          </text>
          <text
            x="0"
            y="46"
            fill="var(--text-primary)"
            fontSize="14"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            HMI (подмена): 1064 Hz · Nominal
          </text>
          <text x="0" y="72" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            Давление UF6: 1.25 bar (имитация)
          </text>
          <text x="0" y="92" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            Телеметрия перехвачена Stuxnet DLL
          </text>
          <text x="0" y="112" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-sans)">
            Оператор не видит физического разрушения
          </text>
        </g>

        {/* Smooth Spoofed Oscilloscope Wave */}
        <path
          d="M 24 198 Q 62 178, 102 198 T 182 198 T 262 198 T 340 198"
          fill="none"
          stroke="var(--status-success)"
          strokeWidth="1.5"
        />
        <text
          x="182"
          y="224"
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          Зацикленная запись телеметрии · 1064 Hz
        </text>
      </g>

      {/* Right Box: Physical Centrifuge Reality */}
      <g transform="translate(411, 94)">
        <rect
          x="0"
          y="0"
          width="364"
          height="238"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--status-danger)"
          strokeWidth="1.5"
        />
        <rect x="0" y="10" width="2.5" height="218" rx="1" fill="var(--status-danger)" />
        <rect x="12" y="12" width="340" height="28" rx="6" fill="var(--bg-elevated)" />
        <text
          x="182"
          y="31"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Физический контур · реальный статус
        </text>

        {/* Real Frequency Telemetry */}
        <g transform="translate(20, 56)">
          <text x="0" y="18" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            Резонанс:{' '}
            <tspan fill="var(--status-danger)" fontWeight="600" fontFamily="var(--font-mono)">
              опасный разгон ротора
            </tspan>
          </text>
          <text
            x="0"
            y="46"
            fill="var(--text-primary)"
            fontSize="14"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            Real Freq: 1410 Hz · Critical
          </text>
          <text x="0" y="72" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            ПЛК частотный инвертер разогнан до 1410 Гц
          </text>
          <text x="0" y="92" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-sans)">
            Резкое торможение до 2 Hz каждые 27 дней
          </text>
        </g>

        {/* Rotating Centrifuge Rotor Center */}
        <g transform="translate(268, 174)">
          <circle
            cx="0"
            cy="0"
            r="34"
            fill="var(--bg-terminal)"
            stroke="var(--status-danger)"
            strokeWidth="1.5"
            strokeDasharray="6 3"
          />
          <circle cx="0" cy="0" r="10" fill="var(--status-danger)" />

          {/* Spinning rotor blades */}
          <g>
            <line x1="-28" y1="0" x2="28" y2="0" stroke="var(--text-primary)" strokeWidth="2" />
            <line x1="0" y1="-28" x2="0" y2="28" stroke="var(--text-primary)" strokeWidth="2" />
            <line x1="-19" y1="-19" x2="19" y2="19" stroke="var(--status-warn)" strokeWidth="1.5" />
            <line x1="-19" y1="19" x2="19" y2="-19" stroke="var(--status-warn)" strokeWidth="1.5" />
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 0 0"
              to="360 0 0"
              dur="0.8s"
              repeatCount="indefinite"
              style={animStyle}
            />
          </g>
        </g>

        {/* Warning readout */}
        <text
          x="20"
          y="174"
          fill="var(--status-danger)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Ротор IR-1
        </text>
        <text
          x="20"
          y="194"
          fill="var(--status-warn)"
          fontSize="12"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          1410 Hz · Резонанс
        </text>
        <text
          x="182"
          y="224"
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Механическое разрушение роторов каскада
        </text>
      </g>
    </svg>
  );
};
