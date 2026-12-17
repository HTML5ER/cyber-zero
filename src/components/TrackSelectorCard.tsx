import React from 'react';
import { Shield, Crosshair, Layers, Compass, CheckCircle2, Star, ArrowRight } from 'lucide-react';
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
    indicatorColor: string;
    iconAccent: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  blue: {
    shortSegmentedLabel: 'BLUE',
    indicatorColor: 'bg-[var(--status-info)]',
    iconAccent: 'text-[var(--status-info)]',
    Icon: Shield
  },
  red: {
    shortSegmentedLabel: 'RED',
    indicatorColor: 'bg-[var(--status-danger)]',
    iconAccent: 'text-[var(--status-danger)]',
    Icon: Crosshair
  },
  purple: {
    shortSegmentedLabel: 'PURPLE',
    indicatorColor: 'bg-[var(--status-warn)]',
    iconAccent: 'text-[var(--status-warn)]',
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
        className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] w-full"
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
              className={`min-h-[44px] px-3 py-2 rounded-lg border font-mono text-xs font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${
                isSelected
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'bg-transparent border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isSelected ? style.iconAccent : 'text-[var(--text-muted)]'}`}
                strokeWidth={1.5}
              />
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
      className="relative overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-4"
    >
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2 text-sm font-sans font-medium text-[var(--text-primary)]">
          <Compass className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>
            Развилка специализации · {isSec1Done ? 'SEC-1 завершён' : 'Выбор направления'}
          </span>
        </div>
        <span className="text-xs font-sans px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
          Мягкий выбор
        </span>
      </div>

      <p className="font-sans text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-3xl">
        Выберите приоритетное направление для Сектора 2 и следующих рекомендаций. Выбор мягкий и не блокирует контент: вы сможете свободно открывать любые модули и переключить трек в любой момент.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              className={`relative overflow-hidden min-h-[44px] text-left p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors duration-150 cursor-pointer ${
                isSelected
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {isSelected && (
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-[2px] ${style.indicatorColor}`} />
              )}

              <div className="space-y-2 w-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[var(--text-primary)]">
                    <Icon className={`w-4 h-4 shrink-0 ${style.iconAccent}`} strokeWidth={1.5} />
                    <span>{meta.shortLabel}</span>
                  </span>
                  {isSelected && (
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${style.iconAccent}`} strokeWidth={1.5} />
                  )}
                </div>

                {isAffinityRecommended && (
                  <div className="inline-flex items-center gap-1 text-xs font-sans font-medium px-2 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    <Star className={`w-4 h-4 shrink-0 ${style.iconAccent}`} strokeWidth={1.5} />
                    <span>По профилю</span>
                  </div>
                )}

                <div className="font-sans text-sm font-medium text-[var(--text-primary)]">
                  {meta.titleRu}
                </div>
                <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                  {meta.subtitleRu}
                </p>
              </div>

              <div className="inline-flex items-center gap-1 text-xs font-sans font-medium text-[var(--text-secondary)]">
                <span>{isSelected ? 'Активный трек' : 'Выбрать трек'}</span>
                {!isSelected && <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
