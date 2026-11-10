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
  CheckCircle2,
  Crosshair
} from 'lucide-react';
import { sound } from '../../utils/soundEffects';

interface MediaSimCardProps {
  mediaSpec: MediaSpec;
  lessonTitle: string;
  onNext: () => void;
  onPrev: () => void;
  nextLabel?: string;
}

const RADAR_FRAMES = [
  [
    '  ┌───▲───┐  ',
    ' │    │    │ ',
    '─┼────┼────┼─',
    ' │    │    │ ',
    '  └───┴───┘  ',
  ].join('\n'),
  [
    '  ┌───/───┐  ',
    ' │   /     │ ',
    '─┼──/──────┼─',
    ' │ /       │ ',
    '  └───┴───┘  ',
  ].join('\n'),
  [
    '  ┌───────┐  ',
    ' │ ───*─── │ ',
    '─┼─────────┼─',
    ' │         │ ',
    '  └───┴───┘  ',
  ].join('\n'),
  [
    '  ┌───\\───┐  ',
    ' │     \\   │ ',
    '─┼──────\\──┼─',
    ' │       \\ │ ',
    '  └───┴───┘  ',
  ].join('\n'),
];

const SCAN_STATES = [
  { label: '[SCANNING... 045%]', color: 'text-[#00e5ff]', border: 'border-[#00e5ff]/40' },
  { label: '[LOCKING TARGET]', color: 'text-[#ffb000]', border: 'border-[#ffb000]/40' },
  { label: '[HOST DETECTED!]', color: 'text-[#00ff66]', border: 'border-[#00ff66]/40' },
  { label: '[ANALYZING PACKETS]', color: 'text-[#ff3366]', border: 'border-[#ff3366]/40' },
];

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

  // Parse visualDescription into distinct tactical stages
  const stages = useMemo(() => {
    if (!mediaSpec.visualDescription) return [];
    const parts = mediaSpec.visualDescription
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length > 0 ? parts : [mediaSpec.visualDescription];
  }, [mediaSpec.visualDescription]);

  // Radar animation timer (every 600ms)
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % RADAR_FRAMES.length);
      setPacketCounter((prev) => prev + Math.floor(Math.random() * 28) + 8);
    }, 600);
    return () => clearInterval(interval);
  }, [isPaused]);

  // Stage highlighting timer
  useEffect(() => {
    if (stages.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % stages.length);
    }, 2400);
    return () => clearInterval(interval);
  }, [stages.length, isPaused]);

  const currentState = SCAN_STATES[frameIdx % SCAN_STATES.length];

  const handleTogglePause = () => {
    sound.playBeep(980, 0.03);
    setIsPaused((prev) => !prev);
  };

  const handleStepFrame = () => {
    sound.playBeep(1100, 0.03);
    setFrameIdx((prev) => (prev + 1) % RADAR_FRAMES.length);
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

      {/* Visual Reconstruction: Radar + Tactical Stage Graph */}
      <div className="space-y-2">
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

        {/* 2-Column Grid: Left ASCII Radar (col-span-1), Right Stages Chain (col-span-2) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Left Panel: Animated ASCII Radar & Telemetry */}
          <div className="md:col-span-1 p-3 rounded bg-black/90 border border-[#00e5ff]/30 flex flex-col justify-between space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#00e5ff]/20 pb-1.5">
              <span className="text-[10px] font-mono text-[#00e5ff] font-bold flex items-center gap-1">
                <Crosshair className="w-3 h-3 text-[#00e5ff] animate-spin" />
                ASCII RADAR 360°
              </span>
              <span className="text-[9px] font-mono text-gray-400">
                {isPaused ? '[PAUSED]' : '[LIVE]'}
              </span>
            </div>

            {/* Radar Scope */}
            <div className="flex flex-col items-center justify-center py-1">
              <pre className="font-mono text-xs text-[#00ff66] leading-none select-none text-center shadow-[0_0_10px_rgba(0,255,102,0.3)] bg-[#00170a] px-3 py-2 rounded border border-[#00ff66]/30">
                {RADAR_FRAMES[frameIdx]}
              </pre>
              <div className="text-[10px] font-mono text-center mt-2 space-y-0.5">
                <div className="text-gray-400 flex items-center justify-center gap-2">
                  <Activity className="w-3 h-3 text-[#00e5ff]" />
                  <span>PKT: <span className="text-[#00e5ff] font-bold">{packetCounter}</span>/s</span>
                </div>
                <div className="text-[9px] text-gray-500 font-mono">
                  CH: 2.412 GHz | SWEEP: 600ms
                </div>
              </div>
            </div>

            {/* Radar Controls */}
            <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleTogglePause}
                title={isPaused ? 'Возобновить сканирование' : 'Приостановить радар'}
                className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded bg-[#001f29] border border-[#00e5ff]/30 text-[#00e5ff] hover:bg-[#00e5ff]/20 text-[10px] font-mono cursor-pointer transition-colors"
              >
                {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                <span>{isPaused ? 'PLAY' : 'PAUSE'}</span>
              </button>
              <button
                type="button"
                onClick={handleStepFrame}
                title="Следующий кадр"
                className="px-2 py-1 rounded bg-black/60 border border-white/20 text-gray-300 hover:text-white hover:border-[#00ff66]/40 text-[10px] font-mono cursor-pointer transition-colors"
              >
                <SkipForward className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Right Panel: Interactive Tactical Node Chain (all segments in DOM!) */}
          <div className="md:col-span-2 p-3.5 rounded bg-black/80 border border-white/10 flex flex-col justify-between space-y-2 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#00e5ff]/5 rounded-bl-full pointer-events-none" />

            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 border-b border-white/10 pb-1.5">
              <span className="flex items-center gap-1.5 text-[#00e5ff] font-bold">
                <Terminal className="w-3 h-3" />
                ЦЕПОЧКА ТАКТИЧЕСКИХ ЭТАПОВ АТАКИ
              </span>
              <span>
                ЭТАП {stages.length > 0 ? activeStageIdx + 1 : 0} ИЗ {stages.length}
              </span>
            </div>

            {/* Tactical Stage Cards - CRITICAL: ALL TEXT SEGMENTS ALWAYS PRESENT IN DOM FOR VITEST */}
            <div className="space-y-2 relative z-10 py-1">
              {stages.map((stageText, idx) => {
                const isActive = idx === activeStageIdx;
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      sound.playBeep(1000, 0.02);
                      setActiveStageIdx(idx);
                    }}
                    className={`p-2.5 rounded text-xs transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#00170a] border-[#00ff66] text-[#caffd8] shadow-[0_0_12px_rgba(0,255,102,0.25)]'
                        : 'bg-black/50 border-white/10 text-gray-300 hover:border-[#00ff66]/30 hover:bg-[#00ff66]/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold">
                        {isActive ? (
                          <Activity className="w-3 h-3 text-[#00ff66] animate-pulse" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3 text-gray-500" />
                        )}
                        <span className={isActive ? 'text-[#00ff66]' : 'text-gray-400'}>
                          [STAGE {String(idx + 1).padStart(2, '0')}]
                        </span>
                      </div>
                      {isActive && (
                        <span className="text-[9px] font-mono bg-[#00ff66]/20 text-[#00ff66] px-1.5 py-0.5 rounded border border-[#00ff66]/40 uppercase font-bold tracking-wider animate-pulse">
                          ACTIVE FRAME
                        </span>
                      )}
                    </div>
                    <p className="font-sans leading-relaxed text-[11.5px]">
                      {stageText}
                      {isActive && <span className="inline-block w-1.5 h-3 bg-[#00ff66] ml-1 animate-pulse align-middle" />}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Bottom Progress Bar */}
            <div className="flex items-center gap-1 pt-1.5 border-t border-white/5">
              {stages.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                    idx === activeStageIdx
                      ? 'bg-[#00ff66] shadow-[0_0_6px_#00ff66]'
                      : idx < activeStageIdx
                      ? 'bg-[#00ff66]/40'
                      : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>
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
