import React, { useRef, useState } from 'react';
import { useGame } from '../context/useGame';
import { isSec1Completed, SPECIALIZATION_TRACKS } from '../data/curriculumRegistry';
import { computeUserRank, getNextRankProgress, RANKS_REGISTRY } from '../data/rankRegistry';
import { TrackSelectorCard } from './TrackSelectorCard';
import { HuginnAvatar } from './HuginnAvatar';
import {
  getHuginnTier,
  getHuginnTierInfo,
  HUGINN_EVOLUTION_TIERS,
  HUGINN_FEED_QUOTES,
  HUGINN_POKE_QUOTES,
  resolveHuginnContext,
  type HuginnEmotion
} from '../data/huginnDialogues';
import { sound } from '../utils/soundEffects';
import { SKULL_ART } from '../utils/asciiArt';
import { copyToClipboard } from '../utils/clipboard';
import { collectTmaDiagnostics, formatAnonymousFieldReport } from '../utils/tmaDiagnostics';
import {
  Shield,
  Award,
  Flame,
  Trophy,
  CheckCircle2,
  Target,
  Lock,
  Crosshair,
  ShieldAlert,
  Swords,
  AlertTriangle,
  Cpu,
  Activity,
  ChevronDown,
  ChevronUp,
  Copy,
  Check
} from 'lucide-react';

const BADGES = [
  { id: 'badge_first_boot', name: 'FIRST BOOT', desc: 'Первая успешная инициализация кибердеки' },
  { id: 'badge_suid_hunter', name: 'SUID HUNTER', desc: 'Обнаружение скрытого бинарника с правами root' },
  { id: 'badge_stuxnet', name: 'AIR-GAP BREAKER', desc: 'Расследование инцидента червя Stuxnet' },
  { id: 'badge_speedrunner', name: 'FAST FINGERS', desc: 'Успешная сборка команд в CLI Blitz' },
  { id: 'badge_report_lead', name: 'FORENSIC LEAD', desc: 'Защита официального отчета об инциденте' }
];

const SIMULATED_LEADERBOARD = [
  { rank: 1, name: 'zero_cool', xp: 2450, tier: 'Core Root' },
  { rank: 2, name: 'acid_burn', xp: 1980, tier: 'Core Root' },
  { rank: 3, name: 'cereal_killer', xp: 1620, tier: 'Core Root' },
  { rank: 4, name: 'lord_nikon', xp: 1410, tier: 'Gateway' },
  { rank: 5, name: 'crash_override', xp: 1250, tier: 'Gateway' }
];

