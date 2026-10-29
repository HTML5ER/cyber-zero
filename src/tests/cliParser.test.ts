import { describe, it, expect } from 'vitest';
import {
  tokenizeCommandLine,
  parseCommandLine,
  parseSingleCommand,
  validateCliCommand,
  SUID_SEARCH_VALIDATION_SPEC
} from '../utils/cliParser';

describe('AST / Token CLI Command Parser (cliParser)', () => {
  describe('tokenizeCommandLine', () => {
    it('should split basic commands and arguments', () => {
      const tokens = tokenizeCommandLine('find / -name "*.txt"');
      expect(tokens).toEqual(['find', '/', '-name', '*.txt']);
    });

    it('should preserve single and double quotes and escaped spaces', () => {
      const tokens = tokenizeCommandLine('echo "hello world" \'cyber zero\'');
      expect(tokens).toEqual(['echo', 'hello world', 'cyber zero']);
    });
  });

  describe('parseSingleCommand with Hyphen-Prefixed Values', () => {
    it('should correctly parse -perm -4000 without treating -4000 as a separate boolean flag', () => {
      const cmd = parseSingleCommand('find / -perm -4000 -type f 2>/dev/null');
      expect(cmd.command).toBe('find');
      expect(cmd.args).toEqual(['/']);
      expect(cmd.flags['-perm']).toBe('-4000');
      expect(cmd.flags['-type']).toBe('f');
      expect(cmd.redirects.stderr).toBe('/dev/null');
    });

    it('should correctly parse alternative SUID perm formats -perm /4000 and -perm -u=s', () => {
      const cmd1 = parseSingleCommand('find / -perm /4000');
      expect(cmd1.flags['-perm']).toBe('/4000');

      const cmd2 = parseSingleCommand('find / -perm -u=s');
      expect(cmd2.flags['-perm']).toBe('-u=s');
    });

    it('should handle argument order invariance', () => {
      const cmd = parseSingleCommand('find / -type f -perm -4000 2>&1');
      expect(cmd.flags['-type']).toBe('f');
      expect(cmd.flags['-perm']).toBe('-4000');
      expect(cmd.redirects.stderr).toBe('&1');
    });
  });

  describe('Pipelines', () => {
    it('should parse piped commands', () => {
      const pipeline = parseCommandLine('ps aux | grep root | head -n 5');
      expect(pipeline.commands.length).toBe(3);
      expect(pipeline.commands[0].command).toBe('ps');
      expect(pipeline.commands[1].command).toBe('grep');
      expect(pipeline.commands[2].command).toBe('head');
    });
  });

  describe('SUID Search Validation Spec & Advisory Tips', () => {
    it('should accept find / -perm -4000 -type f 2>/dev/null with no missing tip', () => {
      const res = validateCliCommand(
        'find / -perm -4000 -type f 2>/dev/null',
        SUID_SEARCH_VALIDATION_SPEC
      );
      expect(res.valid).toBe(true);
      expect(res.tip).toBeUndefined();
    });

    it('should accept find / -perm /4000 without 2>/dev/null and return ZERO advisory tip', () => {
      const res = validateCliCommand(
        'find / -perm /4000',
        SUID_SEARCH_VALIDATION_SPEC
      );
      expect(res.valid).toBe(true);
      expect(res.tip).toContain('Совет от ZERO');
      expect(res.tip).toContain('2>/dev/null');
    });

    it('should accept find / -type f -perm -u=s with 2>/dev/null', () => {
      const res = validateCliCommand(
        'find / -type f -perm -u=s 2>/dev/null',
        SUID_SEARCH_VALIDATION_SPEC
      );
      expect(res.valid).toBe(true);
    });

    it('should reject wrong command or missing path', () => {
      const res1 = validateCliCommand('ls -la', SUID_SEARCH_VALIDATION_SPEC);
      expect(res1.valid).toBe(false);

      const res2 = validateCliCommand('find -perm -4000', SUID_SEARCH_VALIDATION_SPEC);
      expect(res2.valid).toBe(false);
      expect(res2.feedback).toContain('позиционный аргумент');
    });
  });
});
