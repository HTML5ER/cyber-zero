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
        color: 'text-[var(--accent)]',
        borderColor: 'border-[var(--accent)]/40',
        bgPill: 'bg-[var(--accent)]/10 text-[var(--accent)]',
        badge: 'C'
      };
    }
    if (pillar.toLowerCase().includes('integrity')) {
      return {
        icon: CheckCircle,
        color: 'text-[var(--status-info)]',
        borderColor: 'border-[var(--status-info)]/40',
        bgPill: 'bg-[var(--status-info)]/10 text-[var(--status-info)]',
        badge: 'I'
      };
    }
    return {
      icon: Zap,
      color: 'text-[var(--status-warn)]',
      borderColor: 'border-[var(--status-warn)]/40',
      bgPill: 'bg-[var(--status-warn)]/10 text-[var(--status-warn)]',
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
            className={`border rounded bg-[var(--bg-surface)] transition-all overflow-hidden ${config.borderColor}`}
          >
            {/* Header Accordion Button */}
            <button
              type="button"
              onClick={() => togglePillar(idx)}
              className="w-full min-h-[44px] flex items-center justify-between p-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <span className={`w-6 h-6 rounded flex items-center justify-center font-mono font-bold text-xs ${config.bgPill}`}>
                  {config.badge}
                </span>
                <span className={`text-xs sm:text-sm font-bold font-mono truncate ${config.color}`}>
                  {card.pillar}
                </span>
              </div>
              <div className="text-[var(--text-secondary)] flex-shrink-0">
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {/* Card Body */}
            {isExpanded && (
              <div className="p-3 pt-0 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
                {/* Meaning */}
                <div className="bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-secondary)] font-sans font-bold block mb-0.5 text-xs uppercase tracking-wider">
                    Смысл свойства:
                  </span>
                  <p className="text-[var(--text-primary)] leading-relaxed font-sans">{card.meaning}</p>
                </div>

                {/* Defenses */}
                <div className="bg-[var(--accent)]/10 p-2.5 rounded border border-[var(--accent)]/25">
                  <span className="text-[var(--accent)] font-sans font-bold block mb-0.5 text-xs uppercase tracking-wider">
                    Защитные механизмы (Defenses):
                  </span>
                  <p className="text-[var(--text-primary)] leading-relaxed font-sans">{card.defenses}</p>
                </div>

                {/* Attacks */}
                <div className="bg-[var(--status-danger)]/10 p-2.5 rounded border border-[var(--status-danger)]/25">
                  <span className="text-[var(--status-danger)] font-sans font-bold block mb-0.5 text-xs uppercase tracking-wider">
                    Угрозы и векторы атак (Attacks):
                  </span>
                  <p className="text-[var(--text-primary)] leading-relaxed font-sans">{card.attacks}</p>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Callout Golden Rule Banner */}
      {callout && (
        <div className="p-3 bg-[var(--bg-elevated)] border-l-2 border-[var(--accent)] rounded text-xs text-[var(--text-primary)] flex items-start gap-2.5 mt-4">
          <AlertTriangle className="w-4 h-4 text-[var(--accent)] flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed font-sans">
            <span className="font-bold text-[var(--accent)] block mb-0.5 uppercase tracking-wider text-xs">
              Ключевое правило архитектора:
            </span>
            {callout}
          </div>
        </div>
      )}
    </div>
  );
};
