import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { ModularLessonPlayer } from '../components/curriculum/ModularLessonPlayer';
import { MODULE_04_DATA } from '../data/module04Data';
import { generateCaseLogs } from '../utils/logGenerator';
import type { CurriculumModule } from '../types';

describe('Obsidian Instrument Design & Engine Contracts', () => {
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

    it('src/index.css defines Obsidian Instrument tokens, accessibility rules, and 3 themes with zero CRT/glow slop', () => {
      const css = fs.readFileSync(path.join(repoRoot, 'src/index.css'), 'utf8');
      expect(css).toContain('prefers-reduced-motion');
      expect(css).toContain('*:focus-visible');
      expect(css).toContain('.theme-matrix');
      expect(css).toContain('.theme-amber');
      expect(css).toContain('.theme-cyan');
      expect(css).toContain('--bg-rail');
      expect(css).toContain('--ease-out');
      expect(css).toContain('--radius-panel');
      expect(css).toContain('#ea8846');

      // Banned CRT, neon glow, and glitch slop
      expect(css).not.toContain('.crt-overlay');
      expect(css).not.toContain('.crt-scanbeam');
      expect(css).not.toContain('.crt-vignette');
      expect(css).not.toContain('crt-flicker');
      expect(css).not.toContain('.text-glow-');
      expect(css).not.toContain('.box-glow-');
      expect(css).not.toContain('.animate-glitch');
      expect(css).not.toMatch(/\.theme-amber\s+\.text-\\\[\\#00ff66\\\]/);
    });

    it('DESIGN.md documents Obsidian Instrument and AGENTS.md points to DESIGN.md', () => {
      const designPath = path.join(repoRoot, 'DESIGN.md');
      const agentsPath = path.join(repoRoot, 'AGENTS.md');
      expect(fs.existsSync(designPath)).toBe(true);
      expect(fs.existsSync(agentsPath)).toBe(true);
      const designContent = fs.readFileSync(designPath, 'utf8');
      expect(designContent).toContain('Obsidian Instrument');
      expect(designContent).toContain('#ea8846');
      const agentsContent = fs.readFileSync(agentsPath, 'utf8');
      expect(agentsContent).toContain('DESIGN.md');
    });
  });

  describe('Unslop Token & Hygiene Regressions', () => {
    const repoRoot = path.resolve(__dirname, '../..');

    function collectTsFiles(dir: string, excludeDirs: string[] = []): string[] {
      const results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!excludeDirs.includes(entry.name)) {
            results.push(...collectTsFiles(fullPath, excludeDirs));
          }
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          results.push(fullPath);
        }
      }
      return results;
    }

    it('contains zero legacy hex tokens anywhere in src/ (excluding src/tests/ and src/index.css)', () => {
      const legacyHexRe = /#(00ff66|caffd8|020804|00170a|001408|020a04|020704|030805|1a040a|120204)\b/i;
      const files = collectTsFiles(path.join(repoRoot, 'src'), ['tests']);
      const offenders = files
        .filter((f) => legacyHexRe.test(fs.readFileSync(f, 'utf8')))
        .map((f) => path.relative(repoRoot, f));
      expect(offenders).toEqual([]);
    });

    it('contains zero sub-12px font classes in src/components/ outside decorative ASCII <pre> blocks', () => {
      const sub12Re = /\btext-\[(?:8|9|10|11)(?:\.\d+)?px\]/;
      const asciiFiles = new Set(['Header.tsx', 'ProfileView.tsx', 'ConstructZero.tsx']);
      const files = collectTsFiles(path.join(repoRoot, 'src/components'));
      const offenders: string[] = [];
      for (const file of files) {
        let content = fs.readFileSync(file, 'utf8');
        if (asciiFiles.has(path.basename(file))) {
          content = content.replace(/<pre[\s\S]*?<\/pre>/g, '');
        }
        if (sub12Re.test(content)) {
          offenders.push(path.relative(repoRoot, file));
        }
      }
      expect(offenders).toEqual([]);
    });

    it('foundation shell files enforce Obsidian Instrument (zero CRT overlays, glows, purple slop, transition-all, animate-pulse)', () => {
      const foundationFiles = [
        'src/App.tsx',
        'src/components/Header.tsx',
        'src/components/ErrorBoundary.tsx',
        'src/data/rankRegistry.ts'
      ];
      const bannedRe = /\b(?:crt-overlay|crt-scanbeam|crt-vignette|text-glow-|box-glow-|animate-pulse|animate-ping|transition-all|purple-\d+)\b|shadow-\[0_0_/;
      const offenders = foundationFiles.filter((rel) =>
        bannedRe.test(fs.readFileSync(path.join(repoRoot, rel), 'utf8'))
      );
      expect(offenders).toEqual([]);
    });

    it('shell uses nested radii (rounded-lg / rounded-xl / rounded-2xl) instead of legacy single 4px radius', () => {
      const headerSrc = fs.readFileSync(path.join(repoRoot, 'src/components/Header.tsx'), 'utf8');
      const errorSrc = fs.readFileSync(path.join(repoRoot, 'src/components/ErrorBoundary.tsx'), 'utf8');
      expect(headerSrc).toMatch(/\brounded-lg\b/);
      expect(headerSrc).toMatch(/\brounded-xl\b/);
      expect(errorSrc).toMatch(/\brounded-2xl\b/);
    });

    it('contains zero HTB brand strings in src/components/ and zero Cisco in src/data/roadmapData.ts', () => {
      const htbRe = /\bHTB\b/i;
      const componentFiles = collectTsFiles(path.join(repoRoot, 'src/components'));
      const htbOffenders = componentFiles
        .filter((f) => htbRe.test(fs.readFileSync(f, 'utf8')))
        .map((f) => path.relative(repoRoot, f));
      expect(htbOffenders).toEqual([]);

      const roadmapContent = fs.readFileSync(path.join(repoRoot, 'src/data/roadmapData.ts'), 'utf8');
      expect(roadmapContent).not.toMatch(/\bCisco\b/i);
    });
  });
});
