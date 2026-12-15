import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MODULE_04_DATA } from '../data/module04Data';
import { generateCaseLogs } from '../utils/logGenerator';
import type { CurriculumModule } from '../types';

describe('Phase 4 Design & Engine Contracts', () => {
  describe('ModularLessonPlayer lesson codes & inline formatting', () => {
    it('renders distinct lesson codes (4.1, 4.2, 4.3, 4.4) instead of duplicate "4"', () => {
      render(
        <GameProvider>
          <ModularLessonPlayer moduleData={MODULE_04_DATA} onBackToRoadmap={() => {}} />
        </GameProvider>
      );

      for (const code of ['4.1', '4.2', '4.3', '4.4']) {
        const tabBtn = screen.getByRole('button', { name: new RegExp(`^${code.replace('.', '\\.')}\\b`) });
        expect(tabBtn).toBeDefined();
      }
    });

    it('parses *italic* into <em> and `code` into <code> without literal asterisks', () => {
      const customModule: CurriculumModule = {
        ...MODULE_04_DATA,
        lessons: [
          {
            ...MODULE_04_DATA.lessons[0],
            screens: [
              {
                screenId: 'fmt-screen-1',
                title: 'Formatting Contract',
                content: 'Проверка *курсивного термина* и `inline_command --flag` в тексте урока.',
                bullets: ['Элемент с *выделением* и `sudo ufw status`.']
              }
            ]
          }
        ]
      };

      const { container } = render(
        <GameProvider>
          <ModularLessonPlayer moduleData={customModule} onBackToRoadmap={() => {}} />
        </GameProvider>
      );

      const emElements = Array.from(container.querySelectorAll('em')).map((el) => el.textContent);
      expect(emElements).toContain('курсивного термина');
      expect(emElements).toContain('выделением');

      const codeElements = Array.from(container.querySelectorAll('code')).map((el) => el.textContent);
      expect(codeElements).toContain('inline_command --flag');
      expect(codeElements).toContain('sudo ufw status');

      expect(container.textContent).not.toContain('*курсивного термина*');
      expect(container.textContent).not.toContain('*выделением*');
    });
  });

  describe('generateCaseLogs IoC & OS-alignment', () => {
    it('generateCaseLogs("case_phishing_email_powershell") produces Windows/Sysmon logs with zero sshd entries and expected IoCs', () => {
      const logs = generateCaseLogs('case_phishing_email_powershell');
      expect(logs.length).toBeGreaterThan(0);

      const combined = logs.map((l) => `${l.source} ${l.message} ${l.raw}`).join('\n');
      expect(combined).not.toMatch(/\bsshd\b/i);
      expect(combined).toMatch(/Sysmon|WinEvent|WINWORD\.EXE|powershell\.exe/i);
      expect(combined).toContain('198.51.100.88');
      expect(combined).toContain('mail-verify-corp.ru');
      expect(combined).toContain('cdn-update-sync.ru');
    });

    it('generateCaseLogs("case_web_sqli_webshell") produces Linux/web logs and expected IoCs', () => {
      const logs = generateCaseLogs('case_web_sqli_webshell');
      expect(logs.length).toBeGreaterThan(0);

      const combined = logs.map((l) => `${l.source} ${l.message} ${l.raw}`).join('\n');
      expect(combined).toMatch(/nginx|php-fpm|web-prod/i);
      expect(combined).toContain('203.0.113.77');
      expect(combined).toContain('/api/v1/products');
      expect(combined).toContain('/var/www/html/uploads/cache_img.php');
    });
  });

  describe('Design system CSS tokens & documentation', () => {
    const repoRoot = path.resolve(__dirname, '../..');

    it('src/index.css defines prefers-reduced-motion, *:focus-visible, and .theme-amber / .theme-cyan tokens', () => {
      const css = fs.readFileSync(path.join(repoRoot, 'src/index.css'), 'utf8');
      expect(css).toContain('prefers-reduced-motion');
      expect(css).toContain('*:focus-visible');
      expect(css).toContain('.theme-amber');
      expect(css).toContain('.theme-cyan');
    });

    it('DESIGN.md exists and AGENTS.md points to DESIGN.md', () => {
      const designPath = path.join(repoRoot, 'DESIGN.md');
      const agentsPath = path.join(repoRoot, 'AGENTS.md');
      expect(fs.existsSync(designPath)).toBe(true);
      expect(fs.existsSync(agentsPath)).toBe(true);
      const agentsContent = fs.readFileSync(agentsPath, 'utf8');
      expect(agentsContent).toContain('DESIGN.md');
    });
  });
});
