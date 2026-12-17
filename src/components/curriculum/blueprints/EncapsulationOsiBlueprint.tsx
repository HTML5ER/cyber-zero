import React, { useState, useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

interface OsiLayerInfo {
  layer: string;
  name: string;
  pdu: string;
  header: string;
  color: string;
  details: string;
}

const OSI_LAYERS: OsiLayerInfo[] = [
  {
    layer: 'L7',
    name: 'Application',
    pdu: 'Data',
    header: 'HTTP/2 GET /api/v1/auth (Payload)',
    color: 'var(--status-danger)',
    details: 'Данные пользователя и заголовки протокола приложения'
  },
  {
    layer: 'L4',
    name: 'Transport',
    pdu: 'Segment',
    header: 'TCP: SrcPort=54321, DstPort=443, SEQ=1024, SYN/ACK',
    color: 'var(--status-warn)',
    details: 'Порты отправителя и получателя, контроль целостности потока'
  },
  {
    layer: 'L3',
    name: 'Network',
    pdu: 'Packet',
    header: 'IP: Src=192.168.1.10, Dst=10.0.0.1, TTL=64, Protocol=6',
    color: 'var(--status-info)',
    details: 'Логическая адресация IP, маршрутизация между подсетями'
  },
  {
    layer: 'L2',
    name: 'Data Link',
    pdu: 'Frame',
    header: 'ETH: SrcMAC=AA:BB:CC, DstMAC=11:22:33 + FCS CRC32',
    color: 'var(--accent)',
    details: 'Физическая адресация MAC в L2-домене, контрольная сумма CRC32'
  },
  {
    layer: 'L1',
    name: 'Physical',
    pdu: 'Bits',
    header: '01010100 01100101 01110011 01110100 (Signals / Pulses)',
    color: 'var(--status-success)',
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
      return 'Беспроводной периметр — WPA2-PSK и WPA3-SAE Dragonfly';
    }
    if (/oauth/i.test(lessonTitle || '')) {
      return 'Авторизация OAuth 2.0 — токены и consent-фишинг';
    }
    return 'Конвейер инкапсуляции сетевого пакета (OSI / TCP-IP)';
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
      <line x1="24" y1="42" x2="776" y2="42" stroke="var(--border-subtle)" strokeWidth="1" />

      {/* Header */}
      <text
        x="400"
        y="31"
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="13"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        {getHeaderTitle()}
      </text>

      {/* Left Pipeline Column: 5 Layer Bars */}
      <g transform="translate(25, 56)">
        {OSI_LAYERS.map((layer, idx) => {
          const isCurrent = idx === activeIdx;
          const yPos = idx * 54;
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
                height="44"
                rx="8"
                fill={isCurrent ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
                stroke={isCurrent ? layer.color : 'var(--border-subtle)'}
                strokeWidth={isCurrent ? '1.5' : '1'}
              />
              {isCurrent && (
                <rect x="0" y="7" width="2.5" height="30" rx="1" fill={layer.color} />
              )}

              {/* Layer Code Pill */}
              <rect
                x="12"
                y="9"
                width="36"
                height="26"
                rx="6"
                fill={isCurrent ? layer.color : 'var(--bg-terminal)'}
                stroke={layer.color}
                strokeWidth="1"
              />
              <text
                x="30"
                y="27"
                textAnchor="middle"
                fill={isCurrent ? 'var(--accent-ink)' : layer.color}
                fontSize="12"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                {layer.layer}
              </text>

              {/* Title & PDU */}
              <text
                x="60"
                y="27"
                fill={isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)'}
                fontSize="13"
                fontWeight="500"
                fontFamily="var(--font-mono)"
              >
                {layer.name}
              </text>
              <text
                x="296"
                y="27"
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="12"
                fontFamily="var(--font-mono)"
              >
                PDU: {layer.pdu}
              </text>
            </g>
          );
        })}
      </g>

      {/* Animated Flow Packet passing down layers */}
      <g transform="translate(345, 56)">
        <line
          x1="10"
          y1="22"
          x2="10"
          y2="240"
          stroke="var(--border-strong)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <circle cx="10" cy="22" r="4.5" fill="var(--accent)">
          <animate
            attributeName="cy"
            values="22;76;130;184;238;22"
            dur="3.5s"
            repeatCount="indefinite"
            style={animStyle}
          />
        </circle>
      </g>

      {/* Right Column: Encapsulation Container View */}
      <g transform="translate(375, 56)">
        <rect
          x="0"
          y="0"
          width="400"
          height="264"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <rect
          x="12"
          y="12"
          width="376"
          height="30"
          rx="6"
          fill="var(--bg-elevated)"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <text
          x="200"
          y="32"
          textAnchor="middle"
          fill={activeLayer.color}
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Анатомия заголовка [{activeLayer.layer} · {activeLayer.name}]
        </text>

        {/* Header Field Display */}
        <g transform="translate(18, 56)">
          <text x="0" y="14" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-sans)">
            Текущая стадия инкапсуляции
          </text>
          <rect
            x="0"
            y="24"
            width="364"
            height="42"
            rx="6"
            fill="var(--bg-terminal)"
            stroke={activeLayer.color}
            strokeWidth="1"
          />
          <text
            x="10"
            y="49"
            fill={activeLayer.color}
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-mono)"
          >
            {activeLayer.header}
          </text>

          <text x="0" y="88" fill="var(--text-secondary)" fontSize="12" fontFamily="var(--font-sans)">
            {activeLayer.details}
          </text>

          {/* Nested Headers Visual */}
          <g transform="translate(0, 108)">
            <text x="0" y="14" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-sans)">
              Вложенные заголовки (Packet in Frame)
            </text>
            <rect
              x="0"
              y="24"
              width="364"
              height="56"
              rx="6"
              fill="var(--bg-terminal)"
              stroke="var(--accent)"
              strokeWidth="1"
            />
            <text
              x="10"
              y="44"
              fill="var(--accent)"
              fontSize="12"
              fontWeight="500"
              fontFamily="var(--font-mono)"
            >
              ETH Header
            </text>

            <rect
              x="106"
              y="30"
              width="250"
              height="44"
              rx="5"
              fill="var(--bg-base)"
              stroke="var(--status-info)"
              strokeWidth="1"
            />
            <text
              x="114"
              y="52"
              fill="var(--status-info)"
              fontSize="12"
              fontWeight="500"
              fontFamily="var(--font-mono)"
            >
              IP
            </text>

            <rect
              x="148"
              y="35"
              width="200"
              height="34"
              rx="4"
              fill="var(--bg-surface)"
              stroke="var(--status-warn)"
              strokeWidth="1"
            />
            <text
              x="156"
              y="56"
              fill="var(--status-warn)"
              fontSize="12"
              fontWeight="500"
              fontFamily="var(--font-mono)"
            >
              TCP
            </text>

            <rect
              x="204"
              y="40"
              width="136"
              height="24"
              rx="3"
              fill="var(--bg-elevated)"
              stroke="var(--status-danger)"
              strokeWidth="1"
            />
            <text
              x="272"
              y="56"
              textAnchor="middle"
              fill="var(--status-danger)"
              fontSize="12"
              fontWeight="500"
              fontFamily="var(--font-mono)"
            >
              Payload
            </text>
          </g>
        </g>
      </g>
    </svg>
  );
};
