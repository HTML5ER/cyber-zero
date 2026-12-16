import React, { useState } from 'react';
import type { IncidentTriageInteractive } from '../../types';
import { sound } from '../../utils/soundEffects';
import { Shield, CheckCircle, Zap, ShieldAlert, CheckCircle2, XCircle, ArrowRight, Award, RotateCcw, AlertTriangle } from 'lucide-react';

interface IncidentTriageLabProps {
  interactive: IncidentTriageInteractive;
  onComplete: () => void;
  onZeroReact?: (emotion: 'grinning' | 'angry' | 'talking', comment: string) => void;
}

export const IncidentTriageLab: React.FC<IncidentTriageLabProps> = ({
  interactive,
  onComplete,
  onZeroReact
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedPillar, setSelectedPillar] = useState<'Confidentiality' | 'Integrity' | 'Availability' | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const currentIncident = interactive.incidents[currentIdx];
  const isAnswered = selectedPillar !== null;
  const isCorrect = selectedPillar === currentIncident?.violatedPillar;

  const handleSelectPillar = (pillar: 'Confidentiality' | 'Integrity' | 'Availability') => {
    if (isAnswered) return;
    setSelectedPillar(pillar);

    const correct = pillar === currentIncident.violatedPillar;
    if (correct) {
      sound.playSuccess();
      setScore((s) => s + 1);
      onZeroReact?.(
        'grinning',
        `Точно! В этом инциденте пострадала именно ${pillar}.`
      );
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Ошибка! Здесь пострадала ${currentIncident.violatedPillar}, а не ${pillar}. Читай золотое правило!`
      );
    }
  };

  const handleNext = () => {
    sound.playBeep(1100, 0.04);
    if (currentIdx + 1 < interactive.incidents.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedPillar(null);
    } else {
      setIsFinished(true);
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playBeep(900, 0.04);
    setCurrentIdx(0);
    setSelectedPillar(null);
    setScore(0);
    setIsFinished(false);
  };

  const pillarsList: Array<{
    key: 'Confidentiality' | 'Integrity' | 'Availability';
    label: string;
    sublabel: string;
    icon: typeof Shield;
    color: string;
    borderColor: string;
  }> = [
    {
      key: 'Confidentiality',
      label: 'Конфиденциальность',
      sublabel: 'Confidentiality (C)',
      icon: Shield,
      color: 'text-[var(--accent)]',
      borderColor: 'border-[var(--border-strong)]'
    },
    {
      key: 'Integrity',
      label: 'Целостность',
      sublabel: 'Integrity (I)',
      icon: CheckCircle,
      color: 'text-[var(--status-info)]',
      borderColor: 'border-[var(--status-info)]/40'
    },
    {
      key: 'Availability',
      label: 'Доступность',
      sublabel: 'Availability (A)',
      icon: Zap,
      color: 'text-[var(--status-warn)]',
      borderColor: 'border-[var(--status-warn)]/40'
    }
  ];

  if (isFinished) {
    const percentage = Math.round((score / interactive.incidents.length) * 100);
    const passed = percentage >= 50;

    return (
      <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-4 text-center">
        <div className={`w-12 h-12 mx-auto rounded ${passed ? 'bg-[var(--accent)]/10 border-[var(--accent)] text-[var(--accent)]' : 'bg-[var(--status-danger)]/10 border-[var(--status-danger)] text-[var(--status-danger)]'} border flex items-center justify-center`}>
          {passed ? <Award className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
        </div>
        <div>
          <h3 className="text-base font-bold font-sans text-[var(--text-primary)] uppercase tracking-wider">
            {passed ? 'ТРИАЖ ИНЦИДЕНТОВ ЗАВЕРШЁН' : 'ТРИАЖ НЕ СДАН (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs font-sans text-[var(--text-secondary)] mt-1">
            Правильно определено: <span className={`font-mono font-bold ${passed ? 'text-[var(--accent)]' : 'text-[var(--status-danger)]'}`}>{score}</span> из <span className="font-mono">{interactive.incidents.length}</span> (<span className="font-mono">{percentage}%</span>)
          </p>
        </div>

        <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded text-xs font-sans text-[var(--text-primary)]">
          {passed ? (
            <p>
              {percentage === 100
                ? 'Идеальная классификация! Ты мыслишь как настоящий архитектор безопасности и безошибочно сопоставляешь инцидент с нужной гранью триады CIA.'
                : 'Триада CIA — фундамент любого защитного анализа. Закрепи разбор недостающих защитных контролей перед финальным экзаменом!'}
            </p>
          ) : (
            <p className="text-[var(--status-danger)]">
              Порог не пройден (требуется минимум 50%). Для перехода дальше повторите разбор инцидентов и правильно сопоставьте нарушенные грани CIA. Доступ заблокирован.
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className={`${passed ? 'flex-1' : 'w-full'} min-h-[44px] py-2.5 px-3 rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-bold hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ПОВТОРИТЬ
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold hover:bg-[var(--accent-bright)] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_10px_rgba(var(--accent-rgb),0.3)]"
            >
              ПРОДОЛЖИТЬ
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[var(--accent)]" />
          <span className="text-xs font-mono font-bold text-[var(--accent)]">
            {interactive.title}
          </span>
        </div>
        <span className="text-xs font-mono bg-[var(--accent)]/10 text-[var(--accent)] px-2 py-0.5 rounded border border-[var(--border-strong)]">
          ИНЦИДЕНТ {currentIdx + 1} ИЗ {interactive.incidents.length}
        </span>
      </div>

      {/* Incident Box */}
      <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-3.5 rounded space-y-2">
        <span className="text-xs font-bold text-[var(--text-primary)] font-mono block">
          {currentIncident.title}
        </span>
        <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed font-sans">
          {currentIncident.description}
        </p>
      </div>

      <div className="text-xs font-sans text-[var(--text-secondary)]">
        Какое свойство триады CIA нарушено в этом инциденте в первую очередь?
      </div>

      {/* 3 Pillar Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {pillarsList.map((p) => {
          const Icon = p.icon;
          const isSelected = selectedPillar === p.key;
          const isTarget = currentIncident.violatedPillar === p.key;

          let btnStyle = 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--accent)]/10';

          if (isAnswered) {
            if (isTarget) {
              btnStyle = 'bg-[var(--accent)]/20 border-[var(--accent)] text-[var(--accent)] font-bold shadow-[0_0_10px_rgba(var(--accent-rgb),0.2)]';
            } else if (isSelected) {
              btnStyle = 'bg-[var(--status-danger)]/20 border-[var(--status-danger)] text-[var(--status-danger)] font-bold';
            } else {
              btnStyle = 'opacity-40 border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed';
            }
          }

          return (
            <button
              key={p.key}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectPillar(p.key)}
              className={`p-3 rounded border text-left flex flex-col justify-between transition-all cursor-pointer min-h-[52px] ${btnStyle}`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="text-xs font-bold font-sans">{p.label}</span>
                <Icon className="w-4 h-4 flex-shrink-0" />
              </div>
              <span className="text-xs text-[var(--text-secondary)] font-mono">{p.sublabel}</span>
            </button>
          );
        })}
      </div>

      {/* Analysis & Missing Control Reveal */}
      {isAnswered && (
        <div
          className={`p-3 rounded border text-xs leading-relaxed space-y-2 transition-all ${
            isCorrect
              ? 'bg-[var(--accent)]/10 border-[var(--border-strong)] text-[var(--text-primary)]'
              : 'bg-[var(--status-danger)]/10 border-[var(--status-danger)]/40 text-[var(--text-primary)]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-sans font-bold uppercase tracking-wider text-xs">
            {isCorrect ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="text-[var(--accent)]">ВЕРНО: Нарушена {currentIncident.violatedPillar}</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-[var(--status-danger)]" />
                <span className="text-[var(--status-danger)]">ОШИБКА: Нарушена {currentIncident.violatedPillar}</span>
              </>
            )}
          </div>

          {/* Missing Control Breakdown */}
          <div className="bg-[var(--bg-terminal)] p-2.5 rounded border border-[var(--border-subtle)] mt-1">
            <span className="text-xs font-sans font-bold text-[var(--text-secondary)] block mb-1 uppercase tracking-wider">
              Недостающий защитный контроль (Missing Control):
            </span>
            <p className="font-sans text-xs text-[var(--text-primary)] leading-relaxed">
              {currentIncident.missingControl}
            </p>
          </div>
        </div>
      )}

      {/* Next Button */}
      {isAnswered && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleNext}
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-4 py-2.5 rounded text-xs hover:bg-[var(--accent-bright)] transition-all cursor-pointer shadow-[0_0_12px_rgba(var(--accent-rgb),0.3)]"
          >
            {currentIdx + 1 < interactive.incidents.length ? 'СЛЕДУЮЩИЙ ИНЦИДЕНТ →' : 'ИТОГИ ТРИАЖА →'}
          </button>
        </div>
      )}
    </div>
  );
};
