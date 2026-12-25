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
  Check,
  ExternalLink
} from 'lucide-react';

const TELEGRAM_CHANNEL_URL = 'https://t.me/cyberzero_lab';

function openTelegramChannel(e: React.MouseEvent<HTMLAnchorElement>): void {
  const tg = (window as unknown as {
    Telegram?: { WebApp?: { openTelegramLink?: (url: string) => void } };
  }).Telegram?.WebApp;
  if (tg && typeof tg.openTelegramLink === 'function') {
    e.preventDefault();
    tg.openTelegramLink(TELEGRAM_CHANNEL_URL);
  }
}

function pluralizeDays(count: number): string {
  const abs = Math.abs(count);
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'дней';
  if (mod10 === 1) return 'день';
  if (mod10 >= 2 && mod10 <= 4) return 'дня';
  return 'дней';
}

const BADGES = [
  { id: 'badge_first_boot', name: 'First Boot', desc: 'Первая успешная инициализация рабочей станции' },
  { id: 'badge_suid_hunter', name: 'SUID Hunter', desc: 'Обнаружение скрытого бинарного файла с правами root' },
  { id: 'badge_stuxnet', name: 'Air-Gap Breaker', desc: 'Расследование инцидента червя Stuxnet' },
  { id: 'badge_speedrunner', name: 'Fast Fingers', desc: 'Успешная сборка команд в CLI Speed Assembly' },
  { id: 'badge_report_lead', name: 'Forensic Lead', desc: 'Защита официального отчёта об инциденте' }
];

