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
  { label: '[SCANNING... 045%]', color: 'text-[var(--status-info)]', border: 'border-[var(--status-info)]/40' },
  { label: '[LOCKING TARGET]', color: 'text-[var(--status-warn)]', border: 'border-[var(--status-warn)]/40' },
  { label: '[HOST DETECTED!]', color: 'text-[var(--accent)]', border: 'border-[var(--accent)]/40' },
  { label: '[ANALYZING PACKETS]', color: 'text-[var(--status-danger)]', border: 'border-[var(--status-danger)]/40' },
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
  nextLabel = 'ПЕРЕЙТИ К ПРАКТИКУМУ'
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
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4 shadow-[0_0_20px_var(--accent-glow)]">
      {/* Top Simulation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Radio className="w-5 h-5 text-[var(--accent)] animate-pulse" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
          </div>
          <div>
            <span className="text-xs font-mono tracking-widest text-[var(--accent)] uppercase font-bold block">
              // ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ // БРИФИНГ
            </span>
            <h3 className="text-sm font-bold text-[var(--text-primary)] uppercase font-mono">
              {lessonTitle}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono bg-[var(--accent)]/10 text-[var(--accent)] px-2.5 py-1 rounded border border-[var(--border-strong)] font-bold tracking-wider">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{mediaSpec.durationSec} SEC SIM</span>
          </span>
        </div>
      </div>

      {/* Visual Reconstruction Header */}
      <div className="flex items-center justify-between text-xs font-mono font-bold text-[var(--text-secondary)]">
        <div className="flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-[var(--status-info)]" />
          <span>ВИЗУАЛЬНАЯ РЕКОНСТРУКЦИЯ ИНЦИДЕНТА:</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className={`px-2 py-0.5 rounded border bg-[var(--bg-terminal)] ${currentState.border} ${currentState.color} font-bold`}>
            {currentState.label}
          </span>
        </div>
      </div>

      {/* Interactive Controls & Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePause}
            title={isPaused ? 'Возобновить симуляцию' : 'Приостановить симуляцию'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--status-info)]/40 text-[var(--status-info)] hover:bg-[var(--status-info)]/20 text-xs font-mono cursor-pointer transition-colors"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'PLAY' : 'PAUSE'}</span>
          </button>
          <button
            type="button"
            onClick={handleStepFrame}
            title="Следующий кадр"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] text-xs font-mono cursor-pointer transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Следующий кадр</span>
          </button>
        </div>

        {/* Telemetry and Stage Indicator */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--text-secondary)]">
          <span className="text-[var(--status-info)] font-bold flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5 text-[var(--status-info)] animate-spin" />
            ASCII RADAR 360°
          </span>
          <span className="text-[var(--text-secondary)] flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[var(--status-info)]" />
            <span>PKT: <span className="text-[var(--status-info)] font-bold">{packetCounter}</span>/s</span>
          </span>
          <span className="text-[var(--text-primary)] font-bold border-l border-[var(--border-subtle)] pl-2">
            ЭТАП {stages.length > 0 ? safeStageIdx + 1 : 0} ИЗ {stages.length}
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
        <div className="flex flex-wrap items-center gap-1.5">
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
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--accent)] text-[var(--accent)] shadow-[0_0_8px_var(--accent-glow)]'
                    : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                [STAGE {String(idx + 1).padStart(2, '0')}]
              </button>
            );
          })}
        </div>
      )}

      {/* Scene Telemetry & Tactical Stage Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono font-bold text-[var(--text-secondary)]">
          <div className="flex items-center gap-1.5 text-[var(--status-info)]">
            <Terminal className="w-3.5 h-3.5" />
            <span>ТЕЛЕМЕТРИЯ СЦЕНЫ // СИНХРОНИЗАЦИЯ</span>
          </div>
          <span className="text-xs text-[var(--text-muted)] font-mono">
            АРХЕТИП: [{archetype.toUpperCase()}]
          </span>
        </div>

        {/* Tactical Stage Cards - CRITICAL: All parts of visualDescription are always in DOM */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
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
                className={`p-2.5 rounded text-xs transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--accent)] text-[var(--text-primary)] shadow-[0_0_10px_var(--accent-glow)]'
                    : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs font-bold mb-1">
                  <span className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                    ФАЗА {String(idx + 1).padStart(2, '0')}
                  </span>
                  {isActive && (
                    <span className="text-xs bg-[var(--accent)]/20 text-[var(--accent)] px-1 rounded">
                      ACTIVE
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
        <div className="flex items-center justify-between text-xs font-mono font-bold text-[var(--text-secondary)]">
          <div className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>РАСШИФРОВКА ГОЛОСОВОГО КАНАЛА ZERO:</span>
          </div>
          {/* Animated audio bars indicator */}
          <div className="flex items-end gap-0.5 h-3">
            <span className="w-1 bg-[var(--accent)] h-2 animate-pulse" />
            <span className="w-1 bg-[var(--accent)] h-3 animate-pulse delay-75" />
            <span className="w-1 bg-[var(--accent)] h-1.5 animate-pulse delay-150" />
            <span className="w-1 bg-[var(--accent)] h-2.5 animate-pulse delay-100" />
          </div>
        </div>

        <div className="p-3.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] font-sans leading-relaxed relative">
          <p className="italic">«{mediaSpec.voiceoverText}»</p>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            sound.playBeep(900, 0.04);
            onPrev();
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>НАЗАД К ТЕОРИИ</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playBeep(1200, 0.04);
            onNext();
          }}
          className="flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-4 py-2 rounded text-xs hover:bg-[var(--accent-bright)] transition-all cursor-pointer shadow-[0_0_12px_var(--accent-glow)]"
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
