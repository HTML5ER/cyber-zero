import React, { useState, useEffect, useMemo } from 'react';
import type { MediaSpec } from '../../types';
import {
  Radio,
  ArrowRight,
  ArrowLeft,
  Volume2,
  Cpu,
  Pause,
  Play,
  SkipForward,
  Terminal,
  Activity,
  Crosshair,
  Clock
} from 'lucide-react';
import { sound } from '../../utils/soundEffects';
import { detectSceneArchetype } from './cyberSceneDetector';
import { CyberVisualScene } from './CyberVisualScene';

interface MediaSimCardProps {
  mediaSpec: MediaSpec;
  lessonTitle: string;
  onNext: () => void;
  onPrev: () => void;
  nextLabel?: string;
}

const SCAN_STATES = [
  { label: 'Сканирование · 045%', color: 'text-[var(--status-info)]', border: 'border-[var(--status-info)]/30' },
  { label: 'Захват цели', color: 'text-[var(--status-warn)]', border: 'border-[var(--status-warn)]/30' },
  { label: 'Узел обнаружен', color: 'text-[var(--accent)]', border: 'border-[var(--accent)]/30' },
  { label: 'Анализ пакетов', color: 'text-[var(--status-danger)]', border: 'border-[var(--status-danger)]/30' }
];

