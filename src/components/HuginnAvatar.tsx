import React from 'react';
import type { SpecializationTrack, UserRank } from '../types';
import { getHuginnTier, getHuginnTierInfo, type HuginnEmotion } from '../data/huginnDialogues';
import huginnCalmUrl from '../assets/huginn/huginn-calm.webp';
import huginnProudUrl from '../assets/huginn/huginn-proud.webp';
import huginnAlertUrl from '../assets/huginn/huginn-alert.webp';
import huginnSovereignUrl from '../assets/huginn/huginn-sovereign.webp';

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
  talking: 'передаёт заметку',
  proud: 'доволен результатом',
  thinking: 'анализирует данные',
  angry: 'предупреждает об ошибке',
  glitch: 'критический сбой сигнала'
};

type PortraitVariant = 'calm' | 'proud' | 'alert' | 'sovereign';

function resolvePortrait(emotion: HuginnEmotion, tier: number): {
  src: string;
  variant: PortraitVariant;
} {
  if (emotion === 'angry' || emotion === 'glitch') {
    return { src: huginnAlertUrl, variant: 'alert' };
  }
  if (emotion === 'proud') {
    return { src: huginnProudUrl, variant: 'proud' };
  }
  if (tier >= 3) {
    return { src: huginnSovereignUrl, variant: 'sovereign' };
  }
  return { src: huginnCalmUrl, variant: 'calm' };
}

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
  const opticalColor = isAlert
    ? 'var(--status-danger)'
    : isProud
      ? 'var(--accent-bright)'
      : track === 'core'
        ? 'var(--accent)'
        : trackColor;

  const isDecorativeXs = size === 'xs' && !interactive;
  const ariaLabel = `Huginn (${tierInfo.titleRu}, ${EMOTION_LABEL_MAP[emotion]})`;

  // Tier B: Minimal geometric raven mark for compact UI chrome (Header, FAB dock)
  if (size === 'xs') {
    const svgClasses = [
      'select-none shrink-0',
      interactive ? 'cursor-pointer transition-opacity duration-150' : '',
      className
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClasses}
        data-emotion={emotion}
        data-tier={tier}
        data-track={track}
        data-variant="mark"
        role={isDecorativeXs ? undefined : 'img'}
        aria-label={isDecorativeXs ? undefined : ariaLabel}
        aria-hidden={isDecorativeXs ? true : undefined}
      >
        {/* Secondary shadow facet: lower beak, throat hackles, sculpted collar */}
        <path
          d="M5.2 15.1L13.4 14.4L20.6 17.6L18.4 26.2H11.2L13.2 20.6L11.5 16.7L5.2 15.1Z"
          fill="var(--text-secondary)"
        />
        {/* Primary facet: long sleek hooked corvid beak, predatory angular brow, swept nape */}
        <path
          d="M2.0 15.4C4.6 11.4 8.6 10.1 13.2 9.7L17.6 7.6L24.2 8.4L28.2 11.2L25.4 12.0L28.8 15.6L26.0 16.4L28.0 21.4L25.6 26.2H18.4L20.6 17.6L13.4 14.4L2.0 15.4Z"
          fill="var(--text-primary)"
        />
        {/* Subtle angular brow highlight plane */}
        <path
          d="M13.2 9.7L17.6 7.6L24.2 8.4L20.8 10.2L13.2 9.7Z"
          fill="var(--text-primary)"
          fillOpacity="0.24"
        />
        {tier >= 3 && (
          <path
            d="M14.2 8.9L17.7 7.6L23.8 8.3"
            stroke="var(--accent)"
            strokeWidth="1.1"
            strokeLinecap="round"
            data-tier-pip="sovereign"
          />
        )}
        {/* Recessed precision optical aperture */}
        <circle cx="17.0" cy="11.6" r="2.35" fill="var(--bg-base)" />
        <circle
          cx="17.0"
          cy="11.6"
          r="1.65"
          stroke="var(--text-secondary)"
          strokeOpacity="0.5"
          strokeWidth="0.55"
        />
        <circle cx="17.0" cy="11.6" r="0.95" fill={opticalColor} />
      </svg>
    );
  }

  // Tier A: Studio-lit matte-obsidian sculpted raven portrait + subtle Swiss instrument hairline reticle
  const { src, variant } = resolvePortrait(emotion, tier);
  const radiusClass = size === 'lg' ? 'rounded-xl' : 'rounded-lg';
  const wrapperClasses = [
    'relative inline-flex items-center justify-center overflow-hidden select-none shrink-0 bg-[var(--bg-terminal)]',
    radiusClass,
    interactive ? 'cursor-pointer transition-opacity duration-150' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span
      role="img"
      aria-label={ariaLabel}
      data-emotion={emotion}
      data-tier={tier}
      data-track={track}
      data-variant={variant}
      data-size={size}
      style={{ width: px, height: px }}
      className={wrapperClasses}
    >
      <img
        src={src}
        alt=""
        aria-hidden="true"
        width={px}
        height={px}
        decoding="async"
        className="w-full h-full object-cover select-none pointer-events-none transition-opacity duration-150"
        style={{
          WebkitMaskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)',
          maskImage: 'radial-gradient(closest-side, #000 72%, transparent 100%)'
        }}
      />

      {/* Precision 1px optical viewfinder corner marks & quiet tier/track telemetry */}
      <svg
        width={px}
        height={px}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        data-emotion={emotion}
        data-tier={tier}
        data-track={track}
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        {/* Subtle corner viewfinder hairlines */}
        <g stroke="var(--border-strong)" strokeWidth="1.2" strokeLinecap="square">
          <path d="M8 18V8H18" />
          <path d="M102 8H112V18" />
          <path d="M8 102V112H18" />
          <path d="M102 112H112V102" />
        </g>

        {/* Quiet top-right track & status optical indicator */}
        <circle
          cx="104"
          cy="16"
          r="3.2"
          fill={isAlert ? 'var(--status-danger)' : trackColor}
          fillOpacity={isAlert ? '0.95' : '0.85'}
          data-state-cue={emotion}
        />

        {/* Quiet bottom-left evolution tier graduation bars (T0..T3) */}
        <g data-tier-indicator={tier}>
          {[0, 1, 2, 3].map((step) => {
            const active = step <= tier;
            return (
              <rect
                key={step}
                x={14 + step * 8}
                y={104}
                width="5"
                height="2"
                rx="1"
                fill={active ? (tier >= 3 ? 'var(--accent)' : 'var(--text-secondary)') : 'var(--border-subtle)'}
              />
            );
          })}
        </g>

        {/* Alert hairline top border indicator for angry/glitch states */}
        {isAlert && (
          <line
            x1="28"
            y1="8"
            x2="92"
            y2="8"
            stroke="var(--status-danger)"
            strokeWidth="1.5"
            strokeOpacity="0.7"
            data-alert-bar="true"
          />
        )}
      </svg>
    </span>
  );
};
