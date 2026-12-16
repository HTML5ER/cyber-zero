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
      <defs>
        <linearGradient id="stux-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#080e14" />
          <stop offset="100%" stopColor="#020408" />
        </linearGradient>
        <filter id="stux-glow-red" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="stux-glow-green" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#stux-grad-bg)" stroke="#1a2d3d" strokeWidth="1.5" />

      {/* Top SCADA Pipeline Stages */}
      <g transform="translate(25, 20)">
        {/* Step 1: USB Flash */}
        <rect
          x="0"
          y="0"
          width="170"
          height="54"
          rx="6"
          fill={currentStage >= 0 ? '#1f0d00' : '#0a1018'}
          stroke={currentStage >= 0 ? '#ffb000' : '#234'}
          strokeWidth="1.5"
        />
        <text x="85" y="24" textAnchor="middle" fill="#ffb000" fontSize="13" fontWeight="bold" fontFamily="monospace">
          1. USB FLASH DRIVE
        </text>
        <text x="85" y="43" textAnchor="middle" fill="#ffcc80" fontSize="12" fontFamily="monospace">
          Air-Gap Breach (.lnk)
        </text>

        {/* Step 2: WinCC Step 7 */}
        <rect
          x="195"
          y="0"
          width="170"
          height="54"
          rx="6"
          fill={currentStage >= 1 ? '#1f0010' : '#0a1018'}
          stroke={currentStage >= 1 ? '#ff3366' : '#234'}
          strokeWidth="1.5"
        />
        <text x="280" y="24" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          2. WINCC / STEP 7
        </text>
        <text x="280" y="43" textAnchor="middle" fill="#ff99bb" fontSize="12" fontFamily="monospace">
          DLL Hijack &amp; MITM
        </text>

        {/* Step 3: PLC Rootkit */}
        <rect
          x="390"
          y="0"
          width="170"
          height="54"
          rx="6"
          fill={currentStage >= 2 ? '#240008' : '#0a1018'}
          stroke={currentStage >= 2 ? '#ff3366' : '#234'}
          strokeWidth="1.5"
        />
        <text x="475" y="24" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          3. PLC ROOTKIT
        </text>
        <text x="475" y="43" textAnchor="middle" fill="#ff99aa" fontSize="12" fontFamily="monospace">
          S7-300 / 400 Payload
        </text>

        {/* Step 4: Centrifuges */}
        <rect
          x="585"
          y="0"
          width="165"
          height="54"
          rx="6"
          fill={currentStage >= 3 ? '#2e000c' : '#1f0308'}
          stroke={currentStage >= 3 ? '#ff3366' : '#882233'}
          strokeWidth={currentStage >= 3 ? '2' : '1.5'}
          filter={currentStage >= 3 ? 'url(#stux-glow-red)' : undefined}
        />
        <text x="667" y="24" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          4. CENTRIFUGES
        </text>
        <text x="667" y="43" textAnchor="middle" fill="#ff8090" fontSize="12" fontFamily="monospace">
          IR-1 Rotor Cascade
        </text>
      </g>

      {/* Connection pipeline arrows */}
      <line x1="170" y1="47" x2="195" y2="47" stroke="#ffb000" strokeWidth="2" />
      <line x1="365" y1="47" x2="390" y2="47" stroke="#ff3366" strokeWidth="2" />
      <line x1="560" y1="47" x2="585" y2="47" stroke="#ff3366" strokeWidth="2" />

      {/* Main Dual-Display: Left Operator HMI (Spoofed), Right Physical Reality (Destroyed) */}
      {/* Left Box: Operator HMI Screen (Spoofed Fake Green) */}
      <g transform="translate(30, 95)">
        <rect x="0" y="0" width="355" height="235" rx="6" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="2" />
        <rect x="10" y="10" width="335" height="30" rx="4" fill="var(--bg-elevated)" />
        <text x="177" y="30" textAnchor="middle" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace">
          HMI OPERATOR CONSOLE // SCADA VIEW
        </text>

        {/* Spoofed Display Readout */}
        <g transform="translate(20, 55)">
          <text x="0" y="20" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
            STATUS: <tspan fill="var(--accent)" fontWeight="bold">CASCADE STABLE [NOMINAL]</tspan>
          </text>
          <text x="0" y="50" fill="#ffffff" fontSize="14" fontWeight="bold" fontFamily="monospace">
            HMI SPOOFED: 1064 Hz // NOMINAL
          </text>
          <text x="0" y="75" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
            Давление UF6: 1.25 bar (Имитация)
          </text>
          <text x="0" y="95" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
            Телеметрия перехвачена Stuxnet DLL
          </text>
          <text x="0" y="115" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
            Оператор не видит физической детонации
          </text>
        </g>

        {/* Fake Green Oscilloscope Wave */}
        <path
          d="M 25 200 Q 60 175, 100 200 T 180 200 T 260 200 T 330 200"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          filter="url(#stux-glow-green)"
        />
        <text x="177" y="222" textAnchor="middle" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
          [FAKED TELEMETRY STREAM LOOP - 1064 Hz]
        </text>
      </g>

      {/* Right Box: Physical Centrifuge Reality (Resonance Attack) */}
      <g transform="translate(415, 95)">
        <rect x="0" y="0" width="355" height="235" rx="6" fill="#200408" stroke="#ff3366" strokeWidth="2" />
        <rect x="10" y="10" width="335" height="30" rx="4" fill="#38060e" />
        <text x="177" y="30" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          ФИЗИЧЕСКИЙ КОНТУР // РЕАЛЬНЫЙ СТАТУС
        </text>

        {/* Real Frequency Telemetry */}
        <g transform="translate(20, 55)">
          <text x="0" y="20" fill="#ffa0aa" fontSize="12" fontFamily="monospace">
            РЕЗОНАНС: <tspan fill="#ff3366" fontWeight="bold">OVERCLOCKING HAZARD</tspan>
          </text>
          <text x="0" y="50" fill="#ffffff" fontSize="14" fontWeight="bold" fontFamily="monospace">
            REAL FREQ: 1410 Hz // CRITICAL DAMAGE
          </text>
          <text x="0" y="75" fill="#ffa0b0" fontSize="12" fontFamily="monospace">
            ПЛК частотный инвертер разогнан до 1410 Гц
          </text>
          <text x="0" y="95" fill="#ffa0b0" fontSize="12" fontFamily="monospace">
            Резкое торможение до 2 Hz каждые 27 дней
          </text>
        </g>

        {/* Rotating Centrifuge Rotor Center */}
        <g transform="translate(250, 160)">
          {/* Static outer ring */}
          <circle cx="0" cy="0" r="38" fill="none" stroke="#ff3366" strokeWidth="2" strokeDasharray="6 3" />
          <circle cx="0" cy="0" r="14" fill="#ff3366" filter="url(#stux-glow-red)" />

          {/* Spinning rotor blades */}
          <g>
            <line x1="-32" y1="0" x2="32" y2="0" stroke="#ffffff" strokeWidth="3" />
            <line x1="0" y1="-32" x2="0" y2="32" stroke="#ffffff" strokeWidth="3" />
            <line x1="-22" y1="-22" x2="22" y2="22" stroke="#ffb000" strokeWidth="2" />
            <line x1="-22" y1="22" x2="22" y2="-22" stroke="#ffb000" strokeWidth="2" />
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 0 0"
              to="360 0 0"
              dur="0.6s"
              repeatCount="indefinite"
              style={animStyle}
            />
          </g>
        </g>

        {/* Warning label */}
        <text x="100" y="165" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
          РОТОР IR-1
        </text>
        <text x="100" y="185" fill="#ffb000" fontSize="12" fontWeight="bold" fontFamily="monospace">
          1410 Hz РЕЗОНАНС!
        </text>
        <text x="177" y="222" textAnchor="middle" fill="#ff8090" fontSize="12" fontFamily="monospace">
          МЕХАНИЧЕСКОЕ РАЗРУШЕНИЕ РОТОРОВ
        </text>
      </g>
    </svg>
  );
};