const SIMULATED_LEADERBOARD = [
  { rank: 1, name: 'a_volkov', xp: 2450, tier: 'Core Root' },
  { rank: 2, name: 'k_morozova', xp: 1980, tier: 'Core Root' },
  { rank: 3, name: 'd_sokolov', xp: 1620, tier: 'Core Root' },
  { rank: 4, name: 'm_orlov', xp: 1410, tier: 'Gateway' },
  { rank: 5, name: 'e_petrova', xp: 1250, tier: 'Gateway' }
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

  const affinity = user.affinityStats || { redScore: 0, blueScore: 0, redAttempts: 0, blueAttempts: 0 };
  const safeRedScore = Math.max(0, Number(affinity.redScore) || 0);
  const safeBlueScore = Math.max(0, Number(affinity.blueScore) || 0);
  const totalScore = safeRedScore + safeBlueScore;
  const rawRedPercent = totalScore > 0 ? Math.round((safeRedScore / totalScore) * 100) : 50;
  const redPercent = Math.max(0, Math.min(100, isNaN(rawRedPercent) ? 50 : rawRedPercent));
  const bluePercent = 100 - redPercent;

  const safeRedAttempts = Math.max(0, Number(affinity.redAttempts) || 0);
  const safeBlueAttempts = Math.max(0, Number(affinity.blueAttempts) || 0);

  let verdictTitle = 'Тактический баланс (Purple Mindset)';
  let verdictBadge = 'Purple · 50/50';
  let verdictDot = 'bg-[var(--accent)]';

  if (totalScore === 0 && safeRedAttempts === 0 && safeBlueAttempts === 0) {
    verdictTitle = 'Инициализация профиля (Purple Mindset)';
    verdictBadge = 'Ожидание · 0 XP';
    verdictDot = 'bg-[var(--text-muted)]';
  } else if (safeRedScore > safeBlueScore * 1.25) {
    verdictTitle = 'Уклон в атаку и разведку (Red Team Affinity)';
    verdictBadge = 'Red Ops · Offensive';
    verdictDot = 'bg-[var(--status-danger)]';
  } else if (safeBlueScore > safeRedScore * 1.25) {
    verdictTitle = 'Уклон в форензику и защиту (Blue Team Affinity)';
    verdictBadge = 'Blue Def · Defensive';
    verdictDot = 'bg-[var(--status-info)]';
  }

  const trackDotColor =
    selectedTrack === 'blue'
      ? 'bg-[var(--status-info)]'
      : selectedTrack === 'red'
      ? 'bg-[var(--status-danger)]'
      : selectedTrack === 'purple'
      ? 'bg-[var(--status-warn)]'
      : 'bg-[var(--accent)]';

  return (
    <div className="space-y-6">
      {/* Top Structured Dossier + Huginn Studio Portrait (8 / 4 on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Operator Dossier Card */}
        <section className="lg:col-span-8 relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 space-y-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />

          {/* Clean Operator Dossier Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center font-mono text-sm font-medium text-[var(--accent)] tabular-nums shrink-0">
                L{currentRank.level}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-sans text-[var(--text-muted)]">
                  Личное дело оператора
                </div>
                <h2 className="font-sans text-xl font-semibold text-[var(--text-primary)] truncate">
                  {user.username}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-sans font-medium text-[var(--text-primary)]">
                    {currentRank.titleRu}
                  </span>
                  <span className="text-[var(--text-muted)] font-mono">
                    {currentRank.titleEn}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
              <span className="font-mono text-base font-medium tabular-nums text-[var(--text-primary)]">
                {user.xp} XP
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                <Flame className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                {user.streak} {pluralizeDays(user.streak)}
              </span>
            </div>
          </div>

          {/* Operational Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-1">
              <span className="font-sans text-xs text-[var(--text-secondary)] block">Узлов сдано</span>
              <span className="text-lg font-medium text-[var(--text-primary)]">{user.completedNodes.length}</span>
            </div>
            <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-1">
              <span className="font-sans text-xs text-[var(--text-secondary)] block">Кейсов закрыто</span>
              <span className="text-lg font-medium text-[var(--text-primary)]">{user.completedCases.length}</span>
            </div>
            <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-1">
              <span className="font-sans text-xs text-[var(--text-secondary)] block">Отчётов сдано</span>
              <span className="text-lg font-medium text-[var(--text-primary)]">{user.savedReports.length}</span>
            </div>
            <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-1">
              <span className="font-sans text-xs text-[var(--text-secondary)] block">Целостность</span>
              <span
                className={`text-lg font-medium ${
                  isLowHp ? 'text-[var(--status-danger)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {user.lives}/{user.maxLives} HP
              </span>
            </div>
          </div>

          {/* Qualification Description & Competencies */}
          <div className="space-y-3">
            <p className="text-sm text-[var(--text-secondary)] font-sans leading-relaxed">
              {currentRank.description}
            </p>

            <div className="space-y-2">
              <div className="text-xs font-sans font-medium text-[var(--text-secondary)]">
                {hasEarnedCompetencies
                  ? 'Подтверждённые компетенции'
                  : 'Целевые компетенции уровня (требуется практика)'}
              </div>
              <div className="flex flex-wrap gap-2">
                {currentRank.competencies.map((comp) => (
                  <span
                    key={comp}
                    className={`text-xs font-sans px-3 py-1 rounded-lg border inline-flex items-center gap-2 ${
                      hasEarnedCompetencies
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {hasEarnedCompetencies ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
                    ) : (
                      <Target className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                    )}
                    <span>{comp}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Next Rank Qualification Checklist */}
          {nextRank ? (
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-sans font-medium text-[var(--text-primary)] inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                  <span>
                    Аттестация на ранг L{nextRank.level}: {nextRank.titleRu}
                  </span>
                </span>
                <span className="font-mono font-medium tabular-nums text-[var(--accent)]">
                  {nextProgress.overallPercentage}%
                </span>
              </div>

              <div className="w-full bg-[var(--bg-terminal)] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[var(--accent)] h-full rounded-full transition-[width] duration-300"
                  style={{ width: `${nextProgress.overallPercentage}%` }}
                />
              </div>

              <div className="space-y-2 pt-1">
                {nextProgress.checklist.map((item, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-3 text-xs p-3 rounded-lg border transition-colors duration-150 ${
                      item.completed
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-terminal)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 whitespace-nowrap font-mono font-medium ${
                          item.completed ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {item.completed ? '[OK]' : '[ ]'}
                      </span>
                      <span className="font-sans text-xs truncate">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums shrink-0 text-[var(--text-secondary)]">
                      {item.currentValue} / {item.targetValue}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <div className="px-4 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-sans font-medium text-[var(--text-primary)] flex items-center justify-center gap-2">
                <Award className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                <span>Присвоен высший квалификационный ранг в системе CyberZero</span>
              </div>
            </div>
          )}
        </section>

        {/* Huginn Studio Portrait & Live Companion Card */}
        <aside className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
              Эволюция Хугина (L0 → L6)
            </h3>
            <span className="text-xs font-mono tabular-nums px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              {currentHuginnTierInfo.rankRangeLabel} · {currentHuginnTierInfo.titleRu}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePokeHuginn}
            aria-label="Взаимодействовать с Хугином"
            className="w-full min-h-[44px] p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-terminal)] hover:border-[var(--border-strong)] transition-colors duration-150 cursor-pointer flex flex-col items-center justify-center gap-2"
          >
            <HuginnAvatar
              size="lg"
              emotion={huginnEmotion}
              rank={user.rank}
              track={selectedTrack}
              interactive
            />
            <span className="text-xs font-sans text-[var(--text-muted)]">
              Нажмите на портрет для отклика
            </span>
          </button>

          <div className="space-y-1 text-xs font-sans text-[var(--text-secondary)]">
            <div>Оснащение: {currentHuginnTierInfo.gearRu}</div>
            <div>{`Оптика трека: ${SPECIALIZATION_TRACKS[selectedTrack].shortLabel}`}</div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
            <p className="text-xs font-sans text-[var(--text-primary)] leading-relaxed">
              {huginnQuote}
            </p>
          </div>

          <button
            type="button"
            onClick={handleFeedHuginn}
            className="min-h-[44px] w-full px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] font-sans font-medium text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 active:scale-[0.98]"
          >
            <Cpu className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
            <span>Угостить пакетом</span>
          </button>
        </aside>
      </div>

      {/* Huginn L0->L6 Evolution Tiers Showcase Strip */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
            Ступени оснащения разведчика
          </h3>
          <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
            Уровень {currentHuginnTier + 1} / {HUGINN_EVOLUTION_TIERS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {HUGINN_EVOLUTION_TIERS.map((tierItem) => {
            const isUnlocked = tierItem.tier <= currentHuginnTier;
            const isCurrent = tierItem.tier === currentHuginnTier;
            return (
              <div
                key={tierItem.tier}
                className={`relative overflow-hidden p-4 rounded-xl border space-y-2 ${
                  isCurrent
                    ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : isUnlocked
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-muted)]'
                }`}
              >
                {isCurrent && (
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />
                )}
                <div className="flex items-center justify-between gap-2 text-xs font-mono font-medium tabular-nums">
                  <span className={isUnlocked ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}>
                    {tierItem.rankRangeLabel}
                  </span>
                  {isUnlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
                  ) : (
                    <Lock className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                  )}
                </div>
                <div className="text-sm font-sans font-medium leading-snug">
                  {tierItem.titleRu}
                </div>
                <div className="text-xs font-sans text-[var(--text-secondary)] leading-snug">
                  {tierItem.gearRu}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Signature Red/Blue/Purple Affinity + Demo Leaderboard (7 / 5 on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Red / Blue / Purple Affinity Card (Signature Moment) */}
        <section className="lg:col-span-7 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
              <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
                Профиль специализации: Red vs Blue Affinity
              </h3>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-mono font-medium px-2 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] self-start sm:self-auto whitespace-nowrap">
              <span className={`w-2 h-2 rounded-full ${verdictDot}`} />
              {verdictBadge}
            </span>
          </div>

          {/* Signature Split Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono font-medium tabular-nums">
              <span className="text-[var(--status-danger)] inline-flex items-center gap-2">
                <Crosshair className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                Red Ops: {redPercent}%
              </span>
              <span className="text-[var(--status-info)] inline-flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                Blue Defense: {bluePercent}%
              </span>
            </div>

            <div className="w-full h-3 rounded-full overflow-hidden flex bg-[var(--bg-terminal)] border border-[var(--border-subtle)] p-[2px] gap-[2px]">
              <div
                className="bg-[var(--status-danger)] h-full rounded-l-full transition-[width] duration-300"
                style={{ width: `${redPercent}%` }}
              />
              <div
                className="bg-[var(--status-info)] h-full rounded-r-full transition-[width] duration-300"
                style={{ width: `${bluePercent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] font-mono tabular-nums pt-1">
              <span>{safeRedScore} XP ({safeRedAttempts} попыток)</span>
              <span>{safeBlueScore} XP ({safeBlueAttempts} попыток)</span>
            </div>
          </div>

          {/* Tactical Verdict Inset */}
          <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl space-y-2">
            <span className="text-xs text-[var(--text-muted)] block font-sans">
              Тактический вердикт системы
            </span>
            <div className="text-sm font-medium text-[var(--text-primary)] font-sans flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${verdictDot}`} />
              <span>{verdictTitle}</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-sans leading-relaxed">
              Телеметрия формируется на базе интерактивных сетевых лаб Сектора 1: точности подбора флагов сканирования, анализа артефактов и взвешенности тактических решений.
            </p>
          </div>

          {/* Active Specialization Track Switcher */}
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-sans font-medium text-[var(--text-secondary)]">
                Выбранный трек специализации
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-mono font-medium px-2 py-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                <span className={`w-2 h-2 rounded-full ${trackDotColor}`} />
                <span>{SPECIALIZATION_TRACKS[selectedTrack].shortLabel}</span>
              </span>
            </div>
            <TrackSelectorCard
              mode="switcher"
              selectedTrack={selectedTrack}
              isSec1Done={isSec1Done}
              onSelectTrack={setSelectedTrack}
            />
          </div>
        </section>

        {/* Network Tiers Demo Leaderboard */}
        <section className="lg:col-span-5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
              <span>Сетевые лиги</span>
            </h3>
            <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)] bg-[var(--bg-elevated)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
              Ранг {rankIndex + 1}/{RANKS_REGISTRY.length} · {currentRank.shortTitle}
            </span>
          </div>

          {/* Explicit Demo Disclaimer Notice */}
          <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--status-warn)] text-xs font-sans px-3 py-2 rounded-lg flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>Демо: рейтинг будет доступен позже</span>
          </div>

          <p className="text-xs font-sans text-[var(--text-secondary)] leading-relaxed">
            Топ-3 исследователя по итогам недели переходят в высший дивизион <span className="font-medium text-[var(--text-primary)]">Core Root</span>.
          </p>

          <div className="space-y-2 text-xs font-mono tabular-nums">
            {SIMULATED_LEADERBOARD.map((p) => (
              <div
                key={p.rank}
                className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[var(--bg-terminal)] border border-[var(--border-subtle)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-6 font-medium ${p.rank === 1 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                    #{p.rank}
                  </span>
                  <span className="text-[var(--text-primary)] truncate">{p.name}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-[var(--text-muted)]">{p.tier}</span>
                  <span className="text-[var(--text-secondary)] font-medium">{p.xp} XP</span>
                </div>
              </div>
            ))}

            {/* Current Operator Row */}
            <div className="relative overflow-hidden flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 font-medium text-[var(--accent)]">#{userLeaderboardPosition}</span>
                <span className="text-[var(--text-primary)] font-medium truncate">{user.username} (вы)</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-[var(--text-secondary)]">{currentRank.titleEn}</span>
                <span className="text-[var(--text-primary)] font-medium">{user.xp} XP</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Achievements / Badges Section */}
      <section className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-4">
        <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
          <Award className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
          <span>Разблокированные знаки отличия</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {BADGES.map((b) => {
            const isUnlocked = user.unlockedBadges.includes(b.id) || b.id === 'badge_first_boot';
            return (
              <div
                key={b.id}
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  isUnlocked
                    ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-muted)]'
                }`}
              >
                <div
                  className={`p-2 rounded-lg border shrink-0 ${
                    isUnlocked
                      ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-muted)]'
                  }`}
                >
                  <Shield className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className={`font-sans text-sm font-medium ${isUnlocked ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                    {b.name}
                  </div>
                  <div className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
                    {b.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Official Telegram Channel */}
      <section className="relative overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" />
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
            <span>Канал проекта</span>
            <span>·</span>
            <span className="text-[var(--accent)]">@cyberzero_lab</span>
          </div>
          <h3 className="font-sans text-base font-medium text-[var(--text-primary)]">
            Разборы логов, Чёрный архив и воскресные кейсы
          </h3>
          <p className="font-sans text-xs text-[var(--text-secondary)] leading-relaxed">
            Новые расследования, развязки инцидентов и публикация лучших пользовательских дел из Конструктора.
          </p>
        </div>
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={openTelegramChannel}
          className="min-h-[44px] px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-terminal)] text-[var(--text-primary)] text-xs font-sans font-medium inline-flex items-center justify-center gap-2 shrink-0 transition-colors duration-150 active:scale-[0.98]"
        >
          <span>Открыть @cyberzero_lab</span>
          <ExternalLink className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
        </a>
      </section>

      {/* Collapsible TMA Diagnostics & Funnel Telemetry */}
      <section className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:p-6 rounded-2xl space-y-4">
        <button
          type="button"
          onClick={() => setDiagOpen((prev) => !prev)}
          aria-expanded={diagOpen}
          className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left rounded-lg px-2 py-2 hover:bg-[var(--bg-elevated)] transition-colors duration-150 cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
            <span className="font-sans text-sm font-semibold text-[var(--text-primary)] truncate">
              Диагностика TMA и воронка
            </span>
          </span>
          <span className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-1 rounded-md text-xs font-mono font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              {diagSnapshot.isTelegramWebApp ? 'TMA' : 'WEB'}
            </span>
            {diagOpen ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            )}
          </span>
        </button>

        {diagOpen && (
          <div className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
            {/* 4-Column Desktop Metric Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-sans text-xs text-[var(--text-secondary)]">Платформа</div>
                <div className="font-mono font-medium text-[var(--text-primary)] break-words">
                  {diagSnapshot.platform} / {diagSnapshot.tmaVersion}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-sans text-xs text-[var(--text-secondary)]">Экран</div>
                <div className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {diagSnapshot.viewportWidth}x{diagSnapshot.viewportHeight}
                </div>
                <div className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                  safe-area {diagSnapshot.safeAreaTop}/{diagSnapshot.safeAreaBottom}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-1">
                <div className="font-sans text-xs text-[var(--text-secondary)]">Telegram API</div>
                <div className="font-mono text-xs text-[var(--text-primary)]">
                  BackButton: {diagSnapshot.hasBackButton ? 'OK' : 'OFF'}
                </div>
                <div className="font-mono text-xs text-[var(--text-primary)]">
                  CloudStorage: {diagSnapshot.hasCloudStorage ? 'OK' : 'OFF'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-sans text-xs text-[var(--text-secondary)]">CloudStorage</span>
                  <span className="font-mono text-xs font-medium tabular-nums text-[var(--accent)]">
                    {diagSnapshot.cloudUsagePct}%
                  </span>
                </div>
                <div className="font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                  {diagSnapshot.cloudPayloadBytes} / {diagSnapshot.cloudLimitBytes} B
                </div>
                <div className="w-full h-1 rounded-full bg-[var(--bg-base)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-300"
                    style={{ width: `${diagSnapshot.cloudUsagePct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 5 Funnel Event Counters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono tabular-nums">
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
                  className="p-3 rounded-xl bg-[var(--bg-terminal)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2"
                >
                  <span className="text-xs text-[var(--text-secondary)] truncate">{eventName}</span>
                  <span className="text-base font-medium text-[var(--text-primary)]">
                    {diagSnapshot.funnel.counts[eventName]}
                  </span>
                </div>
              ))}
            </div>

            {/* Action Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleCopyDiagReport}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-sans font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
              >
                {reportCopied ? (
                  <Check className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
                ) : (
                  <Copy className="w-4 h-4 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                )}
                <span>{reportCopied ? 'Отчёт скопирован' : 'Скопировать анонимный отчёт тестера'}</span>
              </button>
              <p className="text-xs font-sans text-[var(--text-secondary)]">
                Без личных данных — отправьте в <code className="font-mono text-[var(--text-primary)]">/feedback</code> боту
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
