import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { GameProvider } from './context/GameContext';
import { useGame } from './context/useGame';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { HuginnFab } from './components/HuginnFab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { importCase } from './utils/caseSharing';
import { trackAppOpenOnce } from './utils/telemetry';

const RoadmapView = lazy(() => import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView })));
const ActiveLesson = lazy(() => import('./components/ActiveLesson').then((m) => ({ default: m.ActiveLesson })));
const IncidentHub = lazy(() => import('./components/IncidentHub').then((m) => ({ default: m.IncidentHub })));
const BlitzArcade = lazy(() => import('./components/BlitzArcade').then((m) => ({ default: m.BlitzArcade })));
const ProfileView = lazy(() => import('./components/ProfileView').then((m) => ({ default: m.ProfileView })));

const TerminalChunkFallback: React.FC = () => (
  <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] rounded p-6 font-mono text-xs text-[var(--text-secondary)]">
    <div className="flex items-center gap-2">
      <span className="inline-block h-2 w-2 animate-pulse bg-[var(--accent)] rounded-full" />
      <span>[LOADING_MODULE] Инициализация терминального сектора...</span>
    </div>
  </div>
);

const truncatePreview = (str: string, maxLen: number = 120): string => {
  const trimmed = str.trim();
  return trimmed.length > maxLen ? `${trimmed.slice(0, maxLen - 1)}…` : trimmed;
};

