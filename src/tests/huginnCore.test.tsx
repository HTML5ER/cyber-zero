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
        expect(res.badgeText).not.toContain('!');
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

    it('supports all screens and specialization tracks with calm copy (zero exclamation marks)', () => {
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
          expect(res.badgeText).not.toContain('!');
          for (const q of res.quotes) {
            expect(q).not.toContain('!');
          }
        }
      }
    });

    it('provides 5+ escalating poke quotes and 5+ feed quotes without exclamation shouting', () => {
      expect(HUGINN_POKE_QUOTES.length).toBeGreaterThanOrEqual(5);
      expect(HUGINN_FEED_QUOTES.length).toBeGreaterThanOrEqual(5);
      for (const q of [...HUGINN_POKE_QUOTES, ...HUGINN_FEED_QUOTES]) {
        expect(q).not.toContain('!');
      }
    });
  });

  describe('HuginnAvatar Component (Obsidian Studio Portrait + Geometric Mark)', () => {
    it('renders all 6 emotions with role="img", data-emotion, studio portrait img, and state cues', () => {
      const emotions: HuginnEmotion[] = ['idle', 'talking', 'proud', 'thinking', 'angry', 'glitch'];
      const expectedVariants: Record<HuginnEmotion, string> = {
        idle: 'calm',
        talking: 'calm',
        thinking: 'calm',
        proud: 'proud',
        angry: 'alert',
        glitch: 'alert'
      };

      for (const emotion of emotions) {
        const { container } = render(<HuginnAvatar emotion={emotion} size="md" />);
        const root = container.querySelector('[role="img"]');
        expect(root).not.toBeNull();
        expect(root?.getAttribute('data-emotion')).toBe(emotion);
        expect(root?.getAttribute('data-variant')).toBe(expectedVariants[emotion]);
        expect(root?.getAttribute('aria-label')).toContain('Huginn');

        const img = root?.querySelector('img');
        expect(img).not.toBeNull();
        expect(img?.getAttribute('src')).toBeTruthy();

        const overlaySvg = root?.querySelector('svg[data-emotion]');
        expect(overlaySvg).not.toBeNull();
        expect(overlaySvg?.querySelector(`[data-state-cue="${emotion}"]`)).not.toBeNull();
      }

      const alertRoot = render(<HuginnAvatar emotion="angry" />).container.querySelector('[role="img"]');
      expect(alertRoot?.querySelector('[data-alert-bar="true"]')).not.toBeNull();

      const glitchRoot = render(<HuginnAvatar emotion="glitch" />).container.querySelector('[role="img"]');
      expect(glitchRoot?.querySelector('[data-alert-bar="true"]')).not.toBeNull();
    });

    it('renders progressive rank tiers (0..3) and upgrades Tier 3 to sovereign portrait', () => {
      const tier0 = render(<HuginnAvatar rank="trainee" />).container.querySelector('[role="img"]');
      expect(tier0?.getAttribute('data-tier')).toBe('0');
      expect(tier0?.getAttribute('data-variant')).toBe('calm');
      expect(tier0?.querySelector('[data-tier-indicator="0"]')).not.toBeNull();

      const tier1 = render(<HuginnAvatar rank="threat_hunter" />).container.querySelector('[role="img"]');
      expect(tier1?.getAttribute('data-tier')).toBe('1');
      expect(tier1?.querySelector('[data-tier-indicator="1"]')).not.toBeNull();

      const tier2 = render(<HuginnAvatar rank="incident_responder" />).container.querySelector('[role="img"]');
      expect(tier2?.getAttribute('data-tier')).toBe('2');
      expect(tier2?.querySelector('[data-tier-indicator="2"]')).not.toBeNull();

      const tier3 = render(<HuginnAvatar rank="secops_commander" />).container.querySelector('[role="img"]');
      expect(tier3?.getAttribute('data-tier')).toBe('3');
      expect(tier3?.getAttribute('data-variant')).toBe('sovereign');
      expect(tier3?.querySelector('[data-tier-indicator="3"]')).not.toBeNull();
    });

    it('applies track accent CSS variables, pixel sizes, and renders minimal geometric SVG for xs', () => {
      const blueSvg = render(<HuginnAvatar track="blue" size="lg" />).container.querySelector('svg');
      expect(blueSvg?.getAttribute('width')).toBe('116');
      expect(blueSvg?.innerHTML).toContain('var(--status-info)');

      const redSvg = render(<HuginnAvatar track="red" size="sm" />).container.querySelector('svg');
      expect(redSvg?.getAttribute('width')).toBe('48');
      expect(redSvg?.innerHTML).toContain('var(--status-danger)');

      const purpleXs = render(<HuginnAvatar track="purple" size="xs" />).container.querySelector('svg');
      expect(purpleXs?.getAttribute('width')).toBe('32');
      expect(purpleXs?.getAttribute('aria-hidden')).toBe('true');
      expect(purpleXs?.getAttribute('data-variant')).toBe('mark');
      expect(purpleXs?.innerHTML).toContain('var(--status-warn)');
    });
  });

  describe('Lore & Design Hygiene', () => {
    const repoRoot = path.resolve(__dirname, '../..');

    it('contains zero Silverhand references and zero looping mascot slop animations', () => {
      const dialogueSrc = fs.readFileSync(path.join(repoRoot, 'src/data/huginnDialogues.ts'), 'utf8');
      const avatarSrc = fs.readFileSync(path.join(repoRoot, 'src/components/HuginnAvatar.tsx'), 'utf8');

      expect(dialogueSrc).not.toMatch(/Сильверхенд|SILVERHAND|Johnny/i);
      expect(avatarSrc).not.toMatch(/Сильверхенд|SILVERHAND|Johnny/i);
      expect(avatarSrc).not.toMatch(/huginn-(breathe|blink|beak|scan-spin|glitch)|hover:scale/);
    });
  });
});