export const ProfileView: React.FC = () => {
  const { user, setSelectedTrack } = useGame();
  const selectedTrack = user.selectedTrack ?? 'core';
  const isSec1Done = isSec1Completed(user.completedNodes);

  const currentRank = computeUserRank(user);
  const nextProgress = getNextRankProgress(user);
  const nextRank = nextProgress.nextRank;
  const rankIndex = Math.max(0, RANKS_REGISTRY.findIndex((r) => r.id === currentRank.id));
  const userLeaderboardPosition = SIMULATED_LEADERBOARD.filter((p) => p.xp > user.xp).length + 1;

  const hasEarnedCompetencies = currentRank.level > 0 || user.completedNodes.length > 0;
  const isLowHp = user.lives <= 2;

  const currentHuginnTier = getHuginnTier(user.rank);
  const currentHuginnTierInfo = getHuginnTierInfo(user.rank);
  const profileHuginnContext = resolveHuginnContext({
    lives: user.lives,
    maxLives: user.maxLives,
    streak: user.streak,
    rank: user.rank,
    selectedTrack,
    screen: 'profile',
    completedCount: user.completedNodes.length
  });

  const [pokeCount, setPokeCount] = useState(0);
  const [feedCount, setFeedCount] = useState(0);
  const [huginnReaction, setHuginnReaction] = useState<{ emotion: HuginnEmotion; quote: string } | null>(null);
  const lastPokeAtRef = useRef<number>(0);

  const [diagOpen, setDiagOpen] = useState(false);
  const [reportCopied, setReportCopied] = useState(false);
  const diagSnapshot = collectTmaDiagnostics(user);

  const handleCopyDiagReport = async () => {
    const payload = formatAnonymousFieldReport(diagSnapshot);
    const ok = await copyToClipboard(payload);
    if (ok) {
      setReportCopied(true);
      setTimeout(() => setReportCopied(false), 2500);
    }
  };

  const huginnEmotion: HuginnEmotion = huginnReaction?.emotion ?? profileHuginnContext.emotion;
  const huginnQuote = huginnReaction?.quote ?? profileHuginnContext.quotes[0];

  const handlePokeHuginn = () => {
    const now = Date.now();
    const nextCount = now - lastPokeAtRef.current <= 3000 ? pokeCount + 1 : 1;
    lastPokeAtRef.current = now;
    setPokeCount(nextCount);

    if (nextCount >= 5) {
      sound.playBeep(420, 0.06);
      const quote = HUGINN_POKE_QUOTES[(nextCount - 5) % HUGINN_POKE_QUOTES.length];
      setHuginnReaction({
        emotion: nextCount % 2 === 1 ? 'angry' : 'glitch',
        quote
      });
      return;
    }

    sound.playBeep(880, 0.03);
    setHuginnReaction({
      emotion: 'talking',
      quote: profileHuginnContext.quotes[nextCount % profileHuginnContext.quotes.length]
    });
  };

  const handleFeedHuginn = () => {
    sound.playBeep(1180, 0.06);
    const quote = HUGINN_FEED_QUOTES[feedCount % HUGINN_FEED_QUOTES.length];
    setFeedCount((prev) => prev + 1);
    setPokeCount(0);
    setHuginnReaction({
      emotion: 'proud',
      quote
    });
  };

  return (
    <div className="space-y-6 pb-20 max-w-3xl mx-auto">
      {/* Hacker Dossier Card */}
      <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded flex items-center justify-center p-1 text-[var(--accent)] flex-shrink-0">
              <pre className="text-[7px] leading-tight select-none font-mono">
                {SKULL_ART}
              </pre>
            </div>
            <div>
              <div className="text-xs font-mono text-[var(--text-secondary)]">ЛИЧНОЕ ДЕЛО ОПЕРАТОРА //</div>
              <h2 className="font-sans text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {user.username}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]">
                  L{currentRank.level} // {currentRank.titleRu}
                </span>
                <span className="text-xs text-[var(--text-secondary)] font-sans">
                  ({currentRank.titleEn})
                </span>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between text-xs font-mono gap-1">
            <span className="text-[var(--accent)] font-bold text-sm">{user.xp} XP ВСЕГО</span>
            <span className="text-[var(--status-warn)] flex items-center gap-1 font-bold">
              <Flame className="w-3.5 h-3.5" /> {user.streak} ДН. СТРЕЙК
            </span>
          </div>
        </div>

        {/* Qualification Description & Competencies */}
        <div className="space-y-2.5">
          <p className="text-sm text-[var(--text-secondary)] font-sans leading-relaxed">
            {currentRank.description}
          </p>

          <div>
            <div className="text-xs font-mono text-[var(--text-secondary)] uppercase tracking-wider mb-1.5 font-bold">
              {hasEarnedCompetencies
                ? 'ПОДТВЕРЖДЕННЫЕ КОМПЕТЕНЦИИ:'
                : 'БАЗОВЫЕ / ЦЕЛЕВЫЕ КОМПЕТЕНЦИИ (ТРЕБУЕТСЯ ПРАКТИКА):'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {currentRank.competencies.map((comp) => (
                <span
                  key={comp}
                  className={`text-xs font-mono px-2.5 py-1 rounded border flex items-center gap-1.5 ${
                    hasEarnedCompetencies
                      ? 'bg-[var(--bg-terminal)] border-[var(--border-strong)] text-[var(--accent)]'
                      : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {hasEarnedCompetencies ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-success)] flex-shrink-0" />
                  ) : (
                    <Target className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
                  )}
                  <span>{comp}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Next Rank Qualification Checklist */}
        {nextRank ? (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--status-warn)]" />
                АТТЕСТАЦИЯ НА РАНГ L{nextRank.level}: {nextRank.titleRu.toUpperCase()}
              </span>
              <span className="text-[var(--accent)] font-bold">
                {nextProgress.overallPercentage}%
              </span>
            </div>

            <div className="w-full bg-[var(--bg-terminal)] border border-[var(--border-subtle)] h-2.5 rounded overflow-hidden">
              <div
                className="bg-[var(--accent)] h-full transition-all duration-300"
                style={{ width: `${nextProgress.overallPercentage}%` }}
              />
            </div>

            <div className="space-y-1.5 pt-1">
              {nextProgress.checklist.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between text-xs p-2.5 rounded border transition-colors ${
                    item.completed
                      ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--accent)]'
                      : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <span className={`shrink-0 whitespace-nowrap font-mono font-bold ${item.completed ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                      {item.completed ? '[OK]' : '[ ]'}
                    </span>
                    <span className={`font-sans text-xs truncate ${item.completed ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                      {item.label}
                    </span>
                  </div>
                  <span className={`text-xs font-mono flex-shrink-0 ${item.completed ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'}`}>
                    {item.currentValue} / {item.targetValue}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="pt-3 border-t border-[var(--border-subtle)] text-center text-xs font-mono text-[var(--status-info)] font-bold py-2.5 bg-[var(--status-info)]/10 rounded border border-[var(--status-info)]/30 flex items-center justify-center gap-2">
            <Award className="w-4 h-4" />
            <span>ПРИСВОЕН ВЫСШИЙ КВАЛИФИКАЦИОННЫЙ РАНГ В СИСТЕМЕ CYBER//ZERO</span>
          </div>
        )}

        {/* Operational Stats Grid — Calm Cohesive Styling */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center font-mono">
          <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded">
            <span className="text-[var(--text-secondary)] block text-xs mb-1">УЗЛОВ СДАНО</span>
            <span className="text-base font-bold text-[var(--accent)]">{user.completedNodes.length}</span>
          </div>
          <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded">
            <span className="text-[var(--text-secondary)] block text-xs mb-1">КЕЙСОВ ЗАКРЫТО</span>
            <span className="text-base font-bold text-[var(--text-primary)]">{user.completedCases.length}</span>
          </div>
          <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded">
            <span className="text-[var(--text-secondary)] block text-xs mb-1">ОТЧЕТОВ СДАНО</span>
            <span className="text-base font-bold text-[var(--text-primary)]">{user.savedReports.length}</span>
          </div>
          <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded">
            <span className="text-[var(--text-secondary)] block text-xs mb-1">ЦЕЛОСТНОСТЬ</span>
            <span className={`text-base font-bold ${isLowHp ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'}`}>
              {user.lives}/{user.maxLives} HP
            </span>
          </div>
        </div>
      </div>

      {/* Huginn Evolution Showcase Card (L0 -> L6) */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h3 className="font-sans text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
            Эволюция Хугина (L0 → L6)
          </h3>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]">
            {currentHuginnTierInfo.rankRangeLabel} // {currentHuginnTierInfo.titleRu}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <button
            type="button"
            onClick={handlePokeHuginn}
            aria-label="Взаимодействовать с Хугином"
            className="min-h-[44px] min-w-[44px] p-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-terminal)] hover:border-[var(--border-strong)] transition-colors cursor-pointer shrink-0 flex items-center justify-center"
          >
            <HuginnAvatar
              size="lg"
              emotion={huginnEmotion}
              rank={user.rank}
              track={selectedTrack}
              interactive
            />
          </button>

          <div className="flex-1 min-w-0 w-full space-y-3">
            <div className="space-y-1 text-xs font-mono">
              <div className="text-[var(--text-primary)] font-bold">
                {currentHuginnTierInfo.titleRu} ({currentHuginnTierInfo.rankRangeLabel})
              </div>
              <div className="text-[var(--text-secondary)]">
                Оснащение: {currentHuginnTierInfo.gearRu}
              </div>
              <div className="text-[var(--text-secondary)]">
                {`Оптика трека: ${SPECIALIZATION_TRACKS[selectedTrack].shortLabel}`}
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
              <p className="text-xs font-sans text-[var(--text-primary)] leading-relaxed">
                {huginnQuote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleFeedHuginn}
                className="min-h-[44px] px-4 py-2 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)] hover:bg-[var(--bg-terminal)] font-mono font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Cpu className="w-4 h-4 shrink-0" />
                <span>Угостить пакетом</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {HUGINN_EVOLUTION_TIERS.map((tierItem) => {
            const isUnlocked = tierItem.tier <= currentHuginnTier;
            return (
              <div
                key={tierItem.tier}
                className={`p-3 rounded border space-y-1.5 ${
                  isUnlocked
                    ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-muted)] opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-mono font-bold">
                  <span className={isUnlocked ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                    {tierItem.rankRangeLabel}
                  </span>
                  {isUnlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  )}
                </div>
                <div className="text-xs font-sans font-bold leading-snug">
                  {tierItem.titleRu}
                </div>
                <div className="text-xs font-sans text-[var(--text-secondary)] leading-snug">
                  {tierItem.gearRu}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Specialization Profile: Red vs Blue Affinity Widget */}
      {(() => {
        const affinity = user.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
        const safeRedScore = Math.max(0, Number(affinity.redScore) || 0);
        const safeBlueScore = Math.max(0, Number(affinity.blueScore) || 0);
        const totalScore = safeRedScore + safeBlueScore;
        const rawRedPercent = totalScore > 0 ? Math.round((safeRedScore / totalScore) * 100) : 50;
        const redPercent = Math.max(0, Math.min(100, isNaN(rawRedPercent) ? 50 : rawRedPercent));
        const bluePercent = 100 - redPercent;

        let verdictTitle = 'Тактический баланс (Purple Mindset)';
        let verdictBadge = 'PURPLE // 50/50';
        let verdictColor = 'text-[var(--text-primary)] border-[var(--border-strong)] bg-[var(--bg-elevated)]';

        const safeRedAttempts = Math.max(0, Number(affinity.redAttempts) || 0);
        const safeBlueAttempts = Math.max(0, Number(affinity.blueAttempts) || 0);

        if (totalScore === 0 && safeRedAttempts === 0 && safeBlueAttempts === 0) {
          verdictTitle = 'Инициализация профиля (Purple Mindset)';
          verdictBadge = 'PENDING // 0 XP';
          verdictColor = 'text-[var(--text-secondary)] border-[var(--border-subtle)] bg-[var(--bg-terminal)]';
        } else if (safeRedScore > safeBlueScore * 1.25) {
          verdictTitle = 'Уклон в атаку и разведку (Red Team Affinity)';
          verdictBadge = 'RED OPS // OFFENSIVE';
          verdictColor = 'text-[var(--status-danger)] border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10';
        } else if (safeBlueScore > safeRedScore * 1.25) {
          verdictTitle = 'Уклон в форензику и защиту (Blue Team Affinity)';
          verdictBadge = 'BLUE DEF // DEFENSIVE';
          verdictColor = 'text-[var(--status-info)] border-[var(--status-info)]/40 bg-[var(--status-info)]/10';
        }

        return (
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-[var(--status-info)]" />
                <h3 className="font-sans text-sm font-bold text-[var(--text-primary)] tracking-wider uppercase">
                  ПРОФИЛЬ СПЕЦИАЛИЗАЦИИ: RED vs BLUE AFFINITY
                </h3>
              </div>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border self-start sm:self-auto ${verdictColor}`}>
                {verdictBadge}
              </span>
            </div>

            {/* Split Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono font-bold">
                <span className="text-[var(--status-danger)] flex items-center gap-1">
                  <Crosshair className="w-3.5 h-3.5" /> RED OPS: {redPercent}%
                </span>
                <span className="text-[var(--status-info)] flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> BLUE DEFENSE: {bluePercent}%
                </span>
              </div>

              <div className="w-full h-3 rounded overflow-hidden flex bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
                <div
                  className="bg-[var(--status-danger)] h-full transition-all duration-300"
                  style={{ width: `${redPercent}%` }}
                />
                <div
                  className="bg-[var(--status-info)] h-full transition-all duration-300"
                  style={{ width: `${bluePercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-mono pt-0.5">
                <span>{safeRedScore} XP ({safeRedAttempts} попыток)</span>
                <span>{safeBlueScore} XP ({safeBlueAttempts} попыток)</span>
              </div>
            </div>

            {/* Dynamic Verdict Card */}
            <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded space-y-1">
              <span className="text-xs text-[var(--text-secondary)] uppercase tracking-wider block font-mono font-bold">
                ТАКТИЧЕСКИЙ ВЕРДИКТ СИСТЕМЫ //
              </span>
              <div className="text-sm font-bold text-[var(--text-primary)] font-sans flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--status-info)]" />
                {verdictTitle}
              </div>
              <p className="text-xs text-[var(--text-secondary)] font-sans leading-relaxed pt-0.5">
                Телеметрия формируется на базе интерактивных сетевых лаб Сектора 1: точности подбора флагов сканирования, анализа артефактов и взвешенности тактических решений.
              </p>
            </div>

            {/* Active Specialization Track Switcher */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                  ВЫБРАННЫЙ ТРЕК СПЕЦИАЛИЗАЦИИ //
                </span>
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                    selectedTrack === 'blue'
                      ? 'border-[var(--status-info)]/40 bg-[var(--status-info)]/10 text-[var(--status-info)]'
                      : selectedTrack === 'red'
                      ? 'border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 text-[var(--status-danger)]'
                      : selectedTrack === 'purple'
                      ? 'border-[var(--status-warn)]/40 bg-[var(--status-warn)]/10 text-[var(--status-warn)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]'
                  }`}
                >
                  {SPECIALIZATION_TRACKS[selectedTrack].shortLabel}
                </span>
              </div>
              <TrackSelectorCard
                mode="switcher"
                selectedTrack={selectedTrack}
                isSec1Done={isSec1Done}
                onSelectTrack={setSelectedTrack}
              />
            </div>
          </div>
        );
      })()}

      {/* Network Tiers (Weekly Leagues) */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <h3 className="font-sans text-sm font-bold text-[var(--status-info)] flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            СЕТЕВЫЕ ЛИГИ (NETWORK TIERS LEADERBOARD)
          </h3>
          <span className="text-xs font-mono text-[var(--status-info)] bg-[var(--status-info)]/10 px-2 py-0.5 rounded border border-[var(--status-info)]/30">
            РАНГ {rankIndex + 1}/{RANKS_REGISTRY.length}: {currentRank.shortTitle.toUpperCase()}
          </span>
        </div>

        {/* ДЕМО плашка */}
        <div className="bg-[var(--status-warn)]/10 border border-[var(--status-warn)]/40 text-[var(--status-warn)] text-xs font-mono px-3 py-2 rounded flex items-center gap-2 font-bold">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>ДЕМО: рейтинг будет доступен позже</span>
        </div>

        <p className="text-xs font-sans text-[var(--text-secondary)] leading-relaxed">
          Топ-3 исследователя по итогам недели переходят в высший дивизион <strong className="text-[var(--text-primary)]">Core Root</strong>.
        </p>

        <div className="space-y-1.5 text-xs font-mono">
          {SIMULATED_LEADERBOARD.map((p) => (
            <div
              key={p.rank}
              className="flex items-center justify-between p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)]"
            >
              <div className="flex items-center gap-2">
                <span className={`w-6 font-bold ${p.rank === 1 ? 'text-[var(--status-warn)]' : 'text-[var(--text-secondary)]'}`}>
                  #{p.rank}
                </span>
                <span className="text-[var(--text-primary)]">{p.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--text-secondary)]">{p.tier}</span>
                <span className="text-[var(--status-info)] font-bold">{p.xp} XP</span>
              </div>
            </div>
          ))}

          {/* Current User in Leaderboard */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-[var(--status-info)]/10 border border-[var(--status-info)]">
            <div className="flex items-center gap-2">
              <span className="w-6 font-bold text-[var(--status-info)]">#{userLeaderboardPosition}</span>
              <span className="text-[var(--text-primary)] font-bold">{user.username} (ВЫ)</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[var(--status-info)]">{currentRank.titleEn}</span>
              <span className="text-[var(--status-info)] font-bold">{user.xp} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Backdoor Unlocks / Achievements */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-3">
        <h3 className="font-sans text-sm font-bold text-[var(--accent)] flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <Award className="w-4 h-4" />
          РАЗБЛОКИРОВАННЫЕ БЭЙДЖИ И АЧИВКИ (BACKDOOR UNLOCKS)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {BADGES.map((b) => {
            const isUnlocked = user.unlockedBadges.includes(b.id) || b.id === 'badge_first_boot';
            return (
              <div
                key={b.id}
                className={`p-3 rounded border flex items-start gap-2.5 ${
                  isUnlocked
                    ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-muted)]'
                }`}
              >
                <div className={`p-1.5 rounded border ${isUnlocked ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border-subtle)] text-[var(--text-muted)]'}`}>
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <div className={`font-mono font-bold ${isUnlocked ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}`}>
                    {b.name}
                  </div>
                  <div className="font-sans text-xs text-[var(--text-secondary)] leading-snug mt-0.5">{b.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Collapsible TMA Diagnostics & Funnel Telemetry */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-3">
        <button
          type="button"
          onClick={() => setDiagOpen((prev) => !prev)}
          aria-expanded={diagOpen}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left rounded px-1 py-1 hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-[var(--accent)] flex-shrink-0" />
            <span className="font-sans text-sm font-bold text-[var(--text-primary)] truncate">
              ДИАГНОСТИКА TMA И ВОРОНКА
            </span>
          </span>
          <span className="flex items-center gap-2 flex-shrink-0">
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--accent)]">
              {diagSnapshot.isTelegramWebApp ? 'TMA' : 'WEB'}
            </span>
            {diagOpen ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-secondary)]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-secondary)]" />
            )}
          </span>
        </button>

        {diagOpen && (
          <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
            {/* 2x2 Compact Metric Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-sans text-xs text-[var(--text-secondary)]">Платформа</div>
                <div className="font-mono font-bold text-[var(--text-primary)] break-words">
                  {diagSnapshot.platform} / {diagSnapshot.tmaVersion}
                </div>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-sans text-xs text-[var(--text-secondary)]">Экран</div>
                <div className="font-mono font-bold text-[var(--text-primary)]">
                  {diagSnapshot.viewportWidth}x{diagSnapshot.viewportHeight}
                </div>
                <div className="font-mono text-xs text-[var(--text-secondary)]">
                  safe-area {diagSnapshot.safeAreaTop}/{diagSnapshot.safeAreaBottom}
                </div>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-sans text-xs text-[var(--text-secondary)]">Telegram API</div>
                <div className="font-mono text-xs text-[var(--text-primary)]">
                  BackButton: {diagSnapshot.hasBackButton ? 'OK' : 'OFF'}
                </div>
                <div className="font-mono text-xs text-[var(--text-primary)]">
                  CloudStorage: {diagSnapshot.hasCloudStorage ? 'OK' : 'OFF'}
                </div>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-sans text-xs text-[var(--text-secondary)]">CloudStorage</span>
                  <span className="font-mono text-xs font-bold text-[var(--accent)]">
                    {diagSnapshot.cloudUsagePct}%
                  </span>
                </div>
                <div className="font-mono text-xs font-bold text-[var(--text-primary)]">
                  {diagSnapshot.cloudPayloadBytes} / {diagSnapshot.cloudLimitBytes} B
                </div>
                <div className="w-full h-1.5 rounded bg-[var(--bg-base)] border border-[var(--border-subtle)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${diagSnapshot.cloudUsagePct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 5 Funnel Event Counters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
              {(
                [
                  'app_open',
                  'lesson_start',
                  'lesson_complete',
                  'incident_submit',
                  'blitz_finish'
                ] as const
              ).map((eventName) => (
                <div
                  key={eventName}
                  className="p-2 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] flex flex-col justify-between gap-1"
                >
                  <span className="text-xs text-[var(--text-secondary)] truncate">{eventName}</span>
                  <span className="text-sm font-bold text-[var(--accent)]">
                    {diagSnapshot.funnel.counts[eventName]}
                  </span>
                </div>
              ))}
            </div>

            {/* Action Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyDiagReport}
                className="min-h-[44px] px-3 py-2 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] text-[var(--accent)] text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {reportCopied ? (
                  <Check className="w-4 h-4 text-[var(--status-success)] flex-shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{reportCopied ? 'Отчёт скопирован' : 'Скопировать анонимный отчёт тестера'}</span>
              </button>
              <p className="text-xs font-sans text-[var(--text-secondary)]">
                Без личных данных — отправь в <code className="font-mono text-[var(--accent)]">/feedback</code> боту
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
