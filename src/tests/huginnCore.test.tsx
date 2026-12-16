import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { HuginnAvatar } from '../components/HuginnAvatar';
import {
  HUGINN_EVOLUTION_TIERS,
  HUGINN_FEED_QUOTES,
  HUGINN_POKE_QUOTES,
  getHuginnTier,
  getHuginnTierInfo,
  mapLegacyEmotion,
  resolveHuginnContext,
  type HuginnEmotion,
  type HuginnEvent,
  type HuginnScreenContext
} from '../data/huginnDialogues';
import type { SpecializationTrack, UserRank } from '../types';

describe('HUGINN Core Mascot & Dialogue Engine', () => {
  describe('Evolution Tiers & Rank Mapping', () => {
    it('defines 4 evolution tiers (0..3) with Russian titles and gear', () => {
      expect(HUGINN_EVOLUTION_TIERS).toHaveLength(4);
      expect(HUGINN_EVOLUTION_TIERS.map((t) => t.tier)).toEqual([0, 1, 2, 3]);
      expect(HUGINN_EVOLUTION_TIERS[0].titleRu).toBe('Базовый Разведчик');
      expect(HUGINN_EVOLUTION_TIERS[1].titleRu).toBe('Перехватчик Сигналов');
      expect(HUGINN_EVOLUTION_TIERS[2].titleRu).toBe('Тактический Визор');
      expect(HUGINN_EVOLUTION_TIERS[3].titleRu).toBe('Root Sovereign');
    });

    it('maps L0–L6 canonical and legacy ranks to tiers 0–3', () => {
      const cases: Array<[UserRank | undefined, number]> = [
        [undefined, 0],
        ['trainee', 0],
        ['Lurker', 0],
        ['junior_analyst', 0],
        ['Script Kiddie', 0],
        ['threat_hunter', 1],
        ['Packet Sniffer', 1],
        ['network_defender', 1],
        ['Byte Operator', 1],
        ['incident_responder', 2],
        ['Penetration Tester', 2],
        ['security_architect', 2],
        ['Security Architect', 2],
        ['secops_commander', 3],
        ['Ghost in the Shell', 3]
      ];

      for (const [rank, expectedTier] of cases) {
        expect(getHuginnTier(rank)).toBe(expectedTier);
        expect(getHuginnTierInfo(rank).tier).toBe(expectedTier);
      }
    });
  });

  describe('Legacy Emotion Mapper', () => {
    it('maps grinning -> proud, passes valid emotions, and defaults unknown to idle', () => {
      expect(mapLegacyEmotion('grinning')).toBe('proud');
      expect(mapLegacyEmotion(undefined)).toBe('idle');
      expect(mapLegacyEmotion('unknown_mood')).toBe('idle');

      const valid: HuginnEmotion[] = ['idle', 'talking', 'proud', 'thinking', 'angry', 'glitch'];
      for (const emotion of valid) {
        expect(mapLegacyEmotion(emotion)).toBe(emotion);
      }
    });
  });

  describe('resolveHuginnContext Priority & Content', () => {
    it('prioritizes explicit event over low HP and zero streak', () => {
      const events: HuginnEvent[] = [
        'win',
        'fail',
        'exam_pass',
        'exam_fail',
        'case_approved',
        'case_rejected',
        'blitz_win',
        'blitz_timeout'
      ];

      for (const event of events) {
        const res = resolveHuginnContext({
          event,
          lives: 1,
          streak: 0,
          screen: 'dashboard'
        });
        expect(res.quotes.length).toBeGreaterThan(0);
        expect(res.badgeText.length).toBeGreaterThan(0);
      }

      expect(resolveHuginnContext({ event: 'win', lives: 1, streak: 0 }).emotion).toBe('proud');
      expect(resolveHuginnContext({ event: 'exam_pass', lives: 1 }).emotion).toBe('proud');
      expect(resolveHuginnContext({ event: 'fail', streak: 5 }).emotion).toBe('angry');
      expect(resolveHuginnContext({ event: 'blitz_timeout', streak: 5 }).emotion).toBe('glitch');
    });

    it('prioritizes low HP (lives <= 2) over zero streak', () => {
      const critical = resolveHuginnContext({ lives: 1, streak: 0, screen: 'roadmap' });
      expect(critical.needsAttention).toBe(true);
      expect(critical.emotion).toBe('glitch');

      const low = resolveHuginnContext({ lives: 2, streak: 0, screen: 'roadmap' });
      expect(low.needsAttention).toBe(true);
      expect(low.emotion).toBe('angry');
    });

    it('flags streak === 0 with thinking emotion and logrotate humor', () => {
      const res = resolveHuginnContext({ lives: 5, streak: 0, screen: 'dashboard' });
      expect(res.needsAttention).toBe(true);
      expect(res.emotion).toBe('thinking');
      expect(res.quotes.join(' ')).toContain('logrotate');
    });

    it('includes high streak praise when streak >= 3', () => {
      const res = resolveHuginnContext({
        lives: 5,
        streak: 7,
        screen: 'dashboard',
        completedCount: 4
      });
      expect(res.needsAttention).toBe(false);
      expect(res.emotion).toBe('proud');
      expect(res.quotes.join(' ')).toContain('7');
    });

    it('supports all screens and specialization tracks', () => {
      const screens: HuginnScreenContext[] = [
        'dashboard',
        'roadmap',
        'incidents',
        'blitz',
        'profile',
        'lesson',
        'global'
      ];
      const tracks: SpecializationTrack[] = ['core', 'blue', 'red', 'purple'];

      for (const screen of screens) {
        for (const selectedTrack of tracks) {
          const res = resolveHuginnContext({
            lives: 5,
            streak: 2,
            screen,
            selectedTrack
          });
          expect(res.quotes.length).toBeGreaterThan(0);
          expect(res.badgeText.length).toBeGreaterThan(0);
        }
      }
    });

    it('provides 5+ escalating poke quotes and 5+ feed quotes', () => {
      expect(HUGINN_POKE_QUOTES.length).toBeGreaterThanOrEqual(5);
      expect(HUGINN_FEED_QUOTES.length).toBeGreaterThanOrEqual(5);
    });
  });

  describe('HuginnAvatar Component', () => {
    it('renders all 6 emotions with data-emotion attribute and distinct SVG geometry', () => {
      const emotions: HuginnEmotion[] = ['idle', 'talking', 'proud', 'thinking', 'angry', 'glitch'];
      const markups: string[] = [];
      for (const emotion of emotions) {
        const { container } = render(<HuginnAvatar emotion={emotion} size="md" />);
        const svg = container.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute('data-emotion')).toBe(emotion);
        expect(svg?.getAttribute('role')).toBe('img');
        expect(svg?.getAttribute('aria-label')).toContain('HUGINN // RECON_AI');
        markups.push(svg?.innerHTML ?? '');
      }
      expect(new Set(markups).size).toBe(6);

      const talkingSvg = render(<HuginnAvatar emotion="talking" />).container.querySelector('svg');
      expect(talkingSvg?.querySelector('.huginn-beak')).not.toBeNull();
      expect(talkingSvg?.querySelector('[data-emotion-hook="talking"]')).not.toBeNull();

      const thinkingSvg = render(<HuginnAvatar emotion="thinking" />).container.querySelector('svg');
      expect(thinkingSvg?.querySelector('[data-emotion-hook="thinking"]')).not.toBeNull();

      const glitchSvg = render(<HuginnAvatar emotion="glitch" />).container.querySelector('svg');
      expect(glitchSvg?.classList.contains('huginn-glitch')).toBe(true);
      expect(glitchSvg?.querySelector('[data-glitch-overlay="true"]')).not.toBeNull();
    });

    it('renders progressive rank gear for all 4 evolution tiers (L0 -> L6)', () => {
      const tier0 = render(<HuginnAvatar rank="trainee" />).container.querySelector('svg');
      expect(tier0?.getAttribute('data-tier')).toBe('0');
      expect(tier0?.querySelector('[data-tier-gear="antenna"]')).toBeNull();
      expect(tier0?.querySelector('[data-tier-gear="visor"]')).toBeNull();
      expect(tier0?.querySelector('[data-tier-gear="crown"]')).toBeNull();

      const tier1 = render(<HuginnAvatar rank="threat_hunter" />).container.querySelector('svg');
      expect(tier1?.getAttribute('data-tier')).toBe('1');
      expect(tier1?.querySelector('[data-tier-gear="antenna"]')).not.toBeNull();
      expect(tier1?.querySelector('[data-tier-gear="visor"]')).toBeNull();

      const tier2 = render(<HuginnAvatar rank="incident_responder" />).container.querySelector('svg');
      expect(tier2?.getAttribute('data-tier')).toBe('2');
      expect(tier2?.querySelector('[data-tier-gear="antenna"]')).not.toBeNull();
      expect(tier2?.querySelector('[data-tier-gear="visor"]')).not.toBeNull();
      expect(tier2?.querySelector('[data-tier-gear="crown"]')).toBeNull();

      const tier3 = render(<HuginnAvatar rank="secops_commander" />).container.querySelector('svg');
      expect(tier3?.getAttribute('data-tier')).toBe('3');
      expect(tier3?.querySelector('[data-tier-gear="antenna"]')).not.toBeNull();
      expect(tier3?.querySelector('[data-tier-gear="visor"]')).not.toBeNull();
      expect(tier3?.querySelector('[data-tier-gear="crown"]')).not.toBeNull();
    });

    it('applies track accent CSS variables and pixel sizes', () => {
      const blueSvg = render(<HuginnAvatar track="blue" size="lg" />).container.querySelector('svg');
      expect(blueSvg?.getAttribute('width')).toBe('116');
      expect(blueSvg?.innerHTML).toContain('var(--status-info)');

      const redSvg = render(<HuginnAvatar track="red" size="sm" />).container.querySelector('svg');
      expect(redSvg?.getAttribute('width')).toBe('48');
      expect(redSvg?.innerHTML).toContain('var(--status-danger)');

      const purpleSvg = render(<HuginnAvatar track="purple" size="xs" />).container.querySelector('svg');
      expect(purpleSvg?.getAttribute('width')).toBe('32');
      expect(purpleSvg?.getAttribute('aria-hidden')).toBe('true');
      expect(purpleSvg?.innerHTML).toContain('var(--status-warn)');
    });
  });

  describe('Lore & Design Hygiene', () => {
    const repoRoot = path.resolve(__dirname, '../..');

    it('contains zero Silverhand references in huginnDialogues.ts and HuginnAvatar.tsx', () => {
      const files = [
        path.join(repoRoot, 'src/data/huginnDialogues.ts'),
        path.join(repoRoot, 'src/components/HuginnAvatar.tsx')
      ];
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        expect(content).not.toMatch(/Сильверхенд|SILVERHAND|Johnny/i);
      }
    });
  });
});
