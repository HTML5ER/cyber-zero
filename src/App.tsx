import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { GameProvider } from './context/GameContext';
import { useGame } from './context/useGame';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { HuginnFab } from './components/HuginnFab';
import { ErrorBoundary } from './components/ErrorBoundary';
import { importCase } from './utils/caseSharing';
import { parseCampaignDeepLink, trackAppOpenOnce } from './utils/telemetry';
import { DAILY_INCIDENT_DOSSIERS, READY_MADE_PRACTICE_CASES } from './data/incidentsData';

const RoadmapView = lazy(() => import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView })));
const ActiveLesson = lazy(() => import('./components/ActiveLesson').then((m) => ({ default: m.ActiveLesson })));
const IncidentHub = lazy(() => import('./components/IncidentHub').then((m) => ({ default: m.IncidentHub })));
const BlitzArcade = lazy(() => import('./components/BlitzArcade').then((m) => ({ default: m.BlitzArcade })));
const ProfileView = lazy(() => import('./components/ProfileView').then((m) => ({ default: m.ProfileView })));

const TerminalChunkFallback: React.FC = () => (
  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
    <div className="flex items-center gap-3">
      <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)] shrink-0" aria-hidden="true" />
      <span>Загрузка раздела</span>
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
    const { ref } = parseCampaignDeepLink();
    trackAppOpenOnce({
      track: user.selectedTrack ?? 'core',
      ...(ref ? { ref } : {})
    });
  }, [user.selectedTrack]);

  // Parse built-in case (?case=case_linux_suid_cron), community case, or campaign deep-link (<case>__ref_<source>)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkUrlCase = () => {
      const { casePayload: targetParam } = parseCampaignDeepLink();

      if (targetParam && handledCaseRef.current !== targetParam) {
        handledCaseRef.current = targetParam;

        // 1. Direct built-in Incident Hub case (instant open for campaign & Telegram deep-links)
        if (READY_MADE_PRACTICE_CASES.some((c) => c.id === targetParam)) {
          setActiveCaseId(targetParam);
          setCurrentView('incidents');
          return;
        }

        // 2. Direct Black Archive daily dossier deep-link
        if (DAILY_INCIDENT_DOSSIERS.some((d) => d.id === targetParam)) {
          setCurrentView('incidents');
          return;
        }

        // 3. Compressed community-shared case (requires user confirmation)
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
    <div className={`min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] font-sans selection:bg-[var(--accent)] selection:text-[var(--accent-ink)] relative tma-safe-area lg:flex ${getThemeClass()}`}>
      {/* Desktop Left Rail & Mobile Top/Bottom Bars */}
      <Header />

      {/* Fluid Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-8">
          <div key={currentView} className="view-enter">
            {currentView === 'dashboard' && <Dashboard />}
            <Suspense fallback={<TerminalChunkFallback />}>
              {currentView === 'roadmap' && <RoadmapView />}
              {currentView === 'lesson' && <ActiveLesson key={activeNodeId || 'none'} />}
              {currentView === 'incidents' && <IncidentHub />}
              {currentView === 'blitz' && <BlitzArcade />}
              {currentView === 'profile' && <ProfileView />}
            </Suspense>
          </div>
        </main>

        {/* Quiet Single-Line Footer pinned to column bottom */}
        <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-rail)]/60 py-4 px-6 mb-14 lg:mb-0 text-xs text-[var(--text-muted)] font-mono tabular-nums">
          <div className="max-w-[1160px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 lg:pr-20">
            <span>CYBERZERO · v2.4</span>
            <span>Рабочая станция кибербезопасности</span>
          </div>
        </footer>
      </div>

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
