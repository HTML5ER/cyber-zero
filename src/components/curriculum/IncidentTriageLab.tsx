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
      color: 'text-[#00ff66]',
      borderColor: 'border-[#00ff66]/40'
    },
    {
      key: 'Integrity',
      label: 'Целостность',
      sublabel: 'Integrity (I)',
      icon: CheckCircle,
      color: 'text-[#00e5ff]',
      borderColor: 'border-[#00e5ff]/40'
    },
    {
      key: 'Availability',
      label: 'Доступность',
      sublabel: 'Availability (A)',
      icon: Zap,
      color: 'text-[#ffb000]',
      borderColor: 'border-[#ffb000]/40'
    }
  ];

  if (isFinished) {
    const percentage = Math.round((score / interactive.incidents.length) * 100);
    const passed = percentage >= 50;

    return (
      <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 rounded-lg space-y-4 text-center">
        <div className={`w-12 h-12 mx-auto rounded-full ${passed ? 'bg-[#00ff66]/10 border-[#00ff66] text-[#00ff66]' : 'bg-red-950/60 border-red-600 text-red-500'} border flex items-center justify-center`}>
          {passed ? <Award className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
        </div>
        <div>
          <h3 className="text-base font-bold text-[#caffd8] uppercase tracking-wider">
            {passed ? 'ТРИАЖ ИНЦИДЕНТОВ ЗАВЕРШЁН' : 'ТРИАЖ НЕ СДАН (МЕНЕЕ 50%)'}
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Правильно определено: <span className={`font-bold ${passed ? 'text-[#00ff66]' : 'text-red-400'}`}>{score}</span> из {interactive.incidents.length} ({percentage}%)
          </p>
        </div>

        <div className="p-3 bg-black/60 border border-[#00ff66]/20 rounded text-xs text-[#caffd8]">
          {passed ? (
            <p>
              {percentage === 100
                ? 'Идеальная классификация! Ты мыслишь как настоящий архитектор безопасности и безошибочно сопоставляешь инцидент с нужной гранью триады CIA.'
                : 'Триада CIA — фундамент любого защитного анализа. Закрепи разбор недостающих защитных контролей перед финальным экзаменом!'}
            </p>
          ) : (
            <p className="text-red-300">
              Порог не пройден (требуется минимум 50%). Для перехода дальше повторите разбор инцидентов и правильно сопоставьте нарушенные грани CIA. Доступ заблокирован.
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className={`${passed ? 'flex-1' : 'w-full'} min-h-[44px] py-2.5 px-3 rounded border border-gray-700 text-gray-300 text-xs font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ПОВТОРИТЬ
          </button>
          {passed && (
            <button
              type="button"
              onClick={onComplete}
              className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[#00ff66] text-black text-xs font-bold hover:bg-[#caffd8] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.3)]"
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
    <div className="border border-[#00ff66]/40 bg-[#020a04] p-4 rounded-lg space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#00ff66]/20 pb-2.5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#00ff66]" />
          <span className="text-xs font-mono font-bold text-[#00ff66]">
            {interactive.title}
          </span>
        </div>
        <span className="text-[11px] font-mono bg-[#00ff66]/10 text-[#00ff66] px-2 py-0.5 rounded border border-[#00ff66]/30">
          ИНЦИДЕНТ {currentIdx + 1} ИЗ {interactive.incidents.length}
        </span>
      </div>

      {/* Incident Box */}
      <div className="bg-black/70 border border-white/[0.08] p-3.5 rounded space-y-2">
        <span className="text-xs font-bold text-[#caffd8] font-mono block">
          {currentIncident.title}
        </span>
        <p className="text-xs sm:text-sm text-gray-300 leading-relaxed font-sans">
          {currentIncident.description}
        </p>
      </div>

      <div className="text-[11px] font-mono text-gray-400">
        Какое свойство триады CIA нарушено в этом инциденте в первую очередь?
      </div>

      {/* 3 Pillar Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {pillarsList.map((p) => {
          const Icon = p.icon;
          const isSelected = selectedPillar === p.key;
          const isTarget = currentIncident.violatedPillar === p.key;

          let btnStyle = 'bg-[#031508] border-white/10 text-gray-200 hover:border-[#00ff66]/50 hover:bg-[#00ff66]/5';

          if (isAnswered) {
            if (isTarget) {
              btnStyle = 'bg-[#00ff66]/20 border-[#00ff66] text-[#00ff66] font-bold shadow-[0_0_10px_rgba(0,255,102,0.2)]';
            } else if (isSelected) {
              btnStyle = 'bg-[#ff3366]/20 border-[#ff3366] text-[#ff3366] font-bold';
            } else {
              btnStyle = 'opacity-40 border-gray-800 text-gray-500 cursor-not-allowed';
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
                <span className="text-xs font-bold font-mono">{p.label}</span>
                <Icon className="w-4 h-4 flex-shrink-0" />
              </div>
              <span className="text-[10px] text-gray-400 font-mono">{p.sublabel}</span>
            </button>
          );
        })}
      </div>

      {/* Analysis & Missing Control Reveal */}
      {isAnswered && (
        <div
          className={`p-3 rounded border text-xs leading-relaxed space-y-2 transition-all ${
            isCorrect
              ? 'bg-[#00ff66]/10 border-[#00ff66]/40 text-[#caffd8]'
              : 'bg-[#ff3366]/10 border-[#ff3366]/40 text-[#ffd0d8]'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
            {isCorrect ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00ff66]" />
                <span className="text-[#00ff66]">ВЕРНО: Нарушена {currentIncident.violatedPillar}</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-[#ff3366]" />
                <span className="text-[#ff3366]">ОШИБКА: Нарушена {currentIncident.violatedPillar}</span>
              </>
            )}
          </div>

          {/* Missing Control Breakdown */}
          <div className="bg-black/60 p-2.5 rounded border border-white/10 mt-1">
            <span className="text-[11px] font-bold text-gray-300 block mb-1 uppercase tracking-wider">
              Недостающий защитный контроль (Missing Control):
            </span>
            <p className="font-sans text-xs text-gray-200 leading-relaxed">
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
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#00ff66] text-black font-bold px-4 py-2.5 rounded text-xs hover:bg-[#caffd8] transition-all cursor-pointer shadow-[0_0_12px_rgba(0,255,102,0.3)]"
          >
            {currentIdx + 1 < interactive.incidents.length ? 'СЛЕДУЮЩИЙ ИНЦИДЕНТ →' : 'ИТОГИ ТРИАЖА →'}
          </button>
        </div>
      )}
    </div>
  );
};
