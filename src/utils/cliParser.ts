/**
 * CYBER//ZERO AST / Token Shell Command Parser
 * Parses command strings into structured tokens, arguments, flags, pipes, and redirections.
 */

export interface ParsedCommand {
  raw: string;
  command: string;
  args: string[];
  flags: Record<string, string | true>;
  redirects: {
    stdout?: string;
    stderr?: string;
  };
}

export interface ParsedPipeline {
  raw: string;
  commands: ParsedCommand[];
}

export interface CliValidationResult {
  valid: boolean;
  feedback?: string;
  tip?: string;
  parsed?: ParsedPipeline;
}

export interface CliValidationSpec {
  allowedCommands: string[];
  requiredArgs?: string[];
  requiredFlags?: Record<string, string | string[] | boolean>;
  allowedAlternativeFlags?: Array<Record<string, string | string[] | boolean>>;
  allowedPipes?: string[];
  recommendedRedirection?: {
    stderr?: string;
    tipOnMissing?: string;
  };
  customValidator?: (parsed: ParsedPipeline) => { valid: boolean; feedback?: string; tip?: string };
}

/**
 * Flags known to take an argument/value immediately following them,
 * even if the value begins with '-' (e.g. find -perm -4000 or -perm -u=s).
 */
const DEFAULT_VALUE_FLAGS = new Set([
  '-perm',
  '-type',
  '-name',
  '-iname',
  '-user',
  '-group',
  '-size',
  '-maxdepth',
  '-mindepth',
  '-exec',
  '-p',
  '-path',
  '-m',
  '-e',
  '-f',
  '-c',
  '-u'
]);

/**
 * Splits a command line into raw shell tokens respecting single/double quotes and escapes.
 */
