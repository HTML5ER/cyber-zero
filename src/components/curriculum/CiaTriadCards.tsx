import React, { useState } from 'react';
import type { CiaTriadCard } from '../../types';
import { Shield, CheckCircle, Zap, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { sound } from '../../utils/soundEffects';

interface CiaTriadCardsProps {
  cards: CiaTriadCard[];
  callout?: string;
}

export const CiaTriadCards: React.FC<CiaTriadCardsProps> = ({ cards, callout }) => {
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
        badge: 'C'
      };
    }
    if (pillar.toLowerCase().includes('integrity')) {
      return {
        icon: CheckCircle,
        badge: 'I'
      };
    }
    return {
      icon: Zap,
      badge: 'A'
    };
  };

  return (
    <div className="space-y-3 my-4">
      {cards.map((card, idx) => {
        const config = getPillarConfig(card.pillar);
        const Icon = config.icon;
        const isExpanded = expandedIndices.includes(idx);

        return (
          <div
            key={idx}
            className={`border rounded-xl bg-[var(--bg-surface)] transition-colors overflow-hidden ${
              isExpanded
                ? 'border-[var(--border-strong)] border-l-2 border-l-[var(--accent)]'
                : 'border-[var(--border-subtle)]'
            }`}
          >
            {/* Header Accordion Button */}
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => togglePillar(idx)}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 h-6 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] flex items-center justify-center font-mono tabular-nums font-medium text-xs text-[var(--text-secondary)] shrink-0">
                  {config.badge}
                </span>
                <Icon className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                  {card.pillar}
                </span>
              </div>
              <span className="text-[var(--text-muted)] shrink-0">
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
                )}
              </span>
            </button>

            {/* Card Body */}
            {isExpanded && (
              <div className="px-4 pb-4 pt-3 border-t border-[var(--border-subtle)] space-y-3">
                {/* Meaning */}
                <div className="bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-1">
                  <span className="text-xs font-medium text-[var(--text-secondary)] block">
                    Смысл свойства
                  </span>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed font-sans">
                    {card.meaning}
                  </p>
                </div>

                {/* Defenses */}
                <div className="bg-[var(--bg-elevated)] p-3 rounded-lg border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-success)] space-y-1">
                  <span className="text-xs font-medium text-[var(--status-success)] block">
                    Защитные механизмы
                  </span>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed font-sans">
                    {card.defenses}
                  </p>
                </div>

                {/* Attacks */}
                <div className="bg-[var(--bg-elevated)] p-3 rounded-lg border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-danger)] space-y-1">
                  <span className="text-xs font-medium text-[var(--status-danger)] block">
                    Угрозы и векторы атак
                  </span>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed font-sans">
                    {card.attacks}
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Callout Golden Rule Banner */}
      {callout && (
        <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] rounded-xl flex items-start gap-3 mt-4">
          <AlertTriangle
            className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1"
            strokeWidth={1.5}
          />
          <div className="space-y-1">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Ключевое правило архитектора
            </span>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed font-sans">
              {callout}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
