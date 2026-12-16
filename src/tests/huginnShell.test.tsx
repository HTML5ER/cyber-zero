import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { ConstructZero } from '../components/ConstructZero';
import { HuginnFab } from '../components/HuginnFab';
import { Header } from '../components/Header';
import { GameProvider } from '../context/GameContext';
import { useGame } from '../context/useGame';
import { HUGINN_FEED_QUOTES, HUGINN_POKE_QUOTES } from '../data/huginnDialogues';

describe('HUGINN Shell Integration (ConstructZero, HuginnFab, Header)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('ConstructZero', () => {
    it('renders standalone without GameProvider using fallback context', () => {
      const { container } = render(<ConstructZero compact screen="dashboard" />);
      const svg = container.querySelector('svg[data-emotion]');
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute('data-tier')).toBe('0');
      expect(screen.getByText(/HUGINN \/\/ RECON_AI/i)).toBeDefined();
    });

    it('renders Huginn SVG avatar and contextual quotes without Silverhand references', () => {
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" showFeedButton />
        </GameProvider>
      );

      const svgs = container.querySelectorAll('svg[data-emotion]');
      expect(svgs.length).toBeGreaterThan(0);
      expect(screen.getAllByText(/HUGINN \/\/ RECON_AI/i).length).toBeGreaterThan(0);

      const repoRoot = path.resolve(__dirname, '../..');
      const src = fs.readFileSync(path.join(repoRoot, 'src/components/ConstructZero.tsx'), 'utf8');
      expect(src).not.toMatch(/Сильверхенд|SILVERHAND|CONSTRUCT_ZERO_FRAMES|Johnny/i);
    });

    it('triggers angry/glitch poke easter egg after 5 rapid clicks on avatar', () => {
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" compact />
        </GameProvider>
      );

      const avatarBtn = screen.getByRole('button', { name: /Переключить мысль HUGINN/i });
      for (let i = 0; i < 5; i++) {
        fireEvent.click(avatarBtn);
      }

      const svg = container.querySelector('svg[data-emotion]');
      expect(['angry', 'glitch']).toContain(svg?.getAttribute('data-emotion'));

      // Skip typing so full quote text is visible
      const quoteBox = container.querySelector('p');
      if (quoteBox) fireEvent.click(quoteBox);

      const hasPokeQuote = HUGINN_POKE_QUOTES.some((q) =>
        (container.textContent || '').includes(q.slice(0, 18))
      );
      expect(hasPokeQuote).toBe(true);
    });

    it('switches to proud and shows a feed quote when clicking Пакет', () => {
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" compact showFeedButton />
        </GameProvider>
      );

      const feedBtn = screen.getByRole('button', { name: /Угостить Хугина SYN-пакетом/i });
      fireEvent.click(feedBtn);

      const svg = container.querySelector('svg[data-emotion]');
      expect(svg?.getAttribute('data-emotion')).toBe('proud');

      // Finish typing immediately
      const quoteBox = container.querySelector('p');
      if (quoteBox) fireEvent.click(quoteBox);

      const hasFeedQuote = HUGINN_FEED_QUOTES.some((q) =>
        (container.textContent || '').includes(q.slice(0, 18))
      );
      expect(hasFeedQuote).toBe(true);
    });
  });

  describe('HuginnFab', () => {
    it('is closed by default, opens on click, cycles thoughts, feeds packet, and closes on Escape', () => {
      render(
        <GameProvider>
          <HuginnFab />
        </GameProvider>
      );

      expect(screen.queryByRole('dialog')).toBeNull();

      const fabBtn = screen.getByRole('button', { name: /Открыть помощника Хугина/i });
      fireEvent.click(fabBtn);

      const dialog = screen.getByRole('dialog', { name: /HUGINN \/\/ RECON_AI/i });
      expect(dialog).toBeDefined();

      const nextBtn = screen.getByRole('button', { name: /Ещё мысль/i });
      fireEvent.click(nextBtn);

      const feedBtn = screen.getByRole('button', { name: /Угостить пакетом/i });
      fireEvent.click(feedBtn);

      const dialogSvg = dialog.querySelector('svg[data-emotion]');
      expect(dialogSvg?.getAttribute('data-emotion')).toBe('proud');

      const hasFeedQuote = HUGINN_FEED_QUOTES.some((q) =>
        (dialog.textContent || '').includes(q)
      );
      expect(hasFeedQuote).toBe(true);

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('shows attention pulse dot when HP <= 2', () => {
      const LowHpWrapper: React.FC = () => {
        const { deductLife } = useGame();
        React.useEffect(() => {
          deductLife();
          deductLife();
          deductLife();
        }, [deductLife]);
        return <HuginnFab />;
      };

      render(
        <GameProvider>
          <LowHpWrapper />
        </GameProvider>
      );

      expect(screen.getByTestId('huginn-attention-dot')).toBeDefined();
    });
  });

  describe('Header', () => {
    it('renders Huginn SVG avatar inside the brand button', () => {
      render(
        <GameProvider>
          <Header />
        </GameProvider>
      );

      const brandBtn = screen.getByRole('button', {
        name: /Перейти на главную панель CYBER\/\/ZERO/i
      });
      const svg = brandBtn.querySelector('svg[data-emotion]');
      expect(svg).not.toBeNull();
      expect(svg?.getAttribute('width')).toBe('32');
    });
  });
});
