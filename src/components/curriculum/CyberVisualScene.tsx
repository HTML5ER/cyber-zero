import React, { useRef, useEffect } from 'react';
import type { SceneArchetype } from './cyberSceneDetector';
import { WormVsVirusBlueprint } from './blueprints/WormVsVirusBlueprint';
import { CareerTreeBlueprint } from './blueprints/CareerTreeBlueprint';
import { StuxnetScadaBlueprint } from './blueprints/StuxnetScadaBlueprint';
import { EncapsulationOsiBlueprint } from './blueprints/EncapsulationOsiBlueprint';
import { ArpMitmBlueprint } from './blueprints/ArpMitmBlueprint';
import { SshPivotingBlueprint } from './blueprints/SshPivotingBlueprint';
import { PrivescTokenBlueprint } from './blueprints/PrivescTokenBlueprint';
import { PerimeterSocBlueprint } from './blueprints/PerimeterSocBlueprint';

interface CyberVisualSceneProps {
  archetype: SceneArchetype;
  activeStageIdx: number;
  totalStages: number;
  isPlaying: boolean;
  lessonTitle?: string;
}

interface Particle {
  x: number;
  y: number;
  speed: number;
  radius: number;
}

const DEFAULT_ACCENT_RGB = '234, 136, 70';

export const CyberVisualScene: React.FC<CyberVisualSceneProps> = ({
  archetype,
  activeStageIdx,
  totalStages,
  isPlaying,
  lessonTitle
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Persistent canvas animation state across pause/play toggles (deterministic seed, no impure call during render)
  const particlesRef = useRef<Particle[]>([
    { x: 45, y: 30, speed: 0.6, radius: 1.2 },
    { x: 120, y: 150, speed: 0.8, radius: 1.5 },
    { x: 210, y: 280, speed: 0.4, radius: 0.9 },
    { x: 290, y: 90, speed: 0.9, radius: 1.4 },
    { x: 340, y: 210, speed: 0.5, radius: 1.1 },
    { x: 410, y: 320, speed: 0.7, radius: 1.3 },
    { x: 480, y: 40, speed: 0.4, radius: 0.8 },
    { x: 530, y: 180, speed: 0.9, radius: 1.5 },
    { x: 600, y: 270, speed: 0.6, radius: 1.0 },
    { x: 670, y: 110, speed: 0.8, radius: 1.4 },
    { x: 740, y: 230, speed: 0.5, radius: 1.2 },
    { x: 780, y: 340, speed: 0.7, radius: 1.1 },
    { x: 80, y: 220, speed: 0.4, radius: 0.9 },
    { x: 160, y: 310, speed: 0.9, radius: 1.5 },
    { x: 240, y: 70, speed: 0.6, radius: 1.0 },
    { x: 380, y: 140, speed: 0.8, radius: 1.3 },
    { x: 450, y: 250, speed: 0.5, radius: 1.1 },
    { x: 580, y: 80, speed: 0.7, radius: 1.2 },
    { x: 650, y: 190, speed: 0.4, radius: 0.9 },
    { x: 720, y: 300, speed: 0.8, radius: 1.4 }
  ]);
  const scanLineYRef = useRef<number>(0);
  const accentRgbRef = useRef<string>(DEFAULT_ACCENT_RGB);

  // Pause / Unpause SVG SMIL animations on child SVG element
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const svg = container.querySelector('svg');
    if (svg && typeof svg.pauseAnimations === 'function' && typeof svg.unpauseAnimations === 'function') {
      try {
        if (isPlaying) {
          svg.unpauseAnimations();
        } else {
          svg.pauseAnimations();
        }
      } catch {
        // Fallback for environments where pauseAnimations is not supported
      }
    }
  }, [isPlaying, archetype, activeStageIdx]);

  // Background HTML5 Canvas with Subtle Instrument Grid & Telemetry Sweep (JSDOM-safe)
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    let animId: number;
    const particles = particlesRef.current;

    const readAccentRgb = () => {
      const target = containerRef.current ?? document.documentElement;
      const val = getComputedStyle(target).getPropertyValue('--accent-rgb').trim();
      accentRgbRef.current = val || DEFAULT_ACCENT_RGB;
    };

    readAccentRgb();

    const render = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, 800, 360);
      const rgb = accentRgbRef.current;

      // Subtle engineering coordinate grid
      ctx.strokeStyle = `rgba(${rgb}, 0.04)`;
      ctx.lineWidth = 1;
      for (let x = 0; x < 800; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 360);
        ctx.stroke();
      }
      for (let y = 0; y < 360; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(800, y);
        ctx.stroke();
      }

      // Quiet telemetry sweep line
      ctx.strokeStyle = `rgba(${rgb}, 0.08)`;
      ctx.beginPath();
      ctx.moveTo(0, scanLineYRef.current);
      ctx.lineTo(800, scanLineYRef.current);
      ctx.stroke();

      // Restrained instrument particles
      ctx.fillStyle = `rgba(${rgb}, 0.18)`;
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        if (isPlaying) {
          p.y -= p.speed;
          if (p.y < 0) {
            p.y = 360;
            p.x = Math.random() * 800;
          }
        }
      }

      if (isPlaying) {
        scanLineYRef.current = (scanLineYRef.current + 1.0) % 360;
        animId = requestAnimationFrame(render);
      }
    };

    render();

    const observer = new MutationObserver(() => {
      readAccentRgb();
      if (!isPlaying) {
        render();
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });

    return () => {
      observer.disconnect();
      if (animId) {
        cancelAnimationFrame(animId);
      }
    };
  }, [isPlaying, archetype]);

  const blueprintProps = {
    activeStageIdx,
    totalStages,
    isPlaying,
    lessonTitle
  };

  const renderBlueprint = () => {
    switch (archetype) {
      case 'worm_vs_virus':
        return <WormVsVirusBlueprint {...blueprintProps} />;
      case 'career_tree':
        return <CareerTreeBlueprint {...blueprintProps} />;
      case 'stuxnet_scada':
        return <StuxnetScadaBlueprint {...blueprintProps} />;
      case 'encapsulation_osi':
        return <EncapsulationOsiBlueprint {...blueprintProps} />;
      case 'arp_mitm':
        return <ArpMitmBlueprint {...blueprintProps} />;
      case 'ssh_pivoting':
        return <SshPivotingBlueprint {...blueprintProps} />;
      case 'privesc_token':
        return <PrivescTokenBlueprint {...blueprintProps} />;
      case 'perimeter_soc':
      default:
        return <PerimeterSocBlueprint {...blueprintProps} />;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[800/360] max-h-[440px] rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-terminal)]"
    >
      {/* Background HTML5 Canvas Layer */}
      <canvas
        ref={canvasRef}
        width={800}
        height={360}
        className="pointer-events-none absolute inset-0 w-full h-full block z-0"
      />

      {/* Foreground Interactive SVG Blueprint Layer */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {renderBlueprint()}
      </div>
    </div>
  );
};
