import React, { useState } from 'react';
import type { CiaTriadCard } from '../../types';
import { Shield, CheckCircle, Zap, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { sound } from '../../utils/soundEffects';

interface CiaTriadCardsProps {
  cards: CiaTriadCard[];
  callout?: string;
}

export const CiaTriadCards: React.FC<CiaTriadCardsProps> = ({ cards, callout }) => {
  // Allow toggling open/collapsed for compact mobile reading, default all open or first open
  const [expandedIndices, setExpandedIndices] = useState<number[]>([0, 1, 2]);

  const togglePillar = (idx: number) => {
    sound.playKeyClick();
    setExpandedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const getPillarConfig = (pillar: string) => {
    if (pillar.toLowerCase().includes('confidentiality')) {
      return {
        icon: Shield,
        color: 'text-[#00ff66]',
        borderColor: 'border-[#00ff66]/40',
        bgPill: 'bg-[#00ff66]/10 text-[#00ff66]',
        badge: 'C'
      };
    }
    if (pillar.toLowerCase().includes('integrity')) {
      return {
        icon: CheckCircle,
        color: 'text-[#00e5ff]',
        borderColor: 'border-[#00e5ff]/40',
        bgPill: 'bg-[#00e5ff]/10 text-[#00e5ff]',
        badge: 'I'
      };
    }
    return {
      icon: Zap,
      color: 'text-[#ffb000]',
      borderColor: 'border-[#ffb000]/40',
      bgPill: 'bg-[#ffb000]/10 text-[#ffb000]',
      badge: 'A'
    };
  };

  return (
    <div className="space-y-3 my-3">
      {cards.map((card, idx) => {
        const config = getPillarConfig(card.pillar);
        const isExpanded = expandedIndices.includes(idx);

        return (
          <div
            key={idx}
            className={`border rounded bg-[#020904] transition-all overflow-hidden ${config.borderColor}`}
          >
            {/* Header Accordion Button */}
            <button
              type="button"
              onClick={() => togglePillar(idx)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <span className={`w-6 h-6 rounded flex items-center justify-center font-mono font-bold text-xs ${config.bgPill}`}>
                  {config.badge}
                </span>
                <span className={`text-xs sm:text-sm font-bold font-mono truncate ${config.color}`}>
                  {card.pillar}
                </span>
              </div>
              <div className="text-gray-400 flex-shrink-0">
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {/* Card Body */}
            {isExpanded && (
              <div className="p-3 pt-0 border-t border-white/[0.06] space-y-2.5 text-xs">
                {/* Meaning */}
                <div className="bg-black/60 p-2.5 rounded border border-white/[0.05]">
                  <span className="text-gray-400 font-bold block mb-0.5 text-[11px] uppercase tracking-wider">
                    Смысл свойства:
                  </span>
                  <p className="text-gray-200 leading-relaxed font-sans">{card.meaning}</p>
                </div>

                {/* Defenses */}
                <div className="bg-[#001408] p-2.5 rounded border border-[#00ff66]/20">
                  <span className="text-[#00ff66] font-bold block mb-0.5 text-[11px] uppercase tracking-wider">
                    Защитные механизмы (Defenses):
                  </span>
                  <p className="text-[#caffd8] leading-relaxed font-sans">{card.defenses}</p>
                </div>

                {/* Attacks */}
                <div className="bg-[#190505] p-2.5 rounded border border-[#ff3366]/20">
                  <span className="text-[#ff3366] font-bold block mb-0.5 text-[11px] uppercase tracking-wider">
                    Угрозы и векторы атак (Attacks):
                  </span>
                  <p className="text-[#ffd0d8] leading-relaxed font-sans">{card.attacks}</p>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Callout Golden Rule Banner */}
      {callout && (
        <div className="p-3 bg-gradient-to-r from-[#00ff66]/10 to-transparent border-l-2 border-[#00ff66] rounded-r text-xs text-[#caffd8] flex items-start gap-2.5 mt-4">
          <AlertTriangle className="w-4 h-4 text-[#00ff66] flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed font-sans">
            <span className="font-bold text-[#00ff66] block mb-0.5 uppercase tracking-wider text-[11px]">
              Ключевое правило архитектора:
            </span>
            {callout}
          </div>
        </div>
      )}
    </div>
  );
};
