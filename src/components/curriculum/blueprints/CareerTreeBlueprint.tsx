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
  borderColor: string;
}

const TRACKS: Record<CareerTrack, TrackDetails> = {
  blue: {
    title: 'Blue Team — Defense & SOC',
    badge: 'Defender',
    roles: 'SOC Analyst L1-L3 · Incident Responder · Threat Hunter',
    stack: 'Splunk, ELK, CrowdStrike EDR, Wireshark, Volatility, Suricata',
    certs: 'BTL1 · CySA+ · GCIA · GCIH',
    color: 'var(--status-info)',
    borderColor: 'var(--status-info)'
  },
  red: {
    title: 'Red Team — Offensive & Pentest',
    badge: 'Attacker',
    roles: 'Junior Pentester · Red Teamer · Exploit Developer',
    stack: 'Metasploit, Burp Suite Pro, Cobalt Strike, BloodHound, NetExec',
    certs: 'eJPT · OSCP · CRTO · OSWE',
    color: 'var(--status-danger)',
    borderColor: 'var(--status-danger)'
  },
  seceng: {
    title: 'DevSecOps — AppSec & Cloud',
    badge: 'Builder',
    roles: 'DevSecOps Engineer · AppSec Auditor · Cloud Sec Architect',
    stack: 'GitLab CI, Snyk, Semgrep, Trivy, Terraform, AWS IAM, K8s Falco',
    certs: 'AWS Security · CKS · CISSP',
    color: 'var(--accent)',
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
      {/* Instrument Plate */}
      <rect
        x="10"
        y="10"
        width="780"
        height="340"
        rx="12"
        fill="var(--bg-base)"
        stroke="var(--border-subtle)"
        strokeWidth="1"
      />
      <line x1="24" y1="39" x2="776" y2="39" stroke="var(--border-subtle)" strokeWidth="1" />

      {/* Header Banner */}
      <text
        x="400"
        y="30"
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize="13"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        Карта эволюции специалиста ИБ — матрица NICE
      </text>

      {/* ================= LEVEL 3: APEX (TOP) ================= */}
      <g transform="translate(180, 46)">
        <rect
          x="0"
          y="0"
          width="440"
          height="42"
          rx="8"
          fill="var(--bg-surface)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <rect x="0" y="6" width="2.5" height="30" rx="1" fill="var(--status-warn)" />
        <text
          x="220"
          y="19"
          textAnchor="middle"
          fill="var(--status-warn)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Уровень 3 · Purple Team и архитектор ИБ
        </text>
        <text
          x="220"
          y="35"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          CISO · Lead Security Architect · Principal Consultant
        </text>
      </g>

      {/* Connecting Tree Lines from Level 2 to Level 3 */}
      <path
        d="M 142 98 L 142 92 L 320 92 L 320 88"
        fill="none"
        stroke={currentTrackKey === 'blue' ? 'var(--status-info)' : 'var(--border-strong)'}
        strokeWidth={currentTrackKey === 'blue' ? '1.5' : '1'}
      />
      <path
        d="M 400 98 L 400 88"
        fill="none"
        stroke={currentTrackKey === 'red' ? 'var(--status-danger)' : 'var(--border-strong)'}
        strokeWidth={currentTrackKey === 'red' ? '1.5' : '1'}
      />
      <path
        d="M 658 98 L 658 92 L 480 92 L 480 88"
        fill="none"
        stroke={currentTrackKey === 'seceng' ? 'var(--accent)' : 'var(--border-strong)'}
        strokeWidth={currentTrackKey === 'seceng' ? '1.5' : '1'}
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
        transform="translate(25, 98)"
      >
        <rect
          x="0"
          y="0"
          width="235"
          height="50"
          rx="8"
          fill={currentTrackKey === 'blue' ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentTrackKey === 'blue' ? 'var(--status-info)' : 'var(--border-subtle)'}
          strokeWidth={currentTrackKey === 'blue' ? '1.5' : '1'}
        />
        {currentTrackKey === 'blue' && (
          <rect x="0" y="8" width="2.5" height="34" rx="1" fill="var(--status-info)" />
        )}
        <text
          x="117"
          y="22"
          textAnchor="middle"
          fill="var(--status-info)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          SOC · Blue Team
        </text>
        <text
          x="117"
          y="40"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Мониторинг, DFIR, защита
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
        transform="translate(282, 98)"
      >
        <rect
          x="0"
          y="0"
          width="235"
          height="50"
          rx="8"
          fill={currentTrackKey === 'red' ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentTrackKey === 'red' ? 'var(--status-danger)' : 'var(--border-subtle)'}
          strokeWidth={currentTrackKey === 'red' ? '1.5' : '1'}
        />
        {currentTrackKey === 'red' && (
          <rect x="0" y="8" width="2.5" height="34" rx="1" fill="var(--status-danger)" />
        )}
        <text
          x="117"
          y="22"
          textAnchor="middle"
          fill="var(--status-danger)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          RED · Red Team (Pentest)
        </text>
        <text
          x="117"
          y="40"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Взлом, эксплойты, аудит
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
        transform="translate(540, 98)"
      >
        <rect
          x="0"
          y="0"
          width="235"
          height="50"
          rx="8"
          fill={currentTrackKey === 'seceng' ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
          stroke={currentTrackKey === 'seceng' ? 'var(--accent)' : 'var(--border-subtle)'}
          strokeWidth={currentTrackKey === 'seceng' ? '1.5' : '1'}
        />
        {currentTrackKey === 'seceng' && (
          <rect x="0" y="8" width="2.5" height="34" rx="1" fill="var(--accent)" />
        )}
        <text
          x="117"
          y="22"
          textAnchor="middle"
          fill="var(--accent)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          AppSec · DevSecOps
        </text>
        <text
          x="117"
          y="40"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Безопасность кода и Cloud
        </text>
      </g>

      {/* Dynamic Inspector Box for Selected Track */}
      <g transform="translate(25, 158)">
        <rect
          x="0"
          y="0"
          width="750"
          height="100"
          rx="8"
          fill="var(--bg-surface)"
          stroke={currentTrack.borderColor}
          strokeWidth="1.5"
        />
        <rect x="0" y="10" width="3" height="80" rx="1" fill={currentTrack.color} />

        {/* Title */}
        <text
          x="20"
          y="26"
          fill={currentTrack.color}
          fontSize="14"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          {currentTrack.title}
        </text>
        {/* Roles */}
        <text x="20" y="49" fill="var(--text-primary)" fontSize="13" fontFamily="var(--font-sans)">
          <tspan fill="var(--text-muted)">Позиции: </tspan>
          {currentTrack.roles}
        </text>
        {/* Stack */}
        <text x="20" y="69" fill="var(--text-primary)" fontSize="13" fontFamily="var(--font-mono)">
          <tspan fill="var(--text-muted)" fontFamily="var(--font-sans)">Стек: </tspan>
          {currentTrack.stack}
        </text>
        {/* Certs */}
        <text
          x="20"
          y="89"
          fill="var(--status-warn)"
          fontSize="13"
          fontWeight="500"
          fontFamily="var(--font-mono)"
        >
          <tspan fill="var(--text-muted)" fontFamily="var(--font-sans)">Сертификации: </tspan>
          {currentTrack.certs}
        </text>
      </g>

      {/* Connecting Tree Line from Level 1 to Selected Track */}
      <line
        x1="400"
        y1="258"
        x2="400"
        y2="280"
        stroke={currentTrack.borderColor}
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />

      {/* ================= LEVEL 1: FOUNDATION (BOTTOM) ================= */}
      <g transform="translate(25, 280)">
        <rect
          x="0"
          y="0"
          width="750"
          height="56"
          rx="8"
          fill="var(--bg-terminal)"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />
        <text
          x="375"
          y="23"
          textAnchor="middle"
          fill="var(--accent)"
          fontSize="13"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          Уровень 1 · Базовый фундамент ИТ и ИБ
        </text>
        <text
          x="375"
          y="43"
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="12"
          fontFamily="var(--font-sans)"
        >
          Стек: Linux CLI · Модель OSI / TCP-IP · Python/Bash · Git · Базовые уязвимости OWASP
        </text>
      </g>
    </svg>
  );
};