export function tokenizeCommandLine(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (escaped) {
      if (inDoubleQuote && ch !== '"' && ch !== '\\' && ch !== '$' && ch !== '`') {
        current += '\\' + ch;
      } else {
        current += ch;
      }
      escaped = false;
      continue;
    }

    if (ch === '\\' && !inSingleQuote) {
      escaped = true;
      continue;
    }

    if (ch === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      continue;
    }

    if (ch === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && /\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

/**
 * Parses a single command segment (without pipes).
 */
export function parseSingleCommand(
  rawSegment: string,
  knownValueFlags: Set<string> = DEFAULT_VALUE_FLAGS
): ParsedCommand {
  const rawTokens = tokenizeCommandLine(rawSegment.trim());
  const parsed: ParsedCommand = {
    raw: rawSegment,
    command: '',
    args: [],
    flags: {},
    redirects: {}
  };

  if (rawTokens.length === 0) {
    return parsed;
  }

  parsed.command = rawTokens[0];
  let i = 1;

  while (i < rawTokens.length) {
    const token = rawTokens[i];

    // Check redirections
    if (token === '2>&1') {
      parsed.redirects.stderr = '&1';
      i++;
      continue;
    }
    if (token === '2>' && i + 1 < rawTokens.length) {
      parsed.redirects.stderr = rawTokens[i + 1];
      i += 2;
      continue;
    }
    if (token.startsWith('2>') && token.length > 2) {
      parsed.redirects.stderr = token.slice(2);
      i++;
      continue;
    }
    if (token === '&>' && i + 1 < rawTokens.length) {
      parsed.redirects.stdout = rawTokens[i + 1];
      parsed.redirects.stderr = rawTokens[i + 1];
      i += 2;
      continue;
    }
    if (token.startsWith('&>') && token.length > 2) {
      const target = token.slice(2);
      parsed.redirects.stdout = target;
      parsed.redirects.stderr = target;
      i++;
      continue;
    }
    if ((token === '>' || token === '1>') && i + 1 < rawTokens.length) {
      parsed.redirects.stdout = rawTokens[i + 1];
      i += 2;
      continue;
    }
    if (token.startsWith('1>') && token.length > 2) {
      parsed.redirects.stdout = token.slice(2);
      i++;
      continue;
    }
    if (token.startsWith('>') && token.length > 1) {
      parsed.redirects.stdout = token.slice(1);
      i++;
      continue;
    }

    // Check if token is a flag
    const isFlagCandidate = token.startsWith('-') || token.startsWith('--');
    if (isFlagCandidate) {
      const flagName = token;
      const takesValue = knownValueFlags.has(flagName);

      if (takesValue && i + 1 < rawTokens.length) {
        // Value follows even if it begins with hyphen like -4000 or -u=s
        parsed.flags[flagName] = rawTokens[i + 1];
        i += 2;
        continue;
      } else {
        parsed.flags[flagName] = true;
        i++;
        continue;
      }
    }

    // Otherwise it's a positional argument
    parsed.args.push(token);
    i++;
  }

  return parsed;
}

/**
 * Splits an entire pipeline by '|' respecting quotes, and parses each command.
 */
export function parseCommandLine(input: string): ParsedPipeline {
  const segments: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && !inSingleQuote) {
      escaped = true;
      current += ch;
      continue;
    }
    if (ch === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
    }
    if (ch === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
    }

    if (ch === '|' && !inSingleQuote && !inDoubleQuote) {
      segments.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim().length > 0) {
    segments.push(current.trim());
  }

  const commands = segments.map((seg) => parseSingleCommand(seg));
  return {
    raw: input,
    commands
  };
}

/**
 * Validates a user shell command against a specification.
 */
export function validateCliCommand(input: string, spec: CliValidationSpec): CliValidationResult {
  if (!input || !input.trim()) {
    return { valid: false, feedback: 'Введена пустая команда.' };
  }

  const parsed = parseCommandLine(input.trim());
  if (parsed.commands.length === 0) {
    return { valid: false, feedback: 'Не удалось разобрать команду.' };
  }

  const primary = parsed.commands[0];

  // 1. Check primary binary command
  const matchesCommand = spec.allowedCommands.some(
    (allowed) => allowed.toLowerCase() === primary.command.toLowerCase()
  );
  if (!matchesCommand) {
    return {
      valid: false,
      feedback: `Неверная базовая утилита "${primary.command}". Ожидалась одна из: ${spec.allowedCommands.join(', ')}.`,
      parsed
    };
  }

  // 2. Check allowed pipes (when declared)
  if (spec.allowedPipes !== undefined && parsed.commands.length > 1) {
    const allowedPipeSet = new Set(spec.allowedPipes.map((p) => p.toLowerCase()));
    for (const pipedCmd of parsed.commands.slice(1)) {
      if (!allowedPipeSet.has(pipedCmd.command.toLowerCase())) {
        return {
          valid: false,
          feedback:
            spec.allowedPipes.length === 0
              ? `Конвейеры (|) не разрешены для этой команды (обнаружено "${pipedCmd.command}").`
              : `Недопустимая команда в конвейере: "${pipedCmd.command}". Разрешены: ${spec.allowedPipes.join(', ')}.`,
          parsed
        };
      }
    }
  }

  // 3. Check required positional arguments
  if (spec.requiredArgs && spec.requiredArgs.length > 0) {
    for (const reqArg of spec.requiredArgs) {
      const hasArg = primary.args.some((a) => a.toLowerCase() === reqArg.toLowerCase());
      if (!hasArg) {
        return {
          valid: false,
          feedback: `Отсутствует обязательный позиционный аргумент: "${reqArg}".`,
          parsed
        };
      }
    }
  }

  // Helper to check flag match
  const checkFlagMatch = (
    expectedFlags: Record<string, string | string[] | boolean>
  ): boolean => {
    for (const [flag, expectedVal] of Object.entries(expectedFlags)) {
      const hasFlag = flag in primary.flags;

      if (typeof expectedVal === 'boolean') {
        if (expectedVal === false) {
          if (hasFlag) return false;
          continue;
        }
        if (!hasFlag) return false;
        continue;
      }

      if (!hasFlag) return false;
      const actualVal = primary.flags[flag];
      if (Array.isArray(expectedVal)) {
        if (typeof actualVal !== 'string') return false;
        const matchesOne = expectedVal.some(
          (opt) => opt.toLowerCase() === actualVal.toLowerCase()
        );
        if (!matchesOne) return false;
      } else {
        if (typeof actualVal !== 'string') return false;
        if (expectedVal.toLowerCase() !== actualVal.toLowerCase()) return false;
      }
    }
    return true;
  };

  // 3. Check flags (either requiredFlags or one of allowedAlternativeFlags)
  if (spec.allowedAlternativeFlags && spec.allowedAlternativeFlags.length > 0) {
    const anyAltMatches = spec.allowedAlternativeFlags.some((alt) => checkFlagMatch(alt));
    if (!anyAltMatches) {
      return {
        valid: false,
        feedback: 'Синтаксис флагов команды неполон или содержит неверные значения.',
        parsed
      };
    }
  } else if (spec.requiredFlags) {
    if (!checkFlagMatch(spec.requiredFlags)) {
      return {
        valid: false,
        feedback: 'Синтаксис флагов команды неполон или содержит неверные значения.',
        parsed
      };
    }
  }

  // 4. Custom validator (if provided)
  if (spec.customValidator) {
    const customResult = spec.customValidator(parsed);
    if (!customResult.valid) {
      return { ...customResult, parsed };
    }
  }

  // 5. Check recommended stderr redirection (like 2>/dev/null in SUID search)
  let tip: string | undefined = undefined;
  if (spec.recommendedRedirection) {
    const hasStderr =
      primary.redirects.stderr === '/dev/null' ||
      primary.redirects.stderr === '&1';

    if (!hasStderr && spec.recommendedRedirection.tipOnMissing) {
      tip = spec.recommendedRedirection.tipOnMissing;
    }
  }

  return {
    valid: true,
    tip,
    parsed
  };
}

/**
 * Built-in specification for SUID binary finding in Sector 0 Node [0.4].
 * Accepts find / -perm -4000, find / -perm /4000, find / -perm -u=s with optional -type f and optional 2>/dev/null.
 */
export const SUID_SEARCH_VALIDATION_SPEC: CliValidationSpec = {
  allowedCommands: ['find'],
  requiredArgs: ['/'],
  allowedAlternativeFlags: [
    { '-perm': ['-4000', '/4000', '-u=s', '4000'] }
  ],
  customValidator: (parsed) => {
    const typeFlag = parsed.commands[0]?.flags['-type'];
    if (typeFlag !== undefined && typeFlag !== 'f') {
      return {
        valid: false,
        feedback: 'Для поиска SUID-бинарников используйте -type f (или опустите -type), но не -type d.'
      };
    }
    return { valid: true };
  },
  recommendedRedirection: {
    stderr: '/dev/null',
    tipOnMissing: 'Совет от ZERO: В следующий раз добавь `2>/dev/null` в конец, чтобы подавить тысячи ошибок Permission denied из /proc и /sys.'
  }
};
