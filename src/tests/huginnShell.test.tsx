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
      const avatar = container.querySelector('[role="img"][data-emotion]');
      expect(avatar).not.toBeNull();
      expect(avatar?.getAttribute('data-tier')).toBe('0');
      expect(screen.getByText(/^Huginn$/)).toBeDefined();
    });

    it('renders Huginn studio avatar and contextual quotes without Silverhand or terminal cosplay slop', () => {
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" showFeedButton />
        </GameProvider>
      );

      const avatars = container.querySelectorAll('[role="img"][data-emotion]');
      expect(avatars.length).toBeGreaterThan(0);
      expect(screen.getAllByText(/^Huginn$/).length).toBeGreaterThan(0);

      const repoRoot = path.resolve(__dirname, '../..');
      const src = fs.readFileSync(path.join(repoRoot, 'src/components/ConstructZero.tsx'), 'utf8');
      expect(src).not.toMatch(/Сильверхенд|SILVERHAND|CONSTRUCT_ZERO_FRAMES|Johnny/i);
      expect(src).not.toMatch(/animate-pulse|animate-blink|transition-all/);
    });

    it('triggers angry/glitch poke easter egg after 5 rapid clicks on avatar', () => {
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" compact />
        </GameProvider>
      );

      const avatarBtn = screen.getByRole('button', { name: /Переключить мысль Huginn/i });
      for (let i = 0; i < 5; i++) {
        fireEvent.click(avatarBtn);
      }

      const avatar = container.querySelector('[role="img"][data-emotion]');
      expect(['angry', 'glitch']).toContain(avatar?.getAttribute('data-emotion'));

      const hasPokeQuote = HUGINN_POKE_QUOTES.some((q) =>
        (container.textContent || '').includes(q.slice(0, 18))
      );
      expect(hasPokeQuote).toBe(true);
    });

    it('switches to proud and shows a feed quote immediately when clicking Пакет', () => {
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" compact showFeedButton />
        </GameProvider>
      );

      const feedBtn = screen.getByRole('button', { name: /Угостить Хугина SYN-пакетом/i });
      fireEvent.click(feedBtn);

      const avatar = container.querySelector('[role="img"][data-emotion]');
      expect(avatar?.getAttribute('data-emotion')).toBe('proud');

      const hasFeedQuote = HUGINN_FEED_QUOTES.some((q) =>
        (container.textContent || '').includes(q.slice(0, 18))
      );
      expect(hasFeedQuote).toBe(true);
    });

    it('renders full quote immediately without line-clamp truncation or typing delay', () => {
      const longMessage =
        'Первый рабочий день в системе. Нажмите «Продолжить операцию», чтобы начать разбор активного модуля.';
      const { container } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" compact customMessage={longMessage} />
        </GameProvider>
      );

      const quoteParagraph = container.querySelector('p');
      expect(quoteParagraph).not.toBeNull();
      expect(quoteParagraph?.className).not.toMatch(/\bline-clamp-/);
      expect(quoteParagraph?.textContent).toContain(longMessage);
    });

    it('allows Refresh button to advance past customMessage and restores when customMessage prop changes', () => {
      const firstCustom =
        'Первый рабочий день в системе. Нажмите «Продолжить операцию», чтобы начать разбор активного модуля.';
      const secondCustom =
        'Ошибка в протоколе. Проверьте правильный ответ и подробный разбор ниже.';

      const { container, rerender } = render(
        <GameProvider>
          <ConstructZero screen="dashboard" compact customMessage={firstCustom} />
        </GameProvider>
      );

      const quoteParagraph = () => container.querySelector('p');
      const refreshBtn = screen.getByRole('button', { name: /Перезагрузить мысль Huginn/i });

      expect(quoteParagraph()?.textContent).toContain(firstCustom);

      // Clicking refresh dismisses customMessage and switches to a contextual quote
      fireEvent.click(refreshBtn);
      expect(quoteParagraph()?.textContent).not.toContain(firstCustom);
      expect((quoteParagraph()?.textContent || '').trim().length).toBeGreaterThan(10);

      // Updating customMessage prop restores customMessage display
      rerender(
        <GameProvider>
          <ConstructZero screen="dashboard" compact customMessage={secondCustom} />
        </GameProvider>
      );
      expect(quoteParagraph()?.textContent).toContain(secondCustom);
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

      const dialog = screen.getByRole('dialog', { name: /Huginn — помощник/i });
      expect(dialog).toBeDefined();

      const nextBtn = screen.getByRole('button', { name: /Ещё мысль/i });
      fireEvent.click(nextBtn);

      const feedBtn = screen.getByRole('button', { name: /Угостить пакетом/i });
      fireEvent.click(feedBtn);

      const dialogAvatar = dialog.querySelector('[role="img"][data-emotion]');
      expect(dialogAvatar?.getAttribute('data-emotion')).toBe('proud');

      const hasFeedQuote = HUGINN_FEED_QUOTES.some((q) =>
        (dialog.textContent || '').includes(q)
      );
      expect(hasFeedQuote).toBe(true);

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('shows calm static attention dot when HP <= 2', () => {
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

      const dot = screen.getByTestId('huginn-attention-dot');
      expect(dot).toBeDefined();
      expect(dot.className).not.toContain('animate-pulse');
    });
  });

  describe('Header', () => {
    it('renders Huginn minimal geometric SVG mark inside the brand button', () => {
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
      expect(svg?.getAttribute('data-variant')).toBe('mark');
    });
  });
});
