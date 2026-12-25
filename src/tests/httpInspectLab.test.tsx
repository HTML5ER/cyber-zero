import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GameProvider } from '../context/GameContext';
import { HttpInspectLab } from '../components/curriculum/HttpInspectLab';
import type { HttpInspectInteractive } from '../types';

const SAMPLE_INTERACTIVE: HttpInspectInteractive = {
  type: 'http_inspect',
  title: 'Тестовая HTTP-инспекция',
  cases: [
    {
      caseId: 'test_http_c1',
      title: 'Небезопасный Set-Cookie',
      briefing: 'Найдите строку Set-Cookie без HttpOnly.',
      affinityTag: 'red',
      mode: 'http_response',
      artifactName: 'POST /login -> 200 OK',
      standardRef: 'OWASP A07 · RFC 6265',
      lines: [
        'HTTP/1.1 200 OK',
        'Content-Type: application/json',
        'Set-Cookie: sid=abc123; Path=/'
      ],
      vulnerableLineIndex: 2,
      vulnerabilityHint: 'Строка 3 не содержит HttpOnly и Secure.',
      patches: [
        {
          patchId: 'p_secure',
          label: 'Добавить HttpOnly; Secure; SameSite=Lax',
          codeDiff: 'Set-Cookie: sid=abc123; Path=/; HttpOnly; Secure; SameSite=Lax',
          isSecure: true,
          responsePreview: '[CHECK] Cookie protected.',
          explanation: 'Флаги закрывают кражу через JS и перехват по HTTP.'
        },
        {
          patchId: 'p_bad',
          label: 'Оставить без флагов',
          codeDiff: 'Set-Cookie: sid=abc123; Path=/',
          isSecure: false,
          responsePreview: '[ALERT] Vulnerable.',
          explanation: 'Сессия остаётся открытой для XSS.'
        }
      ]
    },
    {
      caseId: 'test_code_c2',
      title: 'Проверка JWT через decode',
      briefing: 'Найдите строку с jwt.decode.',
      affinityTag: 'blue',
      mode: 'code_snippet',
      artifactName: 'auth.ts',
      lines: [
        'const token = req.headers.authorization;',
        'const payload = jwt.decode(token);',
        'if (payload.role === "admin") next();'
      ],
      vulnerableLineIndex: 1,
      vulnerabilityHint: 'Строка 2 не проверяет подпись JWT.',
      patches: [
        {
          patchId: 'p_jwt_ok',
          label: 'Использовать jwt.verify с algorithms: ["RS256"]',
          codeDiff: 'jwt.verify(token, PUB_KEY, { algorithms: ["RS256"] })',
          isSecure: true,
          responsePreview: '[JWT] Verified.',
          explanation: 'Подпись и алгоритм проверяются строго.'
        },
        {
          patchId: 'p_jwt_bad',
          label: 'Оставить jwt.decode',
          codeDiff: 'jwt.decode(token)',
          isSecure: false,
          responsePreview: '[ALERT] Forged token accepted.',
          explanation: 'Подпись не проверяется.'
        }
      ]
    }
  ]
};

describe('HttpInspectLab Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('completes a two-phase inspect + patch flow and calls onComplete when >= 50%', () => {
    const onComplete = vi.fn();
    const onZeroReact = vi.fn();

    render(
      <GameProvider>
        <HttpInspectLab
          interactive={SAMPLE_INTERACTIVE}
          onComplete={onComplete}
          onZeroReact={onZeroReact}
        />
      </GameProvider>
    );

    // Phase 1, Case 1: code lines stay text-selectable
    const cookieLine = screen.getByText('Set-Cookie: sid=abc123; Path=/');
    expect(cookieLine.className).toContain('select-text');

    fireEvent.click(cookieLine);
    fireEvent.click(screen.getByRole('button', { name: /Подтвердить строку/i }));
    expect(screen.getByText(/Уязвимая строка определена верно/i)).toBeInTheDocument();

    // Proceed to Phase 2 (Patch selection)
    fireEvent.click(screen.getByRole('button', { name: /Перейти к выбору патча/i }));
    fireEvent.click(screen.getByText('Добавить HttpOnly; Secure; SameSite=Lax'));
    expect(screen.getByText('[CHECK] Cookie protected.')).toBeInTheDocument();

    // Case 2 (Code Review mode)
    fireEvent.click(screen.getByRole('button', { name: /Следующий кейс/i }));
    expect(screen.getByText('Code Review')).toBeInTheDocument();
    fireEvent.click(screen.getByText('const payload = jwt.decode(token);'));
    fireEvent.click(screen.getByRole('button', { name: /Подтвердить строку/i }));
    fireEvent.click(screen.getByRole('button', { name: /Перейти к выбору патча/i }));
    fireEvent.click(screen.getByText('Использовать jwt.verify с algorithms: ["RS256"]'));

    // Finish summary -> 100% -> Continue calls onComplete
    fireEvent.click(screen.getByRole('button', { name: /Результаты практикума/i }));
    expect(screen.getByText(/Практикум инспекции и патчинга завершён/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Продолжить/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onZeroReact).toHaveBeenCalled();
  });

  it('blocks completion and offers retry when score < 50%', () => {
    const onComplete = vi.fn();

    render(
      <GameProvider>
        <HttpInspectLab interactive={SAMPLE_INTERACTIVE} onComplete={onComplete} />
      </GameProvider>
    );

    // Case 1: wrong line + insecure patch
    fireEvent.click(screen.getByText('HTTP/1.1 200 OK'));
    fireEvent.click(screen.getByRole('button', { name: /Подтвердить строку/i }));
    fireEvent.click(screen.getByRole('button', { name: /Перейти к выбору патча/i }));
    fireEvent.click(screen.getByText('Оставить без флагов'));

    // Case 2: wrong line + insecure patch
    fireEvent.click(screen.getByRole('button', { name: /Следующий кейс/i }));
    fireEvent.click(screen.getByText('const token = req.headers.authorization;'));
    fireEvent.click(screen.getByRole('button', { name: /Подтвердить строку/i }));
    fireEvent.click(screen.getByRole('button', { name: /Перейти к выбору патча/i }));
    fireEvent.click(screen.getByText('Оставить jwt.decode'));

    fireEvent.click(screen.getByRole('button', { name: /Результаты практикума/i }));
    expect(screen.getByText(/Аттестация не сдана/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Продолжить/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Повторить практикум/i }));
    expect(screen.getByText('Небезопасный Set-Cookie')).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
  });
});