function parseTacticalStages(visualDescription?: string): string[] {
  if (!visualDescription) return [];
  const rawParts = visualDescription
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (rawParts.length === 0) return [visualDescription];

  const isRemark = (s: string) => /^(раздел[её]нный экран|экран раздел[её]н на две части)\.?$/i.test(s);
  const startsWithLower = (s: string) => /^[а-яёa-z]/.test(s);

  const merged: string[] = [];
  let pendingRemark = '';
  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    if (isRemark(part)) {
      pendingRemark = pendingRemark ? `${pendingRemark} ${part}` : part;
      continue;
    }
    const fullPart = pendingRemark ? `${pendingRemark} ${part}` : part;
    pendingRemark = '';

    if (merged.length > 0 && startsWithLower(fullPart)) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${fullPart}`;
    } else {
      merged.push(fullPart);
    }
  }
  if (pendingRemark) {
    merged.push(pendingRemark);
  }

  return merged.length > 0 ? merged : [visualDescription];
}

export const MediaSimCard: React.FC<MediaSimCardProps> = ({
  mediaSpec,
  lessonTitle,
  onNext,
  onPrev,
  nextLabel = 'Перейти к практикуму'
}) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [packetCounter, setPacketCounter] = useState(1420);
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  const visualDescription = mediaSpec.visualDescription;

  // Parse visualDescription into distinct tactical stages
  const stages = useMemo(() => parseTacticalStages(visualDescription), [visualDescription]);

  const [prevMediaSpec, setPrevMediaSpec] = useState(mediaSpec);
  if (mediaSpec !== prevMediaSpec) {
    setPrevMediaSpec(mediaSpec);
    setActiveStageIdx(0);
  }

  const safeStageIdx = Math.min(activeStageIdx, Math.max(0, stages.length - 1));

  // Scene archetype detector
  const archetype = useMemo(() => {
    return detectSceneArchetype(lessonTitle, visualDescription);
  }, [lessonTitle, visualDescription]);

  // Telemetry ticker timer (every 600ms)
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % SCAN_STATES.length);
      setPacketCounter((prev) => prev + Math.floor(Math.random() * 28) + 8);
    }, 600);
    return () => clearInterval(interval);
  }, [isPaused]);

  // Auto-progress stages if playing
  useEffect(() => {
    if (stages.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % stages.length);
    }, 3200);
    return () => clearInterval(interval);
  }, [stages.length, isPaused]);

  const currentState = SCAN_STATES[frameIdx % SCAN_STATES.length];

  const handleTogglePause = () => {
    sound.playBeep(980, 0.03);
    setIsPaused((prev) => !prev);
  };

  const handleStepFrame = () => {
    sound.playBeep(1100, 0.03);
    setFrameIdx((prev) => (prev + 1) % SCAN_STATES.length);
    setActiveStageIdx((prev) => (stages.length > 0 ? (prev + 1) % stages.length : 0));
  };

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 space-y-4">
      {/* Top Simulation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mt-1">
            <Radio className="w-4 h-4 text-[var(--accent)]" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-mono text-[var(--accent)] font-medium block">
              Тактическая симуляция · Брифинг
            </span>
            <h3 className="text-base font-semibold text-[var(--text-primary)] font-sans leading-snug">
              {lessonTitle}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <span className="inline-flex items-center gap-2 text-xs font-mono tabular-nums bg-[var(--bg-elevated)] text-[var(--text-secondary)] px-3 py-1 rounded-md border border-[var(--border-subtle)] font-medium">
            <Clock className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{mediaSpec.durationSec} sec sim</span>
          </span>
        </div>
      </div>

      {/* Visual Reconstruction Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="font-medium text-[var(--text-secondary)]">
            Визуальная реконструкция инцидента
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 rounded-md border bg-[var(--bg-terminal)] font-mono text-xs tabular-nums font-medium ${currentState.border} ${currentState.color}`}
          >
            {currentState.label}
          </span>
        </div>
      </div>

      {/* Interactive Controls & Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePause}
            title={isPaused ? 'Возобновить симуляцию' : 'Приостановить симуляцию'}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] text-xs font-medium cursor-pointer transition-colors active:scale-[0.98]"
          >
            {isPaused ? (
              <Play className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4 text-[var(--text-secondary)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{isPaused ? 'Запуск' : 'Пауза'}</span>
          </button>
          <button
            type="button"
            onClick={handleStepFrame}
            title="Следующий кадр"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] text-xs font-medium cursor-pointer transition-colors active:scale-[0.98]"
          >
            <SkipForward className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="hidden sm:inline">Следующий кадр</span>
          </button>
        </div>

        {/* Telemetry and Stage Indicator */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--text-secondary)] tabular-nums">
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <Crosshair className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>Радар 360°</span>
          </span>
          <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
            <Activity className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>
              Пакеты:{' '}
              <span className="text-[var(--text-primary)] font-medium tabular-nums">
                {packetCounter}
              </span>
              /с
            </span>
          </span>
          <span className="text-[var(--text-primary)] font-medium border-l border-[var(--border-subtle)] pl-3 tabular-nums">
            Этап {stages.length > 0 ? safeStageIdx + 1 : 0} из {stages.length}
          </span>
        </div>
      </div>

      {/* Interactive SVG + HTML5 Canvas Visual Scene Player */}
      <CyberVisualScene
        archetype={archetype}
        activeStageIdx={safeStageIdx}
        totalStages={stages.length}
        isPlaying={!isPaused}
        lessonTitle={lessonTitle}
      />

      {/* Stage Chips for Direct Stage Navigation */}
      {stages.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {stages.map((_, idx) => {
            const isActive = idx === safeStageIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  sound.playBeep(1000, 0.02);
                  setActiveStageIdx(idx);
                }}
                className={`px-3 py-1 rounded-md text-xs font-mono font-medium tabular-nums transition-colors cursor-pointer border active:scale-[0.98] ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--accent)]/60 text-[var(--accent)]'
                    : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                Этап {String(idx + 1).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      )}

      {/* Scene Telemetry & Tactical Stage Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="font-medium text-[var(--text-secondary)]">
              Телеметрия сцены · Синхронизация
            </span>
          </div>
          <span className="text-xs text-[var(--text-muted)] font-mono">
            Схема: {archetype}
          </span>
        </div>

        {/* Tactical Stage Cards - CRITICAL: All parts of visualDescription are always in DOM */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {stages.map((stageText, idx) => {
            const isActive = idx === safeStageIdx;
            const handleSelectStage = () => {
              sound.playBeep(1000, 0.02);
              setActiveStageIdx(idx);
            };
            return (
              <div
                key={idx}
                role="button"
                tabIndex={0}
                onClick={handleSelectStage}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectStage();
                  }
                }}
                className={`relative overflow-hidden p-3 rounded-xl text-xs transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0 bottom-0 w-0.5 bg-[var(--accent)]"
                  />
                )}
                <div className="flex items-center justify-between font-mono text-xs font-medium mb-2 tabular-nums">
                  <span className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                    Фаза {String(idx + 1).padStart(2, '0')}
                  </span>
                  {isActive && (
                    <span className="text-xs bg-[var(--accent)]/15 text-[var(--accent)] px-2 py-1 rounded-md font-sans font-medium">
                      Активна
                    </span>
                  )}
                </div>
                <p className="font-sans leading-relaxed text-xs">
                  {stageText}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Voiceover Transcript Box */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="font-medium text-[var(--text-secondary)]">
              Расшифровка голосового канала Zero
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] font-sans leading-relaxed">
          <p>«{mediaSpec.voiceoverText}»</p>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            sound.playBeep(900, 0.04);
            onPrev();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer transition-colors active:scale-[0.98]"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>Назад к теории</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playBeep(1200, 0.04);
            onNext();
          }}
          className="inline-flex items-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] font-medium px-4 py-2 min-h-[44px] rounded-lg text-xs hover:bg-white transition-colors cursor-pointer active:scale-[0.98]"
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
