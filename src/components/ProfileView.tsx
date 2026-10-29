import React from 'react';
import { useGame } from '../context/GameContext';
import type { UserRank } from '../types';
import { SKULL_ART } from '../utils/asciiArt';
import { 
  Shield, 
  Award, 
  Flame, 
  Trophy 
} from 'lucide-react';

const RANK_THRESHOLDS: { rank: UserRank; minXp: number; title: string }[] = [
  { rank: 'Lurker', minXp: 0, title: 'Lurker (Пассивный наблюдатель)' },
  { rank: 'Script Kiddie', minXp: 250, title: 'Script Kiddie (Запуск готовых эксплойтов)' },
  { rank: 'Packet Sniffer', minXp: 700, title: 'Packet Sniffer (Анализ сетевого трафика)' },
  { rank: 'Byte Operator', minXp: 1600, title: 'Byte Operator (Низкоуровневая реверс-инженерия)' },
  { rank: 'Penetration Tester', minXp: 3200, title: 'Penetration Tester (Аудит и эксплуатация)' },
  { rank: 'Security Architect', minXp: 6000, title: 'Security Architect (Эшелонированная защита)' },
  { rank: 'Ghost in the Shell', minXp: 10000, title: 'Ghost in the Shell (Абсолютный контроль сети)' }
];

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

  const currentRankObj = RANK_THRESHOLDS.find((r) => r.rank === user.rank) || RANK_THRESHOLDS[0];
  const nextRankIdx = RANK_THRESHOLDS.findIndex((r) => r.rank === user.rank) + 1;
  const nextRankObj = RANK_THRESHOLDS[nextRankIdx];

  const xpProgress = nextRankObj
    ? Math.min(100, Math.round(((user.xp - currentRankObj.minXp) / (nextRankObj.minXp - currentRankObj.minXp)) * 100))
    : 100;

  return (
    <div className="space-y-6 pb-20 max-w-3xl mx-auto font-mono">
      {/* Hacker Dossier Card */}
      <div className="border border-[#00ff66]/40 bg-[#020804] p-5 rounded space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#00ff66]/20 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-black border border-[#00ff66] rounded flex items-center justify-center p-1 text-[#00ff66]">
              <pre className="text-[7px] leading-tight select-none">
                {SKULL_ART}
              </pre>
            </div>
            <div>
              <div className="text-[10px] text-[#00ff66]/60">ЛИЧНОЕ ДЕЛО ОПЕРАТОРА //</div>
              <h2 className="text-base sm:text-lg font-bold text-[#caffd8]">
                {user.username}
              </h2>
              <div className="text-xs text-[#00ff66] font-bold">
                РАНГ: {currentRankObj.title}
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

        {/* Rank Progression Bar */}
        <div>
          <div className="flex justify-between text-[11px] text-[#00ff66]/70 mb-1">
            <span>ПРОГРЕСС ДО СЛЕДУЮЩЕГО РАНГА</span>
            <span>{nextRankObj ? `${user.xp} / ${nextRankObj.minXp} XP (${xpProgress}%)` : 'МАКСИМАЛЬНЫЙ РАНГ'}</span>
          </div>
          <div className="w-full bg-[#010804] border border-[#00ff66]/30 h-2.5 rounded overflow-hidden">
            <div
              className="bg-[#00ff66] h-full box-glow-green transition-all duration-300"
              style={{ width: `${xpProgress}%` }}
            ></div>
          </div>
        </div>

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
            <span className="text-sm font-bold text-[#ff3366]">{user.lives}/5 HP</span>
          </div>
        </div>
      </div>

      {/* Network Tiers (Duolingo Style Weekly Leagues) */}
      <div className="border border-[#00e5ff]/40 bg-[#02080a] p-5 rounded space-y-3">
        <div className="flex items-center justify-between border-b border-[#00e5ff]/20 pb-2">
          <h3 className="text-sm font-bold text-[#00e5ff] flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            СЕТЕВЫЕ ЛИГИ (NETWORK TIERS LEADERBOARD)
          </h3>
          <span className="text-[10px] text-[#00e5ff] bg-[#00e5ff]/10 px-2 py-0.5 rounded border border-[#00e5ff]/30">
            СУБНЕТ: GATEWAY TIER
          </span>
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
          <div className="flex items-center justify-between p-2 rounded bg-[#00e5ff]/10 border border-[#00e5ff]">
            <div className="flex items-center gap-2">
              <span className="w-5 font-bold text-[#00e5ff]">#6</span>
              <span className="text-white font-bold">{user.username} (ВЫ)</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-[#00e5ff]">Gateway</span>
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
