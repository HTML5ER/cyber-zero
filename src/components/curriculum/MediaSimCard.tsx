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
  Crosshair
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
  { label: '[SCANNING... 045%]', color: 'text-[#00e5ff]', border: 'border-[#00e5ff]/40' },
  { label: '[LOCKING TARGET]', color: 'text-[#ffb000]', border: 'border-[#ffb000]/40' },
  { label: '[HOST DETECTED!]', color: 'text-[#00ff66]', border: 'border-[#00ff66]/40' },
  { label: '[ANALYZING PACKETS]', color: 'text-[#ff3366]', border: 'border-[#ff3366]/40' },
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
    <div className="border border-[#00ff66]/50 bg-[#020a04] p-4 sm:p-5 rounded-lg space-y-4 shadow-[0_0_20px_rgba(0,255,102,0.15)]">
      {/* Top Simulation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00ff66]/20 pb-3">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Radio className="w-5 h-5 text-[#00ff66] animate-pulse" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#00ff66] animate-ping" />
          </div>
          <div>
            <span className="text-[10px] font-mono tracking-widest text-[#00ff66] uppercase font-bold block">
              // ТАКТИЧЕСКАЯ СИМУЛЯЦИЯ // БРИФИНГ
            </span>
            <h3 className="text-sm font-bold text-[#caffd8] uppercase font-mono">
              {lessonTitle}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-[10px] font-mono bg-[#00ff66]/10 text-[#00ff66] px-2.5 py-1 rounded border border-[#00ff66]/30 font-bold tracking-wider">
            ⏱ {mediaSpec.durationSec} SEC SIM
          </span>
        </div>
      </div>

      {/* Visual Reconstruction Header */}
      <div className="flex items-center justify-between text-[11px] font-mono font-bold text-gray-400">
        <div className="flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-[#00e5ff]" />
          <span>ВИЗУАЛЬНАЯ РЕКОНСТРУКЦИЯ ИНЦИДЕНТА:</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono">
          <span className={`px-2 py-0.5 rounded border bg-black/60 ${currentState.border} ${currentState.color} font-bold`}>
            {currentState.label}
          </span>
        </div>
      </div>

      {/* Interactive Controls & Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-black/80 border border-white/10">
        {/* Playback Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePause}
            title={isPaused ? 'Возобновить симуляцию' : 'Приостановить симуляцию'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#001f29] border border-[#00e5ff]/40 text-[#00e5ff] hover:bg-[#00e5ff]/20 text-xs font-mono cursor-pointer transition-colors"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'PLAY' : 'PAUSE'}</span>
          </button>
          <button
            type="button"
            onClick={handleStepFrame}
            title="Следующий кадр"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-black/60 border border-white/20 text-gray-300 hover:text-white hover:border-[#00ff66]/40 text-xs font-mono cursor-pointer transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Следующий кадр</span>
          </button>
        </div>

        {/* Telemetry and Stage Indicator */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-gray-400">
          <span className="text-[#00e5ff] font-bold flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5 text-[#00e5ff] animate-spin" />
            ASCII RADAR 360°
          </span>
          <span className="text-gray-400 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#00e5ff]" />
            <span>PKT: <span className="text-[#00e5ff] font-bold">{packetCounter}</span>/s</span>
          </span>
          <span className="text-[#caffd8] font-bold border-l border-white/10 pl-2">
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
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-[#002b12] border-[#00ff66] text-[#00ff66] shadow-[0_0_8px_rgba(0,255,102,0.4)]'
                    : 'bg-black/60 border-white/10 text-gray-400 hover:text-white hover:border-white/30'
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
        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-gray-400">
          <div className="flex items-center gap-1.5 text-[#00e5ff]">
            <Terminal className="w-3.5 h-3.5" />
            <span>ТЕЛЕМЕТРИЯ СЦЕНЫ // СИНХРОНИЗАЦИЯ</span>
          </div>
          <span className="text-[10px] text-gray-500 font-mono">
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
                    ? 'bg-[#00170a] border-[#00ff66] text-[#caffd8] shadow-[0_0_10px_rgba(0,255,102,0.2)]'
                    : 'bg-black/60 border-white/10 text-gray-400 hover:text-gray-200 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold mb-1">
                  <span className={isActive ? 'text-[#00ff66]' : 'text-gray-500'}>
                    ФАЗА {String(idx + 1).padStart(2, '0')}
                  </span>
                  {isActive && (
                    <span className="text-[9px] bg-[#00ff66]/20 text-[#00ff66] px-1 rounded">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="font-sans leading-relaxed text-[11.5px]">
                  {stageText}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Voiceover Transcript Box */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-gray-400">
          <div className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#00ff66]" />
            <span>РАСШИФРОВКА ГОЛОСОВОГО КАНАЛА ZERO:</span>
          </div>
          {/* Animated audio bars indicator */}
          <div className="flex items-end gap-0.5 h-3">
            <span className="w-1 bg-[#00ff66] h-2 animate-pulse" />
            <span className="w-1 bg-[#00ff66] h-3 animate-pulse delay-75" />
            <span className="w-1 bg-[#00ff66] h-1.5 animate-pulse delay-150" />
            <span className="w-1 bg-[#00ff66] h-2.5 animate-pulse delay-100" />
          </div>
        </div>

        <div className="p-3.5 rounded bg-[#00170a] border border-[#00ff66]/30 text-xs text-[#caffd8] font-sans leading-relaxed relative">
          <p className="italic">«{mediaSpec.voiceoverText}»</p>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#00ff66]/10">
        <button
          type="button"
          onClick={() => {
            sound.playBeep(900, 0.04);
            onPrev();
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-mono text-gray-400 hover:text-white border border-white/10 hover:border-white/30 cursor-pointer"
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
          className="flex items-center gap-2 bg-[#00ff66] text-black font-bold px-4 py-2 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
