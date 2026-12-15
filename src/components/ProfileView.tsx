import React from 'react';
import { useGame } from '../context/GameContext';
import { computeUserRank, getNextRankProgress, RANKS_REGISTRY } from '../data/rankRegistry';
import { SKULL_ART } from '../utils/asciiArt';
import { 
  Shield, 
  Award, 
  Flame, 
  Trophy,
  CheckCircle2,
  Lock,
  Crosshair,
  ShieldAlert,
  Swords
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
  const { user } = useGame();

  const currentRank = computeUserRank(user);
  const nextProgress = getNextRankProgress(user);
  const nextRank = nextProgress.nextRank;
  const rankIndex = Math.max(0, RANKS_REGISTRY.findIndex((r) => r.id === currentRank.id));
  const userLeaderboardPosition = SIMULATED_LEADERBOARD.filter((p) => p.xp > user.xp).length + 1;

  return (
    <div className="space-y-6 pb-20 max-w-3xl mx-auto font-mono">
      {/* Hacker Dossier Card */}
      <div className="border border-[#00ff66]/40 bg-[#020804] p-5 rounded space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#00ff66]/20 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-black border border-[#00ff66] rounded flex items-center justify-center p-1 text-[#00ff66] flex-shrink-0">
              <pre className="text-[7px] leading-tight select-none">
                {SKULL_ART}
              </pre>
            </div>
            <div>
              <div className="text-[10px] text-[#00ff66]/60">ЛИЧНОЕ ДЕЛО ОПЕРАТОРА //</div>
              <h2 className="text-base sm:text-lg font-bold text-[#caffd8]">
                {user.username}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className={`px-2 py-0.5 rounded text-xs font-bold border ${currentRank.borderColor} ${currentRank.bgColor} ${currentRank.color}`}>
                  L{currentRank.level} // {currentRank.titleRu}
                </span>
                <span className="text-[11px] text-gray-400 font-sans">
                  ({currentRank.titleEn})
                </span>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between text-xs">
            <span className="text-[#00ff66] font-bold text-sm">{user.xp} XP ВСЕГО</span>
            <span className="text-[#ffb000] flex items-center gap-1 font-bold">
              <Flame className="w-3.5 h-3.5" /> {user.streak} ДН. СТРЕЙК
            </span>
          </div>
        </div>

        {/* Qualification Description & Verified Competencies */}
        <div className="space-y-2">
          <p className="text-xs text-gray-300 font-sans leading-relaxed">
            {currentRank.description}
          </p>

          <div>
            <div className="text-[10px] text-[#00ff66]/70 uppercase tracking-wider mb-1.5 font-bold">
              ПОДТВЕРЖДЕННЫЕ КОМПЕТЕНЦИИ:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {currentRank.competencies.map((comp) => (
                <span
                  key={comp}
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/70 border border-[#00ff66]/30 text-[#00ff66] flex items-center gap-1"
                >
                  <CheckCircle2 className="w-2.5 h-2.5 text-[#00ff66]" />
                  {comp}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Next Rank Qualification Checklist */}
        {nextRank ? (
          <div className="pt-3 border-t border-[#00ff66]/20 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#caffd8] flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-[#ffb000]" />
                АТТЕСТАЦИЯ НА РАНГ L{nextRank.level}: {nextRank.titleRu.toUpperCase()}
              </span>
              <span className="text-[#00ff66] font-bold">
                {nextProgress.overallPercentage}%
              </span>
            </div>

            <div className="w-full bg-[#010804] border border-[#00ff66]/30 h-2.5 rounded overflow-hidden">
              <div
                className="bg-[#00ff66] h-full box-glow-green transition-all duration-300"
                style={{ width: `${nextProgress.overallPercentage}%` }}
              ></div>
            </div>

            <div className="space-y-1.5 pt-1">
              {nextProgress.checklist.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between text-xs p-2 rounded border transition-all ${
                    item.completed
                      ? 'bg-[#00170a] border-[#00ff66]/30 text-[#00ff66]'
                      : 'bg-black/50 border-white/10 text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <span className={`shrink-0 whitespace-nowrap font-bold ${item.completed ? 'text-[#00ff66]' : 'text-gray-500'}`}>
                      {item.completed ? '[✓]' : '[ ]'}
                    </span>
                    <span className={`text-[11px] truncate ${item.completed ? 'text-gray-200' : 'text-gray-400'}`}>
                      {item.label}
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono flex-shrink-0 ${item.completed ? 'text-[#00ff66] font-bold' : 'text-gray-500'}`}>
                    {item.currentValue} / {item.targetValue}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="pt-3 border-t border-[#00ff66]/20 text-center text-xs text-[#00ffea] font-bold py-2 bg-[#00ffea]/10 rounded border border-[#00ffea]/30">
            ★ ПРИСВОЕН ВЫСШИЙ КВАЛИФИКАЦИОННЫЙ РАНГ В СИСТЕМЕ CYBER//ZERO ★
          </div>
        )}

        {/* Operational Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center text-xs">
          <div className="p-2.5 bg-black/60 border border-[#00ff66]/20 rounded">
            <span className="text-gray-500 block text-[10px]">УЗЛОВ СДАНО</span>
            <span className="text-sm font-bold text-[#00ff66]">{user.completedNodes.length}</span>
          </div>
          <div className="p-2.5 bg-black/60 border border-[#00ff66]/20 rounded">
            <span className="text-gray-500 block text-[10px]">КЕЙСОВ ЗАКРЫТО</span>
            <span className="text-sm font-bold text-[#00e5ff]">{user.completedCases.length}</span>
          </div>
          <div className="p-2.5 bg-black/60 border border-[#00ff66]/20 rounded">
            <span className="text-gray-500 block text-[10px]">ОТЧЕТОВ СДАНО</span>
            <span className="text-sm font-bold text-[#ffb000]">{user.savedReports.length}</span>
          </div>
          <div className="p-2.5 bg-black/60 border border-[#00ff66]/20 rounded">
            <span className="text-gray-500 block text-[10px]">ЦЕЛОСТНОСТЬ</span>
            <span className="text-sm font-bold text-[#ff3366]">{user.lives}/{user.maxLives} HP</span>
          </div>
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
        let verdictColor = 'text-[#caffd8] border-[#00ff66]/40 bg-[#00ff66]/10';

        const safeRedAttempts = Math.max(0, Number(affinity.redAttempts) || 0);
        const safeBlueAttempts = Math.max(0, Number(affinity.blueAttempts) || 0);

        if (totalScore === 0 && safeRedAttempts === 0 && safeBlueAttempts === 0) {
          verdictTitle = 'Инициализация профиля (Purple Mindset)';
          verdictBadge = 'PENDING // 0 XP';
          verdictColor = 'text-gray-400 border-gray-700 bg-black/40';
        } else if (safeRedScore > safeBlueScore * 1.25) {
          verdictTitle = 'Уклон в атаку и разведку (Red Team Affinity)';
          verdictBadge = 'RED OPS // OFFENSIVE';
          verdictColor = 'text-[#ff3366] border-[#ff3366]/40 bg-[#ff3366]/10';
        } else if (safeBlueScore > safeRedScore * 1.25) {
          verdictTitle = 'Уклон в форензику и защиту (Blue Team Affinity)';
          verdictBadge = 'BLUE DEF // DEFENSIVE';
          verdictColor = 'text-[#00e5ff] border-[#00e5ff]/40 bg-[#00e5ff]/10';
        }

        return (
          <div className="border border-[#00e5ff]/40 bg-[#020a0d] p-5 rounded space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00e5ff]/20 pb-2.5">
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-[#00e5ff]" />
                <h3 className="text-sm font-bold text-[#caffd8] tracking-wider uppercase">
                  ПРОФИЛЬ СПЕЦИАЛИЗАЦИИ: RED vs BLUE AFFINITY
                </h3>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border self-start sm:self-auto ${verdictColor}`}>
                {verdictBadge}
              </span>
            </div>

            {/* Split Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#ff3366] flex items-center gap-1">
                  <Crosshair className="w-3.5 h-3.5" /> RED OPS: {redPercent}%
                </span>
                <span className="text-[#00e5ff] flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> BLUE DEFENSE: {bluePercent}%
                </span>
              </div>

              <div className="w-full h-3 rounded overflow-hidden flex bg-black border border-white/20">
                <div
                  className="bg-[#ff3366] h-full transition-all duration-300 shadow-[0_0_8px_#ff3366]"
                  style={{ width: `${redPercent}%` }}
                />
                <div
                  className="bg-[#00e5ff] h-full transition-all duration-300 shadow-[0_0_8px_#00e5ff]"
                  style={{ width: `${bluePercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono pt-0.5">
                <span>{safeRedScore} XP ({safeRedAttempts} попыток)</span>
                <span>{safeBlueScore} XP ({safeBlueAttempts} попыток)</span>
              </div>
            </div>

            {/* Dynamic Verdict Card */}
            <div className="p-3 bg-black/60 border border-white/10 rounded space-y-1">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-bold">
                ТАКТИЧЕСКИЙ ВЕРДИКТ СИСТЕМЫ //
              </span>
              <div className="text-xs font-bold text-white font-sans flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#00e5ff]" />
                {verdictTitle}
              </div>
              <p className="text-[11px] text-gray-400 font-sans leading-relaxed pt-0.5">
                Телеметрия формируется на базе интерактивных сетевых лаб Сектора 1: точности подбора флагов сканирования, анализа артефактов и взвешенности тактических решений.
              </p>
            </div>
          </div>
        );
      })()}

      {/* Network Tiers (Duolingo Style Weekly Leagues) */}
      <div className="border border-[#00e5ff]/40 bg-[#02080a] p-5 rounded space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#00e5ff]/20 pb-2">
          <h3 className="text-sm font-bold text-[#00e5ff] flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            СЕТЕВЫЕ ЛИГИ (NETWORK TIERS LEADERBOARD)
          </h3>
          <span className="text-[10px] text-[#00e5ff] bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/30">
            РАНГ {rankIndex + 1}/{RANKS_REGISTRY.length}: {currentRank.shortTitle.toUpperCase()}
          </span>
        </div>

        {/* ДЕМО плашка */}
        <div className="bg-[#ffb000]/10 border border-[#ffb000]/40 text-[#ffb000] text-xs px-3 py-2 rounded flex items-center gap-2 font-bold">
          <span className="text-sm">⚠</span>
          <span>ДЕМО: рейтинг будет доступен позже</span>
        </div>

        <p className="text-xs text-[#00e5ff]/70 leading-relaxed">
          Топ-3 исследователя по итогам недели переходят в высший дивизион <strong>Core Root</strong>.
        </p>

        <div className="space-y-1.5 text-xs">
          {SIMULATED_LEADERBOARD.map((p) => (
            <div
              key={p.rank}
              className="flex items-center justify-between p-2 rounded bg-black/50 border border-gray-800"
            >
              <div className="flex items-center gap-2">
                <span className={`w-5 font-bold ${p.rank === 1 ? 'text-[#ffb000]' : 'text-gray-400'}`}>
                  #{p.rank}
                </span>
                <span className="text-[#c2f7ff]">{p.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-gray-500">{p.tier}</span>
                <span className="text-[#00e5ff] font-bold">{p.xp} XP</span>
              </div>
            </div>
          ))}

          {/* Current User in Leaderboard */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded bg-[#00e5ff]/10 border border-[#00e5ff]">
            <div className="flex items-center gap-2">
              <span className="w-5 font-bold text-[#00e5ff]">#{userLeaderboardPosition}</span>
              <span className="text-white font-bold">{user.username} (ВЫ)</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-[#00e5ff]">{currentRank.titleEn}</span>
              <span className="text-[#00e5ff] font-bold">{user.xp} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Backdoor Unlocks / Achievements */}
      <div className="border border-[#00ff66]/30 bg-[#020804] p-5 rounded space-y-3">
        <h3 className="text-sm font-bold text-[#00ff66] flex items-center gap-2 border-b border-[#00ff66]/20 pb-2">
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
                    ? 'border-[#00ff66] bg-[#001506] text-[#caffd8]'
                    : 'border-gray-800 bg-black/40 text-gray-600'
                }`}
              >
                <div className={`p-1.5 rounded border ${isUnlocked ? 'border-[#00ff66] text-[#00ff66]' : 'border-gray-800 text-gray-700'}`}>
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <div className={`font-bold ${isUnlocked ? 'text-[#00ff66]' : 'text-gray-500'}`}>
                    {b.name}
                  </div>
                  <div className="text-[11px] leading-tight mt-0.5">{b.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
