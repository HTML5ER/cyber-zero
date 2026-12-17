import React, { useState } from 'react';
import type { IncidentTriageInteractive } from '../../types';
import { sound } from '../../utils/soundEffects';
import {
  Shield,
  CheckCircle,
  Zap,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Award,
  RotateCcw,
  AlertTriangle
} from 'lucide-react';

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
  const [selectedPillar, setSelectedPillar] = useState<
    'Confidentiality' | 'Integrity' | 'Availability' | null
  >(null);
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
      onZeroReact?.('grinning', `Верно. В этом инциденте в первую очередь нарушена ${pillar}.`);
    } else {
      sound.playError();
      onZeroReact?.(
        'angry',
        `Неточно. Здесь нарушена ${currentIncident.violatedPillar}, а не ${pillar}.`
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
  }> = [
    {
      key: 'Confidentiality',
      label: 'Конфиденциальность',
      sublabel: 'Confidentiality (C)',
      icon: Shield
    },
    {
      key: 'Integrity',
      label: 'Целостность',
      sublabel: 'Integrity (I)',
      icon: CheckCircle
    },
    {
      key: 'Availability',
      label: 'Доступность',
      sublabel: 'Availability (A)',
      icon: Zap
    }
  ];

  if (isFinished) {
    const percentage = Math.round((score / interactive.incidents.length) * 100);
    const passed = percentage >= 50;

    return (
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-4 text-center">
        <div
          className={`w-12 h-12 mx-auto rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center ${
            passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
          }`}
        >
          {passed ? (
            <Award className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
          )}
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {passed ? 'Триаж инцидентов завершён' : 'Триаж не сдан (менее 50%)'}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Правильно определено:{' '}
            <span
              className={`font-mono tabular-nums font-medium ${
                passed ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
              }`}
            >
              {score}
            </span>{' '}
            из <span className="font-mono tabular-nums">{interactive.incidents.length}</span> (
            <span className="font-mono tabular-nums">{percentage}%</span>)
          </p>
        </div>

        <div
          className={`p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl text-xs sm:text-sm leading-relaxed ${
            passed
              ? 'text-[var(--text-primary)]'
              : 'border-l-2 border-l-[var(--status-danger)] text-[var(--status-danger)]'
          }`}
        >
          {passed ? (
            <p>
              {percentage === 100
                ? 'Точная классификация: каждый инцидент верно сопоставлен со свойством триады CIA.'
                : 'Триада CIA — основа защитного анализа. Закрепите разбор недостающих защитных контролей перед экзаменом.'}
            </p>
          ) : (
            <p>
              Порог не пройден (требуется минимум 50%). Для перехода дальше повторите разбор инцидентов и правильно сопоставьте нарушенные грани CIA. Доступ заблокирован.
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className={`${
              passed
                ? 'flex-1 bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                : 'w-full bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white'
            } min-h-[44px] py-2 px-4 rounded-lg text-sm font-medium transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
            Повторить
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[44px] py-2 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white text-sm font-medium transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              Продолжить
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 rounded-2xl space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          <span className="text-sm font-medium text-[var(--text-primary)] truncate">
            {interactive.title}
          </span>
        </div>
        <span className="text-xs font-mono tabular-nums bg-[var(--bg-terminal)] text-[var(--text-secondary)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
          Инцидент {currentIdx + 1} из {interactive.incidents.length}
        </span>
      </div>

      {/* Incident Box */}
      <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-4 rounded-xl space-y-2">
        <span className="text-sm font-medium text-[var(--text-primary)] block">
          {currentIncident.title}
        </span>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {currentIncident.description}
        </p>
      </div>

      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
        Какое свойство триады CIA нарушено в этом инциденте в первую очередь?
      </p>

      {/* 3 Pillar Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {pillarsList.map((p) => {
          const Icon = p.icon;
          const isSelected = selectedPillar === p.key;
          const isTarget = currentIncident.violatedPillar === p.key;

          let btnStyle =
            'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] cursor-pointer';
          let iconClass = 'text-[var(--text-muted)]';

          if (isAnswered) {
            if (isTarget) {
              btnStyle =
                'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] text-[var(--text-primary)]';
              iconClass = 'text-[var(--status-success)]';
            } else if (isSelected) {
              btnStyle =
                'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-danger)] text-[var(--text-primary)]';
              iconClass = 'text-[var(--status-danger)]';
            } else {
              btnStyle =
                'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50 cursor-not-allowed';
            }
          }

          return (
            <button
              key={p.key}
              type="button"
              disabled={isAnswered}
              onClick={() => handleSelectPillar(p.key)}
              className={`p-3 rounded-lg border text-left flex flex-col justify-between gap-2 transition-colors active:scale-[0.98] min-h-[56px] ${btnStyle}`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-sm font-medium">{p.label}</span>
                <Icon className={`w-4 h-4 shrink-0 ${iconClass}`} strokeWidth={1.5} />
              </div>
              <span className="text-xs text-[var(--text-secondary)] font-mono">{p.sublabel}</span>
            </button>
          );
        })}
      </div>

      {/* Analysis & Missing Control Reveal */}
      {isAnswered && (
        <div
          className={`p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 space-y-3 ${
            isCorrect
              ? 'border-l-[var(--status-success)]'
              : 'border-l-[var(--status-danger)]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            {isCorrect ? (
              <>
                <CheckCircle2
                  className="w-4 h-4 text-[var(--status-success)] shrink-0"
                  strokeWidth={1.5}
                />
                <span className="text-[var(--status-success)]">
                  Верно: нарушена {currentIncident.violatedPillar}
                </span>
              </>
            ) : (
              <>
                <XCircle
                  className="w-4 h-4 text-[var(--status-danger)] shrink-0"
                  strokeWidth={1.5}
                />
                <span className="text-[var(--status-danger)]">
                  Ошибка: нарушена {currentIncident.violatedPillar}
                </span>
              </>
            )}
          </div>

          {/* Missing Control Breakdown */}
          <div className="bg-[var(--bg-terminal)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-1">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Недостающий защитный контроль
            </span>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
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
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors active:scale-[0.98] cursor-pointer"
          >
            <span>
              {currentIdx + 1 < interactive.incidents.length
                ? 'Следующий инцидент'
                : 'Итоги триажа'}
            </span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
};
