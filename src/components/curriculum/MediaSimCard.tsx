import React from 'react';
import type { MediaSpec } from '../../types';
import { Radio, ArrowRight, ArrowLeft, Volume2, Cpu } from 'lucide-react';
import { sound } from '../../utils/soundEffects';

interface MediaSimCardProps {
  mediaSpec: MediaSpec;
  lessonTitle: string;
  onNext: () => void;
  onPrev: () => void;
  nextLabel?: string;
}

export const MediaSimCard: React.FC<MediaSimCardProps> = ({
  mediaSpec,
  lessonTitle,
  onNext,
  onPrev,
  nextLabel = 'ПЕРЕЙТИ К ПРАКТИКУМУ'
}) => {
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

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <span className="text-[10px] font-mono bg-[#00ff66]/10 text-[#00ff66] px-2.5 py-1 rounded border border-[#00ff66]/30 font-bold tracking-wider">
            ⏱ {mediaSpec.durationSec} SEC SIM
          </span>
        </div>
      </div>

      {/* Visual Simulation Radar / Interception Log */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-gray-400">
          <Cpu className="w-3.5 h-3.5 text-[#00e5ff]" />
          <span>ВИЗУАЛЬНАЯ РЕКОНСТРУКЦИЯ ИНЦИДЕНТА:</span>
        </div>

        <div className="p-3.5 rounded bg-black/80 border border-white/10 font-sans text-xs text-gray-200 leading-relaxed relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-[#00e5ff]/5 rounded-bl-full pointer-events-none" />
          <p className="relative z-10">{mediaSpec.visualDescription}</p>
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
