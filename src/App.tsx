import React, { useEffect } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { RoadmapView } from './components/RoadmapView';
import { ActiveLesson } from './components/ActiveLesson';
import { IncidentHub } from './components/IncidentHub';
import { BlitzArcade } from './components/BlitzArcade';
import { ProfileView } from './components/ProfileView';
import { ConstructZero } from './components/ConstructZero';
import { importCase } from './utils/caseSharing';

const MainLayout: React.FC = () => {
  const { currentView, user, addCommunityCase, setActiveCaseId, setCurrentView, dismissTamperWarning } = useGame();

  // Parse community case from URL query (?case=...) or Telegram start_param (case_... / c_...)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let targetParam: string | null = null;

    // 1. Check browser URL search params (?case=... or ?startapp=...)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const caseParam = urlParams.get('case');
      const startAppParam = urlParams.get('startapp');
      if (caseParam) targetParam = caseParam;
      else if (startAppParam) targetParam = startAppParam;
    } catch {
      // Ignore
    }

    // 2. Check Telegram Mini App start_param
    try {
      const tg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } }).Telegram?.WebApp;
      const tgStartParam = tg?.initDataUnsafe?.start_param;
      if (!targetParam && tgStartParam) {
        targetParam = tgStartParam;
      }
    } catch {
      // Ignore
    }

    if (targetParam) {
      const imported = importCase(targetParam);
      if (imported) {
        addCommunityCase(imported);
        setActiveCaseId(imported.id);
        setCurrentView('incidents');
      }
    }
  }, [addCommunityCase, setActiveCaseId, setCurrentView]);

  const getThemeClass = () => {
    if (user.theme === 'amber') return 'theme-amber text-[#ffb000]';
    if (user.theme === 'cyan') return 'theme-cyan text-[#00e5ff]';
    return 'theme-matrix text-[#00ff66]';
  };

  return (
    <div className={`min-h-screen bg-[#030805] font-mono selection:bg-[#00ff66] selection:text-black relative ${getThemeClass()}`}>
      {/* CRT Monitor Effects */}
      <div className="crt-overlay" />
      <div className="crt-vignette" />

      {/* Terminal Top & Navigation Bar */}
      <Header />

      {/* Main Terminal Body */}
      <main className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 sm:pt-6 relative z-10">
        {user.tamperDetected && (
          <div className="mb-4">
            <ConstructZero
              emotion="glitch"
              customMessage="Ты реально думал, что сможешь подкрутить себе XP и жизни в LocalStorage, чумба? В киберпространстве ZERO такие дешевые трюки не катят. Все нелегитимные накрутки откатаны, а твоя дека взята на карандаш."
              onDismiss={dismissTamperWarning}
            />
          </div>
        )}
        {currentView === 'dashboard' && <Dashboard />}
        {currentView === 'roadmap' && <RoadmapView />}
        {currentView === 'lesson' && <ActiveLesson />}
        {currentView === 'incidents' && <IncidentHub />}
        {currentView === 'blitz' && <BlitzArcade />}
        {currentView === 'profile' && <ProfileView />}
      </main>

      {/* Retro Cyberspace Footer */}
      <footer className="border-t border-[#00ff66]/20 bg-[#020503] py-4 text-center text-[10px] text-[#00ff66]/50 relative z-10 font-mono">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6">
          <span>CYBER//ZERO NETSEC ENGINE v2.077</span>
          <span>•</span>
          <span>AUTH: TELEGRAM MINI APP READY</span>
          <span>•</span>
          <span>WIRED CONNECTION ESTABLISHED</span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <GameProvider>
      <MainLayout />
    </GameProvider>
  );
}
