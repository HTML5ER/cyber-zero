import React, { useState, useRef, useEffect } from 'react';
import type { BlueprintProps } from '../cyberSceneDetector';

type CareerTrack = 'blue' | 'red' | 'seceng';

interface TrackDetails {
  title: string;
  badge: string;
  roles: string;
  stack: string;
  certs: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

const TRACKS: Record<CareerTrack, TrackDetails> = {
  blue: {
    title: 'BLUE TEAM // DEFENSE & SOC',
    badge: 'DEFENDER',
    roles: 'SOC Analyst L1-L3 • Incident Responder • Threat Hunter',
    stack: 'Splunk, ELK, CrowdStrike EDR, Wireshark, Volatility, Suricata',
    certs: 'BTL1 • CySA+ • GCIA • GCIH',
    color: '#00e5ff',
    bgColor: '#001a24',
    borderColor: '#00e5ff'
  },
  red: {
    title: 'RED TEAM // OFFENSIVE & PENTEST',
    badge: 'ATTACKER',
    roles: 'Junior Pentester • Red Teamer • Exploit Developer',
    stack: 'Metasploit, Burp Suite Pro, Cobalt Strike, BloodHound, NetExec',
    certs: 'eJPT • OSCP • CRTO • OSWE',
    color: '#ff3366',
    bgColor: '#24000c',
    borderColor: '#ff3366'
  },
  seceng: {
    title: 'DEVSECOPS // APPSEC & CLOUD',
    badge: 'BUILDER',
    roles: 'DevSecOps Engineer • AppSec Auditor • Cloud Sec Architect',
    stack: 'GitLab CI, Snyk, Semgrep, Trivy, Terraform, AWS IAM, K8s Falco',
    certs: 'AWS Security • CKS • CISSP',
    color: 'var(--accent)',
    bgColor: 'var(--bg-elevated)',
    borderColor: 'var(--accent)'
  }
};

export const CareerTreeBlueprint: React.FC<BlueprintProps> = ({
  activeStageIdx,
  isPlaying
}) => {
  const [prevStageIdx, setPrevStageIdx] = useState(activeStageIdx);
  const [selectedTrack, setSelectedTrack] = useState<CareerTrack | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Synchronize user selection reset when activeStageIdx changes without cascading renders
  if (prevStageIdx !== activeStageIdx) {
    setPrevStageIdx(activeStageIdx);
    setSelectedTrack(null);
  }

  // Synchronize SMIL pause/play with isPlaying
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (typeof svg.pauseAnimations === 'function' && typeof svg.unpauseAnimations === 'function') {
      try {
        if (isPlaying) {
          svg.unpauseAnimations();
        } else {
          svg.pauseAnimations();
        }
      } catch {
        // Fallback for environments lacking SMIL controls
      }
    }
  }, [isPlaying]);

  // Stage-based track selection (Stage 0 -> Blue, Stage 1 -> Red, Stage 2+ -> SecEng)
  const stageTrack: CareerTrack =
    activeStageIdx % 3 === 1 ? 'red' : activeStageIdx % 3 === 2 ? 'seceng' : 'blue';

  const currentTrackKey: CareerTrack = selectedTrack || stageTrack;
  const currentTrack = TRACKS[currentTrackKey];

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 360"
      className="w-full h-auto select-none block"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="ct-grad-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040c14" />
          <stop offset="100%" stopColor="#01050a" />
        </linearGradient>
      </defs>

      {/* Frame Background */}
      <rect x="10" y="10" width="780" height="340" rx="8" fill="url(#ct-grad-bg)" stroke="#1a334a" strokeWidth="1.5" />

      {/* Header Banner */}
      <text x="400" y="32" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="bold" fontFamily="monospace" letterSpacing="1.5">
        КАРТА ЭВОЛЮЦИИ СПЕЦИАЛИСТА ИБ // NICE FRAMEWORK MATRIX
      </text>

      {/* ================= LEVEL 3: APEX (TOP) ================= */}
      <g transform="translate(180, 44)">
        <rect x="0" y="0" width="440" height="42" rx="6" fill="#1c1602" stroke="#ffb000" strokeWidth="1.5" />
        <text x="220" y="22" textAnchor="middle" fill="#ffb000" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [APEX] LEVEL 3: PURPLE TEAM &amp; SECURITY ARCHITECT
        </text>
        <text x="220" y="36" textAnchor="middle" fill="#ffe082" fontSize="12" fontFamily="monospace">
          CISO • Lead Security Architect • Principal Consultant
        </text>
      </g>

      {/* Connecting Tree Lines from Level 2 to Level 3 */}
      <path
        d="M 140 100 L 140 80 L 320 80 L 320 86"
        fill="none"
        stroke={currentTrackKey === 'blue' ? '#00e5ff' : '#223844'}
        strokeWidth={currentTrackKey === 'blue' ? '2.5' : '1.5'}
      />
      <path
        d="M 400 100 L 400 86"
        fill="none"
        stroke={currentTrackKey === 'red' ? '#ff3366' : '#44222a'}
        strokeWidth={currentTrackKey === 'red' ? '2.5' : '1.5'}
      />
      <path
        d="M 660 100 L 660 80 L 480 80 L 480 86"
        fill="none"
        stroke={currentTrackKey === 'seceng' ? 'var(--accent)' : '#22442a'}
        strokeWidth={currentTrackKey === 'seceng' ? '2.5' : '1.5'}
      />

      {/* ================= LEVEL 2: 3 SPECIALIZATION TRACKS ================= */}
      {/* 1. BLUE TEAM TRACK BUTTON */}
      <g
        data-testid="track-blue"
        role="button"
        tabIndex={0}
        onClick={() => setSelectedTrack('blue')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedTrack('blue');
          }
        }}
        className="cursor-pointer"
        transform="translate(25, 96)"
      >
        <rect
          x="0"
          y="0"
          width="235"
          height="52"
          rx="6"
          fill={currentTrackKey === 'blue' ? '#002533' : '#00141a'}
          stroke="#00e5ff"
          strokeWidth={currentTrackKey === 'blue' ? '2.5' : '1'}
        />
        <text x="117" y="24" textAnchor="middle" fill="#00e5ff" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [SOC] BLUE TEAM
        </text>
        <text x="117" y="42" textAnchor="middle" fill="#80e5ff" fontSize="12" fontFamily="monospace">
          Мониторинг, DFIR, Защита
        </text>
      </g>

      {/* 2. RED TEAM TRACK BUTTON */}
      <g
        data-testid="track-red"
        role="button"
        tabIndex={0}
        onClick={() => setSelectedTrack('red')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedTrack('red');
          }
        }}
        className="cursor-pointer"
        transform="translate(282, 96)"
      >
        <rect
          x="0"
          y="0"
          width="235"
          height="52"
          rx="6"
          fill={currentTrackKey === 'red' ? '#330012' : '#1a000a'}
          stroke="#ff3366"
          strokeWidth={currentTrackKey === 'red' ? '2.5' : '1'}
        />
        <text x="117" y="24" textAnchor="middle" fill="#ff3366" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [RED] RED TEAM (PENTEST)
        </text>
        <text x="117" y="42" textAnchor="middle" fill="#ff99aa" fontSize="12" fontFamily="monospace">
          Взлом, Эксплойты, Оценка
        </text>
      </g>

      {/* 3. DEVSECOPS TRACK BUTTON */}
      <g
        data-testid="track-seceng"
        role="button"
        tabIndex={0}
        onClick={() => setSelectedTrack('seceng')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedTrack('seceng');
          }
        }}
        className="cursor-pointer"
        transform="translate(540, 96)"
      >
        <rect
          x="0"
          y="0"
          width="235"
          height="52"
          rx="6"
          fill={currentTrackKey === 'seceng' ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke="var(--accent)"
          strokeWidth={currentTrackKey === 'seceng' ? '2.5' : '1'}
        />
        <text x="117" y="24" textAnchor="middle" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace">
          [APPSEC] DEVSECOPS
        </text>
        <text x="117" y="42" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
          Безопасность кода &amp; Cloud
        </text>
      </g>

      {/* Dynamic Inspector Box for Selected Track */}
      <g transform="translate(25, 156)">
        <rect
          x="0"
          y="0"
          width="750"
          height="100"
          rx="6"
          fill={currentTrack.bgColor}
          stroke={currentTrack.borderColor}
          strokeWidth="1.5"
        />
        {/* Title */}
        <text x="20" y="26" fill={currentTrack.color} fontSize="14" fontWeight="bold" fontFamily="monospace">
          {currentTrack.title}
        </text>
        {/* Roles */}
        <text x="20" y="50" fill="#ffffff" fontSize="13" fontFamily="monospace">
          <tspan fill="#8899a6">Позиции: </tspan>{currentTrack.roles}
        </text>
        {/* Stack */}
        <text x="20" y="70" fill="#ffffff" fontSize="13" fontFamily="monospace">
          <tspan fill="#8899a6">Стек: </tspan>{currentTrack.stack}
        </text>
        {/* Certs */}
        <text x="20" y="90" fill="#ffb000" fontSize="13" fontWeight="bold" fontFamily="monospace">
          <tspan fill="#8899a6">Сертификации: </tspan>{currentTrack.certs}
        </text>
      </g>

      {/* Connecting Tree Lines from Level 1 to Selected Track */}
      <line x1="400" y1="262" x2="400" y2="280" stroke={currentTrack.borderColor} strokeWidth="2" strokeDasharray="3 3" />

      {/* ================= LEVEL 1: FOUNDATION (BOTTOM) ================= */}
      <g transform="translate(25, 280)">
        <rect x="0" y="0" width="750" height="56" rx="6" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="375" y="24" textAnchor="middle" fill="var(--accent)" fontSize="13" fontWeight="bold" fontFamily="monospace">
          ▲ LEVEL 1: IT &amp; CYBERSECURITY FOUNDATION (БАЗОВЫЙ УРОВЕНЬ)
        </text>
        <text x="375" y="44" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontFamily="monospace">
          Стек: Linux CLI • Модель OSI / TCP/IP • Python/Bash • Git • Базовые уязвимости OWASP
        </text>
      </g>
    </svg>
  );
};
