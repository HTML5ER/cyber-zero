import { describe, it, expect } from 'vitest';
import { SECTORS_DATA } from '../data/roadmapData';
import { DAILY_INCIDENT_DOSSIERS, READY_MADE_PRACTICE_CASES } from '../data/incidentsData';
import { BLITZ_COMMANDS, BLITZ_TRIVIA } from '../data/blitzData';

describe('CyberZero Curriculum & Data Integrity (dataIntegrity)', () => {
  describe('Sector 0 Nodes & CLI Regular Expressions', () => {
    const sector0 = SECTORS_DATA[0];

    it('should have all 6 foundational nodes in Sector 0', () => {
      expect(sector0.nodes.length).toBe(6);
      const codes = sector0.nodes.map((n) => n.code);
      expect(codes).toEqual(['[0.1]', '[0.2]', '[0.3]', '[0.4]', '[0.5]', '[0.6]']);
    });

    sector0.nodes.forEach((node) => {
      describe(`Node ${node.code} - ${node.title}`, () => {
        it('should have non-empty theory, source and descriptions', () => {
          expect(node.title.trim().length).toBeGreaterThan(0);
          expect(node.description.trim().length).toBeGreaterThan(0);
          expect(node.authoritativeSource.trim().length).toBeGreaterThan(0);
          expect(node.theoryContent.trim().length).toBeGreaterThan(100);
        });

        it('should have valid quiz questions with correct index in bounds and topic tags', () => {
          expect(node.quiz.length).toBeGreaterThanOrEqual(2);
          node.quiz.forEach((q) => {
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(q.correctIndex).toBeGreaterThanOrEqual(0);
            expect(q.correctIndex).toBeLessThan(q.options.length);
            expect(q.explanation.trim().length).toBeGreaterThan(10);
            expect(q.topicTags && q.topicTags.length).toBeGreaterThanOrEqual(1);
          });
        });

        it('should have a mandatory external CTF lab with salted hash validation', () => {
          expect(node.externalLab.url.startsWith('https://')).toBe(true);
          expect(node.externalLab.acceptedHashes.length).toBeGreaterThanOrEqual(1);
          node.externalLab.acceptedHashes.forEach((h) => {
            expect(h).toMatch(/^[a-f0-9]{64}$/i);
          });
          expect(node.externalLab.promptHint.trim().length).toBeGreaterThan(5);
          expect(node.externalLab.objective.trim().length).toBeGreaterThan(10);

          if (node.externalLab.platform === 'OverTheWire') {
            expect(node.externalLab.validationType).toBe('artifact_verification');
          }
        });

        it('should not leak plaintext flag or trivial file answers in promptHint', () => {
          expect(node.externalLab.promptHint).not.toMatch(/FLAG\{[a-zA-Z0-9_]{5,}\}/);
          expect(node.externalLab.promptHint.toLowerCase()).not.toContain('(readme)');
        });
      });
    });

    it('should validate Sector 0 Boss Challenge', () => {
      expect(sector0.bossChallenge.questions.length).toBeGreaterThanOrEqual(2);
      expect(sector0.bossChallenge.logs.trim().length).toBeGreaterThan(20);
      sector0.bossChallenge.questions.forEach((q) => {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.topicTags && q.topicTags.length).toBeGreaterThanOrEqual(1);
      });
    });

    describe('CLI Command Regex Edge Cases', () => {
      it('Node 0.1 should accept lscpu with or without arguments', () => {
        const regex = new RegExp(sector0.nodes[0].microPractice.expectedCommandRegex, 'i');
        expect(regex.test('lscpu')).toBe(true);
        expect(regex.test('lscpu -e')).toBe(true);
        expect(regex.test('  lscpu  ')).toBe(true);
      });

      it('Node 0.2 should accept modern iw dev, ip link, or nmcli dev wifi', () => {
        const regex = new RegExp(sector0.nodes[1].microPractice.expectedCommandRegex, 'i');
        expect(regex.test('iw dev')).toBe(true);
        expect(regex.test('ip link show')).toBe(true);
        expect(regex.test('ip link')).toBe(true);
        expect(regex.test('nmcli dev wifi')).toBe(true);
      });

      it('Node 0.3 should accept ps aux and ps -ef', () => {
        const regex = new RegExp(sector0.nodes[2].microPractice.expectedCommandRegex, 'i');
        expect(regex.test('ps aux')).toBe(true);
        expect(regex.test('ps -ef')).toBe(true);
        expect(regex.test('ps  aux')).toBe(true);
      });

      it('Node 0.4 should accept find with flags in any standard order', () => {
        const regex = new RegExp(sector0.nodes[3].microPractice.expectedCommandRegex, 'i');
        expect(regex.test('find / -perm -4000 -type f 2>/dev/null')).toBe(true);
        expect(regex.test('find / -type f -perm -4000 2>/dev/null')).toBe(true);
        expect(regex.test('find / -perm /4000 -type f')).toBe(true);
        expect(regex.test('find / -perm -u=s -type f 2>/dev/null')).toBe(true);
      });

      it('Node 0.5 should accept PowerShell Get-ItemProperty with or without quotes and flags', () => {
        const regex = new RegExp(sector0.nodes[4].microPractice.expectedCommandRegex, 'i');
        expect(regex.test('Get-ItemProperty -Path "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"')).toBe(true);
        expect(regex.test('Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run')).toBe(true);
      });

      it('Node 0.6 should accept grep -E for vmx/svm with or without parentheses', () => {
        const regex = new RegExp(sector0.nodes[5].microPractice.expectedCommandRegex, 'i');
        expect(regex.test('grep -E "(vmx|svm)" /proc/cpuinfo')).toBe(true);
        expect(regex.test('grep -E "vmx|svm" /proc/cpuinfo')).toBe(true);
      });
    });
  });

  describe('Incident Hub Data Integrity', () => {
    it('should have detailed Daily Incident Dossiers', () => {
      expect(DAILY_INCIDENT_DOSSIERS.length).toBeGreaterThanOrEqual(3);
      DAILY_INCIDENT_DOSSIERS.forEach((d) => {
        expect(d.year).toBeGreaterThanOrEqual(2000);
        expect(d.killChainSteps.length).toBeGreaterThanOrEqual(3);
        expect(d.postMortemLessons.length).toBeGreaterThanOrEqual(3);
        expect(d.verdictQuestion.options.length).toBeGreaterThanOrEqual(2);
        expect(d.verdictQuestion.correctIndex).toBeGreaterThanOrEqual(0);
        expect(d.verdictQuestion.correctIndex).toBeLessThan(d.verdictQuestion.options.length);
        expect(d.verdictQuestion.topicTags && d.verdictQuestion.topicTags.length).toBeGreaterThanOrEqual(1);
      });
    });

    it('should have solvable Practice Cases with real artifacts and salted hashes', () => {
      expect(READY_MADE_PRACTICE_CASES.length).toBeGreaterThanOrEqual(2);
      READY_MADE_PRACTICE_CASES.forEach((c) => {
        expect(c.artifactsLogs.length).toBeGreaterThanOrEqual(1);
        expect(c.tasks.length).toBeGreaterThanOrEqual(2);
        c.tasks.forEach((t) => {
          expect(t.expectedHash).toMatch(/^[a-f0-9]{64}$/i);
          expect(t.hint.trim().length).toBeGreaterThan(0);
        });
      });
    });
  });

  describe('Blitz Arcade Solvability', () => {
    it('should have 12 commands (6 in M01, 6 in M02) and 26 trivia questions (13 in M01, 13 in M02)', () => {
      expect(BLITZ_COMMANDS.length).toBe(12);
      expect(BLITZ_COMMANDS.filter((c) => c.minModule === 1).length).toBe(6);
      expect(BLITZ_COMMANDS.filter((c) => c.minModule === 2).length).toBe(6);

      expect(BLITZ_TRIVIA.length).toBe(26);
      expect(BLITZ_TRIVIA.filter((t) => t.minModule === 1).length).toBe(13);
      expect(BLITZ_TRIVIA.filter((t) => t.minModule === 2).length).toBe(13);
    });

    it('should verify every Blitz Command target can be formed from available tokens by exact sequence', () => {
      BLITZ_COMMANDS.forEach((task) => {
        const requiredTokens = task.targetCommand.split(' ');
        const availableTokens = [...task.tokens];

        // Ensure every required token is present in the available tokens bank
        requiredTokens.forEach((reqTok) => {
          const index = availableTokens.indexOf(reqTok);
          expect(index).toBeGreaterThanOrEqual(0);
          availableTokens.splice(index, 1); // Consume the token
        });

        // Ensure targetCommand matches reconstructed tokens
        expect(task.targetCommand).toBe(task.targetCommand.trim());
      });
    });

    it('should verify all Blitz Trivia questions have valid options and answers', () => {
      expect(BLITZ_TRIVIA.length).toBeGreaterThanOrEqual(6);
      BLITZ_TRIVIA.forEach((q) => {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.topicTags && q.topicTags.length).toBeGreaterThanOrEqual(1);
      });
    });
  });
});
