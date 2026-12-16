import React from 'react';
import { Shield, Crosshair, Layers, Compass, CheckCircle2, Star } from 'lucide-react';
import type { SpecializationTrack } from '../types';
import { SPECIALIZATION_TRACKS } from '../data/curriculumRegistry';

export interface TrackSelectorCardProps {
  mode: 'fork_prompt' | 'switcher';
  selectedTrack: SpecializationTrack;
  isSec1Done: boolean;
  affinityHint?: 'blue' | 'red' | null;
  onSelectTrack: (track: SpecializationTrack) => void;
}

type SelectableTrack = 'blue' | 'red' | 'purple';

const SELECTABLE_TRACKS: readonly SelectableTrack[] = ['blue', 'red', 'purple'];

const TRACK_STYLE_MAP: Record<
  SelectableTrack,
  {
    shortSegmentedLabel: string;
    activeClasses: string;
    idleClasses: string;
    badgeClasses: string;
    textAccent: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  blue: {
    shortSegmentedLabel: 'BLUE',
    activeClasses: 'border-[var(--status-info)] bg-[var(--status-info)]/15 text-[var(--status-info)]',
    idleClasses: 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-secondary)] hover:border-[var(--status-info)] hover:text-[var(--text-primary)]',
    badgeClasses: 'border-[var(--status-info)]/40 bg-[var(--status-info)]/10 text-[var(--status-info)]',
    textAccent: 'text-[var(--status-info)]',
    Icon: Shield
  },
  red: {
    shortSegmentedLabel: 'RED',
    activeClasses: 'border-[var(--status-danger)] bg-[var(--status-danger)]/15 text-[var(--status-danger)]',
    idleClasses: 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-secondary)] hover:border-[var(--status-danger)] hover:text-[var(--text-primary)]',
    badgeClasses: 'border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 text-[var(--status-danger)]',
    textAccent: 'text-[var(--status-danger)]',
    Icon: Crosshair
  },
  purple: {
    shortSegmentedLabel: 'PURPLE',
    activeClasses: 'border-[var(--status-warn)] bg-[var(--status-warn)]/15 text-[var(--status-warn)]',
    idleClasses: 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-secondary)] hover:border-[var(--status-warn)] hover:text-[var(--text-primary)]',
    badgeClasses: 'border-[var(--status-warn)]/40 bg-[var(--status-warn)]/10 text-[var(--status-warn)]',
    textAccent: 'text-[var(--status-warn)]',
    Icon: Layers
  }
};

export const TrackSelectorCard: React.FC<TrackSelectorCardProps> = ({
  mode,
  selectedTrack,
  isSec1Done,
  affinityHint = null,
  onSelectTrack
}) => {
  if (mode === 'switcher') {
    return (
      <div
        role="group"
        aria-label="Переключатель специализации"
        className="grid grid-cols-3 gap-2 w-full"
      >
        {SELECTABLE_TRACKS.map((trackId) => {
          const style = TRACK_STYLE_MAP[trackId];
          const Icon = style.Icon;
          const isSelected = selectedTrack === trackId;

          return (
            <button
              key={trackId}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTrack(trackId)}
              className={`min-h-[44px] px-2 py-2 rounded border font-mono text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isSelected ? style.activeClasses : style.idleClasses
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{style.shortSegmentedLabel}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <section
      aria-label="Выбор специализации после SEC-1"
      className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[var(--accent)] uppercase tracking-wider">
          <Compass className="w-4 h-4 flex-shrink-0" />
          <span>РАЗВИЛКА СПЕЦИАЛИЗАЦИИ // {isSec1Done ? 'SEC-1 ЗАВЕРШЁН' : 'ВЫБОР ВЕТКИ'}</span>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
          МЯГКИЙ ВЫБОР
        </span>
      </div>

      <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
        Выберите приоритетное направление для Сектора 2 и следующих рекомендаций. Выбор мягкий и не блокирует контент: вы сможете свободно открывать любые модули и переключить трек в любой момент.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {SELECTABLE_TRACKS.map((trackId) => {
          const meta = SPECIALIZATION_TRACKS[trackId];
          const style = TRACK_STYLE_MAP[trackId];
          const Icon = style.Icon;
          const isSelected = selectedTrack === trackId;
          const isAffinityRecommended = affinityHint === trackId;

          return (
            <button
              key={trackId}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTrack(trackId)}
              className={`min-h-[44px] text-left p-3.5 rounded border flex flex-col justify-between gap-2.5 transition-colors cursor-pointer ${
                isSelected ? style.activeClasses : style.idleClasses
              }`}
            >
              <div className="space-y-1.5 w-full">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold ${style.textAccent}`}>
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{meta.shortLabel}</span>
                  </span>
                  {isSelected && <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${style.textAccent}`} />}
                </div>

                {isAffinityRecommended && (
                  <div className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2 py-0.5 rounded border ${style.badgeClasses}`}>
                    <Star className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>ПО ПРОФИЛЮ</span>
                  </div>
                )}

                <div className="font-sans text-sm font-bold text-[var(--text-primary)]">
                  {meta.titleRu}
                </div>
                <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                  {meta.subtitleRu}
                </p>
              </div>

              <div className={`text-xs font-mono font-bold ${style.textAccent}`}>
                {isSelected ? 'АКТИВНЫЙ ТРЕК' : 'ВЫБРАТЬ ТРЕК →'}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
