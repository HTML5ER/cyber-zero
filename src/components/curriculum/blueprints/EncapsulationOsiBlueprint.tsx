import React, { useState, useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

interface OsiLayerInfo {
  layer: string;
  name: string;
  pdu: string;
  header: string;
  color: string;
  bg: string;
  details: string;
}

const OSI_LAYERS: OsiLayerInfo[] = [
  {
    layer: 'L7',
    name: 'APPLICATION',
    pdu: 'Data',
    header: 'HTTP/2 GET /api/v1/auth (Payload)',
    color: '#ff3366',
    bg: '#26000c',
    details: 'Данные пользователя и заголовки протокола приложения'
  },
  {
    layer: 'L4',
    name: 'TRANSPORT',
    pdu: 'Segment',
    header: 'TCP: SrcPort=54321, DstPort=443, SEQ=1024, SYN/ACK',
    color: '#ffb000',
    bg: '#261b00',
    details: 'Порты отправителя и получателя, контроль целостности потока'
  },
  {
    layer: 'L3',
    name: 'NETWORK',
    pdu: 'Packet',
    header: 'IP: Src=192.168.1.10, Dst=10.0.0.1, TTL=64, Protocol=6',
    color: '#00e5ff',
    bg: '#001a24',
    details: 'Логическая адресация IP, маршрутизация между подсетями'
  },
  {
    layer: 'L2',
    name: 'DATA LINK',
    pdu: 'Frame',
    header: 'ETH: SrcMAC=AA:BB:CC, DstMAC=11:22:33 + FCS CRC32',
    color: 'var(--accent)',
    bg: 'var(--bg-elevated)',
    details: 'Физическая адресация MAC в L2-домене, контрольная сумма CRC32'
  },
  {
    layer: 'L1',
    name: 'PHYSICAL',
    pdu: 'Bits',
    header: '01010100 01100101 01110011 01110100 (Signals / Pulses)',
    color: '#a855f7',
    bg: '#1c0b2b',
    details: 'Преобразование битов в электрические импульсы или радиоволны'
  }
];

export const EncapsulationOsiBlueprint: React.FC<BlueprintProps> = ({
  activeStageIdx,
  isPlaying,
  lessonTitle
}) => {
  const [prevStageIdx, setPrevStageIdx] = useState(activeStageIdx);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const getHeaderTitle = () => {
    if (/wpa|wi-fi|wifi/i.test(lessonTitle || '')) {
      return 'БЕСПРОВОДНОЙ ПЕРИМЕТР // WPA2-PSK vs WPA3-SAE DRAGONFLY';
    }
    if (/oauth/i.test(lessonTitle || '')) {
      return 'АВТОРИЗАЦИЯ OAUTH 2.0 // ТОКЕНЫ И CONSENT-ФИШИНГ';
    }
    return 'КОНВЕЙЕР ИНКАПСУЛЯЦИИ СЕТЕВОГО ПАКЕТА (OSI / TCP-IP)';
  };

  // Synchronize user selection reset when activeStageIdx changes without cascading renders
  if (prevStageIdx !== activeStageIdx) {
    setPrevStageIdx(activeStageIdx);
    setSelectedIdx(null);
  }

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

  const activeIdx = selectedIdx !== null ? selectedIdx : activeStageIdx % OSI_LAYERS.length;
  const activeLayer = OSI_LAYERS[activeIdx];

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
        <linearGradient id="osi-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040b12" />
          <stop offset="100%" stopColor="#010408" />
        </linearGradient>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#osi-grad-bg)" stroke="#1a2d3d" strokeWidth="1.5" />

      {/* Header */}
      <text x="400" y="32" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1">
        {getHeaderTitle()}
      </text>

      {/* Left Pipeline Column: 5 Layer Bars */}
      <g transform="translate(25, 45)">
        {OSI_LAYERS.map((layer, idx) => {
          const isCurrent = idx === activeIdx;
          const yPos = idx * 46;
          return (
            <g
              key={layer.layer}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedIdx(idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedIdx(idx);
                }
              }}
              className="cursor-pointer"
              transform={`translate(0, ${yPos})`}
            >
              <rect
                x="0"
                y="0"
                width="310"
                height="40"
                rx="6"
                fill={isCurrent ? layer.bg : '#08121a'}
                stroke={isCurrent ? layer.color : '#1f384a'}
                strokeWidth={isCurrent ? '2' : '1'}
              />
              {/* Badge */}
              <rect x="8" y="7" width="36" height="26" rx="4" fill={layer.color} />
              <text x="26" y="25" textAnchor="middle" fill="#000000" fontSize="13" fontWeight="bold" fontFamily="monospace">
                {layer.layer}
              </text>

              {/* Title & PDU */}
              <text x="54" y="24" fill={isCurrent ? layer.color : '#ffffff'} fontSize="13" fontWeight="bold" fontFamily="monospace">
                {layer.name}
              </text>
              <text x="295" y="24" textAnchor="end" fill="#99bbcc" fontSize="12" fontFamily="monospace">
                PDU: {layer.pdu}
              </text>
            </g>
          );
        })}
      </g>

      {/* Animated Flow Packet passing down layers */}
      <g transform="translate(345, 45)">
        <line x1="10" y1="20" x2="10" y2="210" stroke="#00e5ff" strokeWidth="2" strokeDasharray="4 4" />
        <circle cx="10" cy="20" r="6" fill="var(--accent)">
          <animate
            attributeName="cy"
            values="20;70;115;160;205;20"
            dur="3.5s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      </g>

      {/* Right Column: Encapsulation Container View */}
      <g transform="translate(375, 45)">
        <rect x="0" y="0" width="400" height="280" rx="8" fill="#031018" stroke="#00e5ff" strokeWidth="1.5" />
        <rect x="10" y="10" width="380" height="30" rx="4" fill="#082030" />
        <text x="200" y="30" textAnchor="middle" fill="#00e5ff" fontSize="13" fontWeight="bold" fontFamily="monospace">
          АНАТОМИЯ ЗАГОЛОВКА [{activeLayer.layer} // {activeLayer.name}]
        </text>

        {/* Header Field Display */}
        <g transform="translate(20, 55)">
          <text x="0" y="18" fill="#a0ccff" fontSize="12" fontFamily="monospace">
            ТЕКУЩАЯ СТАДИЯ ИНКАПСУЛЯЦИИ:
          </text>
          <rect x="0" y="28" width="360" height="42" rx="4" fill={activeLayer.bg} stroke={activeLayer.color} strokeWidth="1" />
          <text x="10" y="54" fill={activeLayer.color} fontSize="12" fontWeight="bold" fontFamily="monospace">
            {activeLayer.header}
          </text>

          <text x="0" y="94" fill="#ffffff" fontSize="13" fontFamily="monospace">
            {activeLayer.details}
          </text>

          {/* Russian Nesting Doll Visual of Nested Headers */}
          <g transform="translate(0, 110)">
            <text x="0" y="16" fill="#a0ccff" fontSize="12" fontFamily="monospace">
              ВЛОЖЕННЫЕ ЗАГОЛОВКИ (PACKET IN FRAME):
            </text>
            <rect x="0" y="26" width="360" height="52" rx="4" fill="var(--bg-terminal)" stroke="var(--accent)" strokeWidth="1" />
            <text x="10" y="44" fill="var(--accent)" fontSize="12" fontWeight="bold" fontFamily="monospace">
              [ETH Header]
            </text>
            <rect x="110" y="32" width="242" height="40" rx="3" fill="#001420" stroke="#00e5ff" strokeWidth="1" />
            <text x="116" y="52" fill="#00e5ff" fontSize="12" fontWeight="bold" fontFamily="monospace">
              [IP]
            </text>
            <rect x="156" y="36" width="190" height="32" rx="3" fill="#201500" stroke="#ffb000" strokeWidth="1" />
            <text x="162" y="56" fill="#ffb000" fontSize="12" fontWeight="bold" fontFamily="monospace">
              [TCP]
            </text>
            <rect x="210" y="40" width="130" height="24" rx="2" fill="#20000a" stroke="#ff3366" strokeWidth="1" />
            <text x="216" y="57" fill="#ff3366" fontSize="12" fontWeight="bold" fontFamily="monospace">
              [PAYLOAD]
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
};
