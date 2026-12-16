import React from 'react';
import type { SpecializationTrack, UserRank } from '../types';
import { getHuginnTier, getHuginnTierInfo, type HuginnEmotion } from '../data/huginnDialogues';

export interface HuginnAvatarProps {
  emotion?: HuginnEmotion;
  rank?: UserRank;
  track?: SpecializationTrack;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  interactive?: boolean;
}

const SIZE_MAP: Record<NonNullable<HuginnAvatarProps['size']>, number> = {
  xs: 32,
  sm: 48,
  md: 84,
  lg: 116
};

const TRACK_COLOR_MAP: Record<SpecializationTrack, string> = {
  core: 'var(--accent)',
  blue: 'var(--status-info)',
  red: 'var(--status-danger)',
  purple: 'var(--status-warn)'
};

const EMOTION_LABEL_MAP: Record<HuginnEmotion, string> = {
  idle: 'в режиме наблюдения',
  talking: 'передаёт сообщение',
  proud: 'доволен результатом',
  thinking: 'анализирует данные',
  angry: 'предупреждает об ошибке',
  glitch: 'критический сбой сигнала'
};

export const HuginnAvatar: React.FC<HuginnAvatarProps> = ({
  emotion = 'idle',
  rank,
  track = 'core',
  size = 'md',
  className = '',
  interactive = false
}) => {
  const px = SIZE_MAP[size];
  const tier = getHuginnTier(rank);
  const tierInfo = getHuginnTierInfo(rank);
  const trackColor = TRACK_COLOR_MAP[track] || 'var(--accent)';

  const isAlert = emotion === 'angry' || emotion === 'glitch';
  const isProud = emotion === 'proud';
  const monocleCoreColor = isAlert
    ? 'var(--status-danger)'
    : isProud
      ? 'var(--accent-bright)'
      : 'var(--accent)';

  const isDecorativeXs = size === 'xs' && !interactive;
  const ariaLabel = `HUGINN // RECON_AI (${tierInfo.titleRu}, ${EMOTION_LABEL_MAP[emotion]})`;

  const svgClasses = [
    'select-none shrink-0',
    emotion === 'glitch' ? 'huginn-glitch' : '',
    interactive ? 'cursor-pointer transition-transform duration-150 hover:scale-[1.04]' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  if (size === 'xs') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClasses}
        data-emotion={emotion}
        data-tier={tier}
        role={isDecorativeXs ? undefined : 'img'}
        aria-label={isDecorativeXs ? undefined : ariaLabel}
        aria-hidden={isDecorativeXs ? true : undefined}
      >
        {/* Simplified origami cyber-raven silhouette for 32x32 Header */}
        <polygon
          points="24,104 34,62 48,26 76,22 92,46 88,82 96,104"
          fill="var(--bg-elevated)"
          stroke="var(--accent)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Crest */}
        <polygon
          points="48,26 32,14 60,20 74,10 76,22"
          fill="var(--bg-surface)"
          stroke="var(--accent)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Sharp Raven Beak */}
        <polygon
          points="14,58 40,48 44,64"
          fill="var(--bg-terminal)"
          stroke="var(--accent)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Tier 1+ mini antenna */}
        {tier >= 1 && (
          <g data-tier-gear="antenna">
            <line
              x1="84"
              y1="30"
              x2="104"
              y2="12"
              stroke="var(--accent)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="104" cy="12" r="4.5" fill="var(--accent-bright)" />
          </g>
        )}
        {/* Tier 3 mini crown */}
        {tier >= 3 && (
          <path
            d="M44 10 L60 4 L76 10"
            stroke="var(--accent-bright)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            data-tier-gear="crown"
          />
        )}
        {/* Optical Monocle */}
        <circle
          cx="70"
          cy="52"
          r="15"
          fill="var(--bg-terminal)"
          stroke={trackColor}
          strokeWidth="4"
        />
        <circle cx="70" cy="52" r="7" fill={monocleCoreColor} />
      </svg>
    );
  }

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={svgClasses}
      data-emotion={emotion}
      data-tier={tier}
      role="img"
      aria-label={ariaLabel}
    >
      {/* Subtle tactical backdrop ring */}
      <circle
        cx="60"
        cy="60"
        r="54"
        fill="var(--bg-terminal)"
        stroke="var(--border-strong)"
        strokeWidth="1.2"
        strokeDasharray="6 4"
      />

      {/* Tier 3: Root Sovereign Holographic HUD Crown (floats cleanly above crest y >= 18) */}
      {tier >= 3 && (
        <g data-tier-gear="crown">
          <path
            d="M38 15 L48 7 L60 11 L72 7 L82 15"
            stroke="var(--accent-bright)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M44 6 L60 3 L76 6"
            stroke="var(--accent-bright)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="3" r="2" fill="var(--accent-bright)" />
          <circle cx="48" cy="7" r="1.8" fill="var(--accent-bright)" />
          <circle cx="72" cy="7" r="1.8" fill="var(--accent-bright)" />
        </g>
      )}

      {/* Main Bust Group (breathes gently in idle) */}
      <g className={emotion === 'idle' ? 'huginn-breathe' : undefined}>
        {/* Tier 1+: Rear Telemetry Antenna */}
        {tier >= 1 && (
          <g data-tier-gear="antenna">
            <line
              x1="84"
              y1="38"
              x2="104"
              y2="16"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1="92"
              y1="29"
              x2="100"
              y2="29"
              stroke="var(--border-strong)"
              strokeWidth="1.5"
            />
            <circle cx="104" cy="16" r="3" fill="var(--accent-bright)" />
            <circle
              cx="104"
              cy="16"
              r="5.5"
              stroke="var(--accent)"
              strokeWidth="1"
              strokeOpacity="0.6"
            />
          </g>
        )}

        {/* Shoulder / Tactical Collar Base */}
        <polygon
          points="20,112 30,84 52,78 68,78 90,84 100,112"
          fill="var(--bg-elevated)"
          stroke="var(--border-strong)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon
          points="32,112 40,88 60,96 80,88 88,112"
          fill="var(--bg-surface)"
          stroke="var(--accent)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Collar V-notch telemetry line */}
        <polyline
          points="48,92 60,104 72,92"
          stroke={trackColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Neck & Head Origami Facets */}
        <polygon
          points="34,86 36,46 50,24 76,24 88,44 86,86 60,94"
          fill="var(--bg-surface)"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Origami Cheek & Brow Shadow Facets */}
        <polygon
          points="36,46 54,40 60,64 38,76"
          fill="var(--bg-elevated)"
          stroke="var(--border-strong)"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <polygon
          points="60,64 88,44 86,86 60,94"
          fill="var(--bg-elevated)"
          stroke="var(--border-strong)"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Expressive Angular Crest Feathers (all peaks y >= 18) */}
        <polygon
          points="46,30 34,20 55,24 65,18 72,24 85,21 76,30"
          fill="var(--bg-elevated)"
          stroke="var(--accent)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Tier 2+: Crest Firmware Highlight & Side Visor Fin */}
        {tier >= 2 && (
          <g data-tier-gear="visor">
            <polyline
              points="52,24 65,19 72,25"
              stroke="var(--accent-bright)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="86,44 102,38 98,54 88,58"
              fill="var(--bg-terminal)"
              stroke={trackColor}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line
              x1="91"
              y1="47"
              x2="98"
              y2="45"
              stroke="var(--accent-bright)"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Sharp Curved Raven Upper Beak (root x <= 36, cleanly separated from left eye) */}
        <polygon
          points="10,59 24,48 36,47 35,60 20,61"
          fill="var(--bg-terminal)"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line
          x1="18"
          y1="55"
          x2="34"
          y2="53"
          stroke="var(--border-strong)"
          strokeWidth="1.2"
        />

        {/* Separate Lower Beak (parted & animated when talking) */}
        <g className={emotion === 'talking' ? 'huginn-beak' : undefined}>
          <polygon
            points={
              emotion === 'talking'
                ? '15,64.5 35,62.5 34,70.5 22,69.5'
                : '15,62 35,60 34,68 22,67'
            }
            fill="var(--bg-elevated)"
            stroke="var(--accent)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>

        {/* Vocal waveform indicator when talking (distinct even with reduced motion) */}
        {emotion === 'talking' && (
          <g data-emotion-hook="talking" stroke="var(--accent-bright)" strokeWidth="1.5" strokeLinecap="round">
            <line x1="10" y1="68" x2="10" y2="73" />
            <line x1="14" y1="66" x2="14" y2="75" />
          </g>
        )}

        {/* Left Eye (Viewer's Left, x = 39..51, cleanly separated from beak and monocle) */}
        <g data-eye="left">
          {emotion === 'proud' && (
            <polyline
              points="40,51 45.5,45 51,51"
              stroke="var(--accent-bright)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {emotion === 'angry' && (
            <g>
              <line
                x1="39"
                y1="43"
                x2="51"
                y2="48"
                stroke="var(--status-danger)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <polygon
                points="40,48 50,51 44,54"
                fill="var(--status-danger)"
              />
            </g>
          )}
          {emotion === 'glitch' && (
            <g stroke="var(--status-danger)" strokeWidth="2.4" strokeLinecap="round">
              <line x1="41" y1="45" x2="50" y2="54" />
              <line x1="50" y1="45" x2="41" y2="54" />
            </g>
          )}
          {emotion === 'thinking' && (
            <g data-emotion-hook="thinking">
              <line
                x1="39"
                y1="45"
                x2="51"
                y2="46.5"
                stroke="var(--accent-bright)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <rect
                x="40"
                y="48.5"
                width="10.5"
                height="3.2"
                rx="1"
                fill="var(--bg-terminal)"
                stroke="var(--accent)"
                strokeWidth="1.4"
              />
              <circle cx="45.5" cy="50.1" r="1.2" fill="var(--accent-bright)" />
            </g>
          )}
          {(emotion === 'idle' || emotion === 'talking') && (
            <g className={emotion === 'idle' ? 'huginn-blink' : undefined}>
              <polygon
                points="40,49 45.5,45 51,49 45.5,53"
                fill="var(--bg-terminal)"
                stroke="var(--accent)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="45.5" cy="49" r="2.2" fill="var(--accent-bright)" />
            </g>
          )}
        </g>

        {/* Right Eye (Viewer's Right, cx=73): Optical Targeting Monocle */}
        <g data-eye="monocle">
          {/* Secondary Track Ring on Monocle Bezel */}
          <circle
            cx="73"
            cy="49"
            r="14"
            fill="var(--bg-terminal)"
            stroke={trackColor}
            strokeWidth="2.4"
          />

          {/* Tier 2+: Double Targeting Ring */}
          {tier >= 2 && (
            <circle
              cx="73"
              cy="49"
              r="17"
              stroke={monocleCoreColor}
              strokeWidth="1"
              strokeDasharray="5 3"
              strokeOpacity="0.8"
            />
          )}

          {/* Tier 1+: Precision Degree Ticks around Monocle (left tick x >= 55) */}
          {tier >= 1 && (
            <g stroke={trackColor} strokeWidth="1.4" strokeLinecap="round">
              <line x1="73" y1="31" x2="73" y2="34" />
              <line x1="73" y1="64" x2="73" y2="67" />
              <line x1="55" y1="49" x2="58" y2="49" />
              <line x1="88" y1="49" x2="91" y2="49" />
            </g>
          )}

          {/* Thinking HUD scan arc & telemetry bars */}
          {emotion === 'thinking' && (
            <g stroke="var(--accent-bright)" strokeWidth="1.4" strokeLinecap="round">
              <path d="M62 34 A16 16 0 0 1 84 34" />
              <line x1="65" y1="66" x2="70" y2="66" />
              <line x1="76" y1="66" x2="82" y2="66" />
            </g>
          )}

          {/* Rotating Outer HUD Ring (thinking / idle) */}
          <g
            className={
              emotion === 'thinking' || emotion === 'idle' ? 'huginn-scan-spin' : undefined
            }
          >
            <circle
              cx="73"
              cy="49"
              r="10.5"
              stroke={monocleCoreColor}
              strokeWidth="1.4"
              strokeDasharray="8 4 3 4"
            />
          </g>

          {/* Crosshair Reticle Ticks */}
          <g stroke={monocleCoreColor} strokeWidth="1.2" strokeOpacity="0.85">
            <line x1="73" y1="39.5" x2="73" y2="43.5" />
            <line x1="73" y1="54.5" x2="73" y2="58.5" />
            <line x1="63.5" y1="49" x2="67.5" y2="49" />
            <line x1="78.5" y1="49" x2="82.5" y2="49" />
          </g>

          {/* Glowing Lens Core */}
          <circle
            cx="73"
            cy="49"
            r={isProud ? '5.5' : '4.5'}
            fill={monocleCoreColor}
          />
          {/* Specular Highlight */}
          <circle cx="69.5" cy="45.5" r="1.6" fill="var(--text-primary)" fillOpacity="0.9" />
        </g>
      </g>

      {/* Glitch Scanlines Overlay */}
      {emotion === 'glitch' && (
        <g data-glitch-overlay="true" opacity="0.75">
          <rect x="16" y="34" width="88" height="2" fill="var(--status-danger)" />
          <rect x="22" y="54" width="76" height="2.5" fill="var(--accent-bright)" />
          <rect x="14" y="74" width="90" height="2" fill="var(--status-danger)" />
        </g>
      )}
    </svg>
  );
};