const MainLayout: React.FC = () => {
  const { currentView, user, activeNodeId, addCommunityCase, setActiveCaseId, setCurrentView } = useGame();
  const handledCaseRef = useRef<string | null>(null);

  useEffect(() => {
    trackAppOpenOnce({ track: user.selectedTrack ?? 'core' });
  }, [user.selectedTrack]);

  // Parse community case from URL query (?case=...), URL hash (#case=...), or Telegram start_param (case_... / c_...)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkUrlCase = () => {
      let targetParam: string | null = null;

      // 1. Check browser URL search params (?case=... or ?startapp=...)
      try {
        const searchStr = window.location.search.startsWith('?') ? window.location.search.slice(1) : window.location.search;
        if (searchStr) {
          const matchCase = searchStr.match(/(?:^|&)case=([^&]*)/);
          const matchStartApp = searchStr.match(/(?:^|&)startapp=([^&]*)/) || searchStr.match(/(?:^|&)tgWebAppStartParam=([^&]*)/);
          if (matchCase) {
            targetParam = decodeURIComponent(matchCase[1]);
          } else if (matchStartApp) {
            targetParam = decodeURIComponent(matchStartApp[1]);
          }
        }
      } catch {
        // Ignore
      }

      // 2. Check browser URL hash (#case=... or #startapp=...)
      try {
        if (!targetParam && window.location.hash) {
          const hashStr = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
          if (hashStr) {
            const matchCase = hashStr.match(/(?:^|&)case=([^&]*)/);
            const matchStartApp = hashStr.match(/(?:^|&)startapp=([^&]*)/) || hashStr.match(/(?:^|&)tgWebAppStartParam=([^&]*)/);
            if (matchCase) {
              targetParam = decodeURIComponent(matchCase[1]);
            } else if (matchStartApp) {
              targetParam = decodeURIComponent(matchStartApp[1]);
            } else if (hashStr.startsWith('case_') || hashStr.startsWith('c_')) {
              targetParam = hashStr;
            }
          }
        }
      } catch {
        // Ignore
      }

      // 3. Check Telegram Mini App start_param
      try {
        const tg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } }).Telegram?.WebApp;
        const tgStartParam = tg?.initDataUnsafe?.start_param;
        if (!targetParam && tgStartParam) {
          targetParam = tgStartParam;
        }
      } catch {
        // Ignore
      }

      if (targetParam && handledCaseRef.current !== targetParam) {
        handledCaseRef.current = targetParam;
        const importedCase = importCase(targetParam);
        if (importedCase) {
          const safeTitle = truncatePreview(importedCase.title, 120);
          const safeAuthor = truncatePreview(importedCase.author || 'Anonymous', 120);
          const promptMsg = `Импортировать кейс "${safeTitle}" от ${safeAuthor}?`;
          const applyImport = () => {
            const savedId = addCommunityCase(importedCase);
            setActiveCaseId(savedId);
            setCurrentView('incidents');
          };

          const tg = (window as unknown as {
            Telegram?: { WebApp?: { showConfirm?: (msg: string, cb: (ok: boolean) => void) => void } };
          }).Telegram?.WebApp;

          if (tg && typeof tg.showConfirm === 'function') {
            try {
              tg.showConfirm(promptMsg, (ok) => {
                if (ok) applyImport();
              });
            } catch {
              if (typeof window.confirm !== 'function' || window.confirm(promptMsg)) {
                applyImport();
              }
            }
          } else if (typeof window.confirm !== 'function' || window.confirm(promptMsg)) {
            applyImport();
          }
        }
      }
    };

    checkUrlCase();
    window.addEventListener('hashchange', checkUrlCase);
    return () => {
      window.removeEventListener('hashchange', checkUrlCase);
    };
  }, [addCommunityCase, setActiveCaseId, setCurrentView]);

  // Wire Telegram WebApp BackButton for sub-views
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const backButton = (window as unknown as {
      Telegram?: {
        WebApp?: {
          BackButton?: {
            show?: () => void;
            hide?: () => void;
            onClick?: (cb: () => void) => void;
            offClick?: (cb: () => void) => void;
          };
        };
      };
    }).Telegram?.WebApp?.BackButton;

    if (!backButton) return;

    const handleBack = () => {
      setCurrentView('dashboard');
    };

    if (currentView === 'dashboard') {
      if (typeof backButton.hide === 'function') backButton.hide();
      return;
    }

    if (typeof backButton.show === 'function') backButton.show();
    if (typeof backButton.onClick === 'function') backButton.onClick(handleBack);

    return () => {
      if (typeof backButton.offClick === 'function') backButton.offClick(handleBack);
    };
  }, [currentView, setCurrentView]);

  const getThemeClass = () => {
    if (user.theme === 'amber') return 'theme-amber';
    if (user.theme === 'cyan') return 'theme-cyan';
    return 'theme-matrix';
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('theme-matrix', 'theme-amber', 'theme-cyan');
    root.classList.add(
      user.theme === 'amber'
        ? 'theme-amber'
        : user.theme === 'cyan'
          ? 'theme-cyan'
          : 'theme-matrix'
    );
  }, [user.theme]);

  return (
    <div className={`min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans selection:bg-[var(--accent)] selection:text-[var(--accent-ink)] relative tma-safe-area ${getThemeClass()}`}>
      {/* Full-Screen Light CRT Monitor Effect */}
      <div className="crt-overlay" aria-hidden="true" />
      <div className="crt-scanbeam" aria-hidden="true" />
      <div className="crt-vignette" aria-hidden="true" />

      {/* Terminal Top & Navigation Bar */}
      <Header />

      {/* Main Terminal Body */}
      <main className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 sm:pt-6 pb-24 md:pb-8 relative z-10">
        {currentView === 'dashboard' && <Dashboard />}
        <Suspense fallback={<TerminalChunkFallback />}>
          {currentView === 'roadmap' && <RoadmapView />}
          {currentView === 'lesson' && <ActiveLesson key={activeNodeId || 'none'} />}
          {currentView === 'incidents' && <IncidentHub />}
          {currentView === 'blitz' && <BlitzArcade />}
          {currentView === 'profile' && <ProfileView />}
        </Suspense>
      </main>

      {/* Retro Cyberspace Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-terminal)] py-4 mb-14 md:mb-0 text-center text-xs text-[var(--text-muted)] relative z-10 font-mono">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6">
          <span>CYBER//ZERO NETSEC ENGINE v2.4</span>
          <span>•</span>
          <span>AUTH: TELEGRAM MINI APP READY</span>
          <span>•</span>
          <span>WIRED CONNECTION ESTABLISHED</span>
        </div>
      </footer>

      {/* Global Floating HUGINN Assistant */}
      <HuginnFab />
    </div>
  );
};

export default function App() {
  return (
    <GameProvider>
      <ErrorBoundary>
        <MainLayout />
      </ErrorBoundary>
    </GameProvider>
  );
}
