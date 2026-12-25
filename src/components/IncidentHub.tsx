import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useGame } from '../context/useGame';
import { DAILY_INCIDENT_DOSSIERS, READY_MADE_PRACTICE_CASES } from '../data/incidentsData';
import type { CaseTrack, IncidentDossier, PracticeCase, PracticeTask } from '../types';
import { sound } from '../utils/soundEffects';
import { verifyHash, hashWithSalt } from '../utils/cryptoValidator';
import { trackEvent } from '../utils/telemetry';
import { generateCaseLogs, filterSiemLogs, type SiemLogEntry } from '../utils/logGenerator';
import { createVfsSession, type VfsSession } from '../utils/vfsEngine';
import {
  evaluateIncidentReport,
  REPORT_RUBRICS,
  type ReportRubric,
  type ReportEvaluationResult
} from '../utils/reportEvaluator';
import { exportCase, importCase, type CaseSharePackage } from '../utils/caseSharing';
import { copyToClipboard } from '../utils/clipboard';
import { HuginnAvatar } from './HuginnAvatar';
import { resolveHuginnContext } from '../data/huginnDialogues';
import confetti from 'canvas-confetti';
import {
  FileText,
  Terminal as TerminalIcon,
  PlusCircle,
  ShieldCheck,
  Search,
  Pin,
  Copy,
  Check,
  Download,
  Share2,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRight,
  Star,
  ExternalLink
} from 'lucide-react';

const TELEGRAM_CHANNEL_URL = 'https://t.me/cyberzero_lab';

function openTelegramChannel(e: React.MouseEvent<HTMLAnchorElement>): void {
  const tg = (window as unknown as {
    Telegram?: { WebApp?: { openTelegramLink?: (url: string) => void } };
  }).Telegram?.WebApp;
  if (tg && typeof tg.openTelegramLink === 'function') {
    e.preventDefault();
    tg.openTelegramLink(TELEGRAM_CHANNEL_URL);
  }
}

export const IncidentHub: React.FC = () => {
  const {
    user,
    completeCase,
    claimReward,
    checkAndUpdateStreak,
    saveReport,
    deductLife,
    communityCases,
    addCommunityCase,
    activeCaseId,
    setActiveCaseId
  } = useGame();

  const [activeTab, setActiveTab] = useState<'dossier' | 'practice' | 'reports' | 'builder'>('dossier');
  const [selectedDossier, setSelectedDossier] = useState<IncidentDossier>(DAILY_INCIDENT_DOSSIERS[0]);

  // Combined ready-made and community practice cases (sorted by selected track if specialized)
  const selectedTrack = user.selectedTrack ?? 'core';
  const allPracticeCases = useMemo(() => {
    const combined = [...communityCases, ...READY_MADE_PRACTICE_CASES];
    if (selectedTrack === 'core') return combined;
    return [...combined].sort((a, b) => {
      const aMatch = Boolean(a.tracks?.includes(selectedTrack));
      const bMatch = Boolean(b.tracks?.includes(selectedTrack));
      if (aMatch === bMatch) return 0;
      return aMatch ? -1 : 1;
    });
  }, [communityCases, selectedTrack]);

  const [selectedCase, setSelectedCase] = useState<PracticeCase | null>(null);

  // Verdict question state (Daily Dossier)
  const [verdictOption, setVerdictOption] = useState<number | null>(null);
  const [verdictSolved, setVerdictSolved] = useState(false);

  // Practice case solving state
  const [taskAnswers, setTaskAnswers] = useState<Record<string, string>>({});
  const [taskStatus, setTaskStatus] = useState<Record<string, boolean>>({});

  // SIEM Log Generator & Filter state
  const siemLogs = useMemo(() => {
    return selectedCase ? generateCaseLogs(selectedCase.id) : [];
  }, [selectedCase]);

  const [siemSearchQuery, setSiemSearchQuery] = useState('');
  const [siemSourceFilter, setSiemSourceFilter] = useState<'ALL' | 'AUTH' | 'CRON' | 'SYSTEM' | 'SECURITY'>('ALL');
  const [siemLevelFilter, setSiemLevelFilter] = useState<'ALL' | 'WARN_CRIT'>('ALL');
  const [pinnedLogIds, setPinnedLogIds] = useState<string[]>([]);
  const [showSiemPanel, setShowSiemPanel] = useState(true);

  // In-Memory Virtual File System (VFS) Terminal state
  const [showVfsTerminal, setShowVfsTerminal] = useState(false);
  const [vfsSession, setVfsSession] = useState<VfsSession>(() => createVfsSession('default'));
  const [vfsInput, setVfsInput] = useState('');
  const [vfsLogs, setVfsLogs] = useState<Array<{ cmd: string; output: string; cwd: string }>>([]);

  // Report writing in practice case
  const [showReportForm, setShowReportForm] = useState(false);
  const [pExecSummary, setPExecSummary] = useState('');
  const [pTimelineIocs, setPTimelineIocs] = useState('');
  const [pRootCause, setPRootCause] = useState('');
  const [pRemediation, setPRemediation] = useState('');
  const [reportEvaluation, setReportEvaluation] = useState<ReportEvaluationResult | null>(null);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const isSubmittingReportRef = useRef(false);

  // Timer refs for cleanup
  const reportSubmitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const importModalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTokenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedWebTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (reportSubmitTimerRef.current) clearTimeout(reportSubmitTimerRef.current);
      if (importModalTimerRef.current) clearTimeout(importModalTimerRef.current);
      if (copiedTokenTimerRef.current) clearTimeout(copiedTokenTimerRef.current);
      if (copiedWebTimerRef.current) clearTimeout(copiedWebTimerRef.current);
      if (copiedTgTimerRef.current) clearTimeout(copiedTgTimerRef.current);
    };
  }, []);

  // P2P Case Import Modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importTokenInput, setImportTokenInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  // Custom Case Builder state
  const [customTitle, setCustomTitle] = useState('');
  const [customAuthor, setCustomAuthor] = useState('');
  const [customDifficulty, setCustomDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'ZeroDay'>('Medium');
  const [customTarget, setCustomTarget] = useState('Ubuntu 22.04 LTS (prod-app-01)');
  const [customScenario, setCustomScenario] = useState('');
  const [customLogs, setCustomLogs] = useState('');
  const [customQuestion, setCustomQuestion] = useState('');
  const [customAnswer, setCustomAnswer] = useState('');
  const [customHint, setCustomHint] = useState('');
  const [exportPackage, setExportPackage] = useState<CaseSharePackage | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedWeb, setCopiedWeb] = useState(false);
  const [copiedTg, setCopiedTg] = useState(false);

  // Method to apply case selection and reset investigation state (pure state updates, safe during render)
  const applyCaseSelection = useCallback((cs: PracticeCase) => {
    setSelectedCase(cs);
    setShowReportForm(false);
    setIsSubmittingReport(false);
    setTaskAnswers({});
    setTaskStatus({});
    setPExecSummary('');
    setPTimelineIocs('');
    setPRootCause('');
    setPRemediation('');
    setReportEvaluation(null);
    setPinnedLogIds([]);
    setSiemSearchQuery('');
    setSiemSourceFilter('ALL');
    setSiemLevelFilter('ALL');

    const preset = cs.id === 'case_linux_suid_cron' ? 'case_linux_suid_cron' : 'default';
    const session = createVfsSession(preset);
    setVfsSession(session);
    setVfsLogs([
      { cmd: 'whoami && hostname', output: `operator\n${cs.targetSystem.split(' ')[0].toLowerCase()}`, cwd: session.cwd },
      { cmd: 'pwd', output: '/home/operator', cwd: session.cwd }
    ]);
    setVfsInput('');
  }, []);

  const handleSelectCase = useCallback((cs: PracticeCase) => {
    if (reportSubmitTimerRef.current) {
      clearTimeout(reportSubmitTimerRef.current);
      reportSubmitTimerRef.current = null;
    }
    isSubmittingReportRef.current = false;
    sound.playBeep(1100, 0.05);
    applyCaseSelection(cs);
  }, [applyCaseSelection]);

  // Adjust local state during render when deep-linked activeCaseId changes (avoids set-state-in-effect)
  const [processedDeepLinkId, setProcessedDeepLinkId] = useState<string | null>(null);
  if (activeCaseId && activeCaseId !== processedDeepLinkId) {
    setProcessedDeepLinkId(activeCaseId);
    const match = allPracticeCases.find((c) => c.id === activeCaseId);
    if (match) {
      applyCaseSelection(match);
      setActiveTab('practice');
    }
  }

  // Clear deep-linked activeCaseId in parent context after commit
  useEffect(() => {
    if (activeCaseId && activeCaseId === processedDeepLinkId) {
      setActiveCaseId(null);
    }
  }, [activeCaseId, processedDeepLinkId, setActiveCaseId]);

  // Close open modals on Escape
  useEffect(() => {
    if (!showImportModal && !showReportForm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showImportModal) {
          setShowImportModal(false);
        } else if (showReportForm) {
          setShowReportForm(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showImportModal, showReportForm]);

  // Dossier completion state including claimed rewards
  const isDossierClaimed = Boolean(user.claimedRewards?.includes('dossier:' + selectedDossier.id));
  const isVerdictCompleted = verdictSolved || isDossierClaimed;

  // Verdict submission handler (Daily Dossier)
  const handleVerdictSubmit = (idx: number) => {
    if (isVerdictCompleted) return;
    setVerdictOption(idx);
    if (idx === selectedDossier.verdictQuestion.correctIndex) {
      sound.playSuccess();
      setVerdictSolved(true);
      claimReward('dossier:' + selectedDossier.id, 100);
      checkAndUpdateStreak();
      confetti({ particleCount: 50, spread: 60 });
    } else {
      sound.playError();
    }
  };

  // Task answer check with Zero Trust Salted Hashes
  const handleCheckAnswer = (task: PracticeTask) => {
    const userAnswer = (taskAnswers[task.id] || '').trim();
    if (!userAnswer) return;

    const hashes = task.acceptedHashes || (task.expectedHash ? [task.expectedHash] : []);
    const isCorrect = hashes.length > 0
      ? verifyHash(userAnswer, hashes)
      : (task.flagOrAnswer ? userAnswer.toLowerCase() === task.flagOrAnswer.toLowerCase() : false);

    if (isCorrect) {
      sound.playSuccess();
      setTaskStatus((prev) => ({ ...prev, [task.id]: true }));
      claimReward('task:' + (selectedCase ? selectedCase.id : activeCaseId || '') + ':' + task.id, 50);
    } else {
      sound.playError();
      setTaskStatus((prev) => ({ ...prev, [task.id]: false }));
    }
  };

  // Pin / unpin SIEM Log as IoC evidence into report draft
  const handlePinSiemLog = (entry: SiemLogEntry) => {
    sound.playKeyClick();
    const snippet = `[${entry.timestamp}] [${entry.source}] ${entry.message}`;
    const isAlreadyPinned = pinnedLogIds.includes(entry.id);

    if (isAlreadyPinned) {
      setPinnedLogIds((prev) => prev.filter((id) => id !== entry.id));
      setPTimelineIocs((prev) =>
        prev
          .split('\n')
          .filter((line) => line !== snippet)
          .join('\n')
      );
    } else {
      setPinnedLogIds((prev) => [...prev, entry.id]);
      setPTimelineIocs((prev) => {
        const existingLines = prev ? prev.split('\n') : [];
        if (existingLines.includes(snippet)) return prev;
        return prev ? `${prev}\n${snippet}` : snippet;
      });
    }
  };

  // Execute command in in-memory VFS
  const executeVfsCommand = (cmdToRun: string) => {
    const promptCwd = vfsSession.cwd;
    try {
      const res = vfsSession.execute(cmdToRun);
      sound.playKeyClick();
      if (res.output === '\x1b[2J\x1b[H') {
        setVfsLogs([]);
      } else {
        setVfsLogs((prev) => [...prev, { cmd: cmdToRun, output: res.output, cwd: promptCwd }]);
      }
    } catch (err) {
      sound.playError();
      const errorMsg = err instanceof Error ? err.message : String(err);
      setVfsLogs((prev) => [...prev, { cmd: cmdToRun, output: `bash: internal error: ${errorMsg}`, cwd: promptCwd }]);
    }
  };

  const handleVfsCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vfsInput.trim()) return;
    const cmdToRun = vfsInput;
    setVfsInput('');
    executeVfsCommand(cmdToRun);
  };

  // Submit Practice Case Report through Heuristic Rubric Evaluator
  const handleSubmitPracticeReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || isSubmittingReportRef.current) return;

    // Use rubric from REPORT_RUBRICS or construct dynamic rubric for custom/community cases
    const rubric: ReportRubric = REPORT_RUBRICS[selectedCase.id] || {
      caseId: selectedCase.id,
      executiveSummary: {
        minLength: 25,
        requiredRoots: ['инцидент', 'атак', 'доступ', 'хост', 'сервер', 'утечк', 'взлом']
      },
      timelineAndIocs: {
        minIocMatches: Math.min(1, selectedCase.tasks.length),
        genericHint: 'В таймлайне не зафиксированы ключевые IoC расследования (IP-адреса, пути файлов или учетные записи).',
        iocChecks: selectedCase.tasks.map((t) => ({
          description: t.description,
          acceptedHashes: t.acceptedHashes || (t.expectedHash ? [t.expectedHash] : [])
        }))
      },
      rootCauseAnalysis: {
        minLength: 20,
        requiredRoots: ['уязвимост', 'ошибк', 'доступ', 'парол', 'конфигурац', 'root', 'привилег'],
        genericHint: 'Опишите вектор компрометации и первопричину.'
      },
      remediationPlan: {
        minLength: 20,
        requiredRoots: ['удал', 'блок', 'ротац', 'патч', 'обновлен', 'настройк', 'gpo'],
        minRootMatches: 1,
        genericHint: 'Укажите шаги по устранению уязвимости.'
      }
    };

    const submission = {
      caseId: selectedCase.id,
      executiveSummary: pExecSummary,
      timelineIoCs: pTimelineIocs,
      rootCauseAnalysis: pRootCause,
      remediationPlan: pRemediation
    };

    const evalResult = evaluateIncidentReport(submission, rubric);
    setReportEvaluation(evalResult);

    trackEvent('incident_submit', {
      track: user.selectedTrack ?? 'core',
      caseId: selectedCase.isCommunity ? 'community_case' : selectedCase.id,
      isCommunity: Boolean(selectedCase.isCommunity),
      status: evalResult.status === 'APPROVED' ? 'approved' : 'rejected',
      scorePct: evalResult.percentage
    });

    if (evalResult.status === 'APPROVED') {
      isSubmittingReportRef.current = true;
      setIsSubmittingReport(true);
      sound.playSuccess();
      confetti({ particleCount: 100, spread: 80 });

      saveReport({
        caseId: selectedCase.id,
        caseTitle: selectedCase.title,
        author: user.username,
        executiveSummary: pExecSummary,
        timelineIoCs: pTimelineIocs,
        rootCauseAnalysis: pRootCause,
        remediationPlan: pRemediation,
        grade: evalResult.percentage >= 90 ? 'PERFECT' : 'APPROVED',
        scoreXp: 250
      });

      completeCase(selectedCase.id, 250);
      if (reportSubmitTimerRef.current) clearTimeout(reportSubmitTimerRef.current);
      reportSubmitTimerRef.current = setTimeout(() => {
        setShowReportForm(false);
        setSelectedCase(null);
        setReportEvaluation(null);
        setIsSubmittingReport(false);
        isSubmittingReportRef.current = false;
      }, 2500);
    } else {
      sound.playError();
      deductLife();
    }
  };

  // Custom case export & publish
  const handlePublishCustomCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle || !customScenario || !customAnswer) return;

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pkg = exportCase(
      {
        title: customTitle,
        author: customAuthor || user.username,
        difficulty: customDifficulty,
        scenario: customScenario,
        targetSystem: customTarget,
        rawLogs: customLogs || 'System logs unavailable.',
        taskQuestion: customQuestion || 'Определите ключевой индикатор компрометации (IoC).',
        taskAnswerPlain: customAnswer,
        taskHint: customHint || 'Изучите файл incident_evidence.log'
      },
      origin
    );

    setExportPackage(pkg);

    // Also import into player's local community cases so they can test it immediately
    const imported = importCase(pkg.cipherToken);
    if (imported) {
      addCommunityCase(imported);
    }

    sound.playSuccess();
    claimReward('publish:' + hashWithSalt(customTitle.trim() + ':' + customAnswer.trim()), 150);
  };

  // Handle manual P2P import from token or URL
  const handleManualImport = (e: React.FormEvent) => {
    e.preventDefault();
    setImportError(null);
    setImportSuccessMsg(null);

    if (!importTokenInput.trim()) {
      setImportError('Введите токен или ссылку для импорта.');
      return;
    }

    const imported = importCase(importTokenInput);
    if (!imported) {
      sound.playError();
      setImportError('Неверный токен или повреждённые данные кейса. Проверьте формат CZ-CASE или ссылку.');
      return;
    }

    addCommunityCase(imported);
    handleSelectCase(imported);
    sound.playSuccess();
    setImportSuccessMsg(`Сценарий «${imported.title}» загружен`);
    if (importModalTimerRef.current) clearTimeout(importModalTimerRef.current);
    importModalTimerRef.current = setTimeout(() => {
      setShowImportModal(false);
      setImportTokenInput('');
      setImportSuccessMsg(null);
    }, 1500);
  };

  // Filtered SIEM logs
  const filteredSiemLogs = useMemo(
    () =>
      filterSiemLogs(siemLogs, {
        searchQuery: siemSearchQuery,
        sourceFilter: siemSourceFilter,
        levelFilter: siemLevelFilter
      }),
    [siemLogs, siemSearchQuery, siemSourceFilter, siemLevelFilter]
  );

  const trackLabels: Record<CaseTrack, string> = {
    blue: 'Blue',
    red: 'Red',
    purple: 'Purple'
  };

  const trackBadgeStyle: Record<CaseTrack, string> = {
    blue: 'text-[var(--status-info)] border-[var(--status-info)]/30 bg-[var(--status-info)]/10',
    red: 'text-[var(--status-danger)] border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10',
    purple: 'text-[var(--status-warn)] border-[var(--status-warn)]/30 bg-[var(--status-warn)]/10'
  };

  return (
    <div className="space-y-6 pb-8 w-full font-sans text-[var(--text-primary)]">
      {/* Header & Navigation Sub-Tabs */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
              03 · Центр инцидентов
            </span>
            <h1 className="text-2xl font-medium tracking-[-0.015em] text-[var(--text-primary)] mt-1">
              Рабочая станция расследований
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono text-[var(--text-muted)] tabular-nums">
            <span>Кейсов: {allPracticeCases.length}</span>
            <span>·</span>
            <span>Отчётов: {user.savedReports.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {[
            { id: 'dossier', label: 'Чёрный архив', count: DAILY_INCIDENT_DOSSIERS.length, icon: FileText },
            { id: 'practice', label: 'Учебный полигон', count: allPracticeCases.length, icon: TerminalIcon },
            { id: 'reports', label: 'Портфолио', count: user.savedReports.length, icon: ShieldCheck },
            { id: 'builder', label: 'Конструктор', count: null, icon: PlusCircle }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playBeep(980, 0.04);
                  setActiveTab(tab.id as typeof activeTab);
                }}
                className={`flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-lg text-sm font-medium whitespace-nowrap transition-colors border cursor-pointer active:scale-[0.98] ${
                  isActive
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-b-2 border-b-[var(--accent)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>
                  {tab.label}
                  {tab.count !== null ? ` (${tab.count})` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DAILY INCIDENT DOSSIER */}
      {activeTab === 'dossier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Dossier Selector Rail */}
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs text-[var(--text-muted)] px-1">Архивные инциденты</p>
            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
              {DAILY_INCIDENT_DOSSIERS.map((d, index) => {
                const isSelected = selectedDossier.id === d.id;
                const isDone = Boolean(user.claimedRewards?.includes('dossier:' + d.id));
                return (
                  <button
                    key={d.id}
                    onClick={() => {
                      sound.playBeep(1100, 0.04);
                      setSelectedDossier(d);
                      setVerdictOption(null);
                      setVerdictSolved(false);
                    }}
                    className={`text-left px-4 py-3 min-h-[44px] rounded-xl border transition-colors cursor-pointer shrink-0 lg:shrink lg:w-full active:scale-[0.98] ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--accent)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)] tabular-nums mb-1">
                      <span>{String(index + 1).padStart(2, '0')} · {d.year}</span>
                      {isDone && (
                        <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="text-sm font-medium text-[var(--text-primary)] whitespace-nowrap lg:whitespace-normal">
                      {d.title.split(':')[0]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Incident Dossier Sheet */}
          <div className="lg:col-span-8 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
            <div className="border-b border-[var(--border-subtle)] pb-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)] tabular-nums">
                <span>Архивное досье · {selectedDossier.year}</span>
                <span className="bg-[var(--bg-elevated)] text-[var(--text-secondary)] px-2 py-1 rounded-md border border-[var(--border-subtle)]">
                  {selectedDossier.threatActor}
                </span>
              </div>
              <h2 className="text-lg font-medium text-[var(--text-primary)] leading-snug">
                {selectedDossier.title}
              </h2>
              <div className="text-sm text-[var(--text-secondary)]">
                <span className="font-medium text-[var(--text-primary)]">Жертва и цель: </span>
                {selectedDossier.target}
              </div>
            </div>

            {/* Impact & Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl space-y-1">
                <span className="text-xs font-medium text-[var(--text-secondary)] block">
                  Масштаб ущерба
                </span>
                <p className="text-[var(--text-primary)] leading-relaxed">{selectedDossier.impact}</p>
              </div>
              <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl space-y-1">
                <span className="text-xs font-medium text-[var(--text-secondary)] block">
                  Первопричина (Root Cause)
                </span>
                <p className="text-[var(--text-primary)] leading-relaxed">{selectedDossier.rootCause}</p>
              </div>
            </div>

            {/* Kill Chain Steps */}
            <div className="space-y-3">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Хронология вторжения (Cyber Kill Chain)
              </span>
              <div className="space-y-2 font-mono text-xs">
                {selectedDossier.killChainSteps.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-info)] rounded-lg text-[var(--text-primary)] leading-relaxed"
                  >
                    {step}
                  </div>
                ))}
              </div>
            </div>

            {/* Post-Mortem & Lessons Learned */}
            <div className="space-y-3">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Уроки индустрии и постмортем
              </span>
              <ul className="list-disc list-inside space-y-2 text-sm text-[var(--text-primary)] leading-relaxed bg-[var(--bg-elevated)] p-4 rounded-xl border border-[var(--border-subtle)]">
                {selectedDossier.postMortemLessons.map((lesson, idx) => (
                  <li key={idx}>{lesson}</li>
                ))}
              </ul>
            </div>

            {/* Interactive Verdict Question */}
            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Вердикт аналитика
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                  +100 XP за верный ответ
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {selectedDossier.verdictQuestion.question}
              </p>

              <div className="space-y-2">
                {selectedDossier.verdictQuestion.options.map((opt, idx) => {
                  const isSelected = verdictOption === idx;
                  const isCorrect = idx === selectedDossier.verdictQuestion.correctIndex;
                  return (
                    <button
                      key={idx}
                      disabled={isVerdictCompleted}
                      onClick={() => handleVerdictSubmit(idx)}
                      className={`w-full text-left p-3 min-h-[44px] rounded-lg border text-sm transition-colors cursor-pointer disabled:cursor-default active:scale-[0.98] ${
                        isVerdictCompleted && isCorrect
                          ? 'border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                          : isSelected && !isCorrect
                          ? 'border-[var(--status-danger)]/50 border-l-2 border-l-[var(--status-danger)] bg-[var(--bg-elevated)] text-[var(--status-danger)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums mr-2">
                        [{idx + 1}]
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {isVerdictCompleted && (
                <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-success)] text-[var(--text-primary)] text-sm rounded-lg flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--status-success)]" strokeWidth={1.5} />
                  <span>Вердикт подтверждён. Кейс закрыт в зачёт дневного стрейка.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: READY-MADE & COMMUNITY PRACTICE CASES */}
      {activeTab === 'practice' && (
        <div className="space-y-6">
          {!selectedCase ? (
            /* Case Selection Grid & P2P Import Bar */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 rounded-xl">
                <div className="text-sm text-[var(--text-secondary)]">
                  Выберите сценарий расследования или загрузите кейс от сообщества.
                </div>
                <button
                  onClick={() => setShowImportModal(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] rounded-lg text-sm font-medium hover:bg-[var(--bg-base)] transition-colors cursor-pointer shrink-0 active:scale-[0.98]"
                >
                  <Download className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                  <span>Импортировать сценарий (P2P)</span>
                </button>
              </div>

              {/* Import Modal */}
              {showImportModal && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="import-modal-title"
                  className="p-5 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-lg space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                    <span
                      id="import-modal-title"
                      className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2"
                    >
                      <Share2 className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                      <span>Импорт кейса (CZ-CASE / Telegram URL)</span>
                    </span>
                    <button
                      type="button"
                      aria-label="Закрыть окно импорта"
                      onClick={() => setShowImportModal(false)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                  <form onSubmit={handleManualImport} className="space-y-4">
                    <textarea
                      value={importTokenInput}
                      onChange={(e) => setImportTokenInput(e.target.value)}
                      placeholder="Вставьте токен CZ-CASE или ссылку ?case= / ?startapp=case_"
                      rows={3}
                      className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                    />
                    {importError && (
                      <p className="text-xs text-[var(--status-danger)] flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>{importError}</span>
                      </p>
                    )}
                    {importSuccessMsg && (
                      <p className="text-xs text-[var(--status-success)] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>{importSuccessMsg}</span>
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowImportModal(false)}
                        className="px-4 py-2 min-h-[44px] rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 min-h-[44px] bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
                      >
                        Загрузить
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Case Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allPracticeCases.map((cs) => {
                  const isSolved = user.completedCases.includes(cs.id);
                  const isTrackRecommended = selectedTrack !== 'core' && Boolean(cs.tracks?.includes(selectedTrack));
                  return (
                    <div
                      key={cs.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectCase(cs)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectCase(cs);
                        }
                      }}
                      className={`p-5 rounded-2xl border cursor-pointer transition-colors flex flex-col justify-between gap-4 ${
                        isSolved
                          ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)]'
                          : isTrackRecommended
                            ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] border-l-2 border-l-[var(--accent)] hover:bg-[var(--bg-elevated)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[var(--text-secondary)]">
                              {cs.isCommunity ? 'Сообщество' : `Сектор ${cs.sectorId}`}
                            </span>
                            {cs.author && (
                              <span className="text-[var(--text-muted)]">@{cs.author}</span>
                            )}
                            {isTrackRecommended && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-base)] text-[var(--accent)] text-xs font-medium">
                                <Star className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                                <span>Рекомендовано</span>
                              </span>
                            )}
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--bg-base)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                            {cs.difficulty}
                          </span>
                        </div>

                        {cs.tracks && cs.tracks.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 font-mono">
                            {cs.tracks.map((tr) => (
                              <span
                                key={tr}
                                className={`text-xs px-2 py-0.5 rounded-md border font-medium ${trackBadgeStyle[tr]}`}
                              >
                                {trackLabels[tr]}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="space-y-1">
                          <h3 className="text-base font-medium text-[var(--text-primary)] leading-snug">
                            {cs.title}
                          </h3>
                          <p className="text-sm text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                            {cs.scenario}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-3 font-mono">
                        <span className="truncate">Хост: {cs.targetSystem.split('(')[0].trim()}</span>
                        <span
                          className={`font-sans text-xs font-medium flex items-center gap-1 shrink-0 ${
                            isSolved ? 'text-[var(--status-success)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {isSolved ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                              <span>Расследовано</span>
                            </>
                          ) : (
                            <>
                              <span>Начать</span>
                              <ArrowRight className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Investigation Workbench — Full-width SOC Station */
            <div className="space-y-6">
              {/* Case Header Strip */}
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 rounded-2xl space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div className="space-y-1">
                    <button
                      onClick={() => setSelectedCase(null)}
                      className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-2 min-h-[44px] -ml-1 px-1 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                      <span>Назад к списку кейсов</span>
                    </button>
                    <h2 className="text-xl font-medium text-[var(--text-primary)] leading-snug">
                      {selectedCase.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="px-3 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      Система: {selectedCase.targetSystem}
                    </span>
                    <span className="px-3 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      Улик: {pinnedLogIds.length}
                    </span>
                  </div>
                </div>

                {/* Scenario Context */}
                <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] rounded-xl text-sm text-[var(--text-primary)] leading-relaxed">
                  <span className="font-medium text-[var(--text-secondary)] mr-2">Описание инцидента:</span>
                  {selectedCase.scenario}
                </div>
              </div>

              {/* Split SOC Workbench Columns on Desktop */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Left Column: SIEM Stream + VFS Terminal */}
                <div className="xl:col-span-7 space-y-6 min-w-0">
                  {/* 1. SIEM / LOG FILTER TRAINER */}
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                          <Search className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                          <span>SIEM-монитор событий</span>
                        </span>
                        <span className="text-xs bg-[var(--bg-elevated)] text-[var(--text-secondary)] px-2 py-1 rounded-md font-mono tabular-nums border border-[var(--border-subtle)]">
                          {filteredSiemLogs.length} / {siemLogs.length}
                        </span>
                      </div>
                      <button
                        onClick={() => setShowSiemPanel(!showSiemPanel)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 min-h-[44px] px-2 transition-colors cursor-pointer"
                      >
                        {showSiemPanel ? (
                          <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                        )}
                        <span>{showSiemPanel ? 'Свернуть' : 'Развернуть'}</span>
                      </button>
                    </div>

                    {showSiemPanel && (
                      <div className="space-y-3">
                        {/* SIEM Filter Controls */}
                        <div className="flex flex-col gap-2 text-xs font-mono">
                          <div className="relative">
                            <Search
                              className="w-4 h-4 absolute left-3 top-3 text-[var(--text-muted)]"
                              strokeWidth={1.5}
                            />
                            <input
                              type="text"
                              value={siemSearchQuery}
                              onChange={(e) => setSiemSearchQuery(e.target.value)}
                              placeholder="Поиск по regex или строке (IP, sshd, useradd, sudo, curl)"
                              className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {/* Source Filter Buttons */}
                            <div className="flex flex-wrap gap-2">
                              {(['ALL', 'AUTH', 'CRON', 'SYSTEM', 'SECURITY'] as const).map((src) => (
                                <button
                                  key={src}
                                  onClick={() => setSiemSourceFilter(src)}
                                  className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                    siemSourceFilter === src
                                      ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] border-b-2 border-b-[var(--accent)] text-[var(--text-primary)]'
                                      : 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {src}
                                </button>
                              ))}
                            </div>

                            {/* Severity Toggle */}
                            <button
                              onClick={() => setSiemLevelFilter(siemLevelFilter === 'ALL' ? 'WARN_CRIT' : 'ALL')}
                              className={`px-3 py-2 min-h-[44px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap flex items-center justify-center gap-2 cursor-pointer ${
                                siemLevelFilter === 'WARN_CRIT'
                                  ? 'bg-[var(--bg-elevated)] border-[var(--status-danger)]/50 text-[var(--status-danger)]'
                                  : 'bg-[var(--bg-base)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {siemLevelFilter === 'WARN_CRIT' ? (
                                <>
                                  <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                                  <span>WARN / CRIT</span>
                                </>
                              ) : (
                                <span>ALL SEV</span>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* SIEM Log Stream View */}
                        <div className="border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-terminal)] max-h-80 overflow-y-auto font-mono text-xs divide-y divide-[var(--border-subtle)]">
                          {filteredSiemLogs.length === 0 ? (
                            <div className="p-6 text-center text-[var(--text-muted)] font-sans text-sm">
                              Событий по заданным фильтрам не обнаружено.
                            </div>
                          ) : (
                            filteredSiemLogs.map((entry) => {
                              const isPinned = pinnedLogIds.includes(entry.id);
                              const levelColor =
                                entry.level === 'CRIT'
                                  ? 'text-[var(--status-danger)]'
                                  : entry.level === 'WARN'
                                  ? 'text-[var(--status-warn)]'
                                  : 'text-[var(--text-muted)]';

                              return (
                                <div
                                  key={entry.id}
                                  className={`p-3 flex items-start justify-between gap-3 hover:bg-[var(--bg-elevated)] transition-colors ${
                                    isPinned ? 'bg-[var(--bg-elevated)] border-l-2 border-l-[var(--accent)]' : ''
                                  }`}
                                >
                                  <div className="flex-1 space-y-1 leading-relaxed min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                                      <span className="text-[var(--text-muted)]">{entry.timestamp}</span>
                                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                                        {entry.source}
                                      </span>
                                      <span className={`font-medium ${levelColor}`}>
                                        [{entry.level}]
                                      </span>
                                    </div>
                                    <div className="text-[var(--text-primary)] break-all">{entry.message}</div>
                                  </div>

                                  <button
                                    onClick={() => handlePinSiemLog(entry)}
                                    title="Закрепить строку как улику (Pin IoC)"
                                    className={`flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-lg text-xs font-mono transition-colors whitespace-nowrap cursor-pointer border shrink-0 active:scale-[0.98] ${
                                      isPinned
                                        ? 'bg-[var(--bg-surface)] border-[var(--accent)] text-[var(--accent)] font-medium'
                                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    <Pin className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                                    <span>{isPinned ? 'Улика' : 'Pin IoC'}</span>
                                  </button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. IN-MEMORY VFS TERMINAL WORKBENCH */}
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                          <TerminalIcon className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                          <span>Интерактивный VFS-терминал хоста</span>
                        </span>
                        <span className="text-xs text-[var(--text-muted)] font-mono px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                          {vfsSession.cwd}
                        </span>
                      </div>
                      <button
                        onClick={() => setShowVfsTerminal(!showVfsTerminal)}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 min-h-[44px] px-2 transition-colors cursor-pointer"
                      >
                        {showVfsTerminal ? (
                          <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                        )}
                        <span>{showVfsTerminal ? 'Скрыть терминал' : 'Открыть терминал'}</span>
                      </button>
                    </div>

                    {showVfsTerminal && (
                      <div className="space-y-3">
                        {/* Quick Command Hints Bar */}
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <span className="text-[var(--text-muted)] font-sans">Быстрые команды:</span>
                          {['ls -la', 'pwd', 'cat /etc/crontab', 'find / -perm -4000', 'ps aux', 'whoami'].map((qCmd) => (
                            <button
                              key={qCmd}
                              onClick={() => executeVfsCommand(qCmd)}
                              className="bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] px-3 py-2 min-h-[44px] rounded-md transition-colors cursor-pointer active:scale-[0.98]"
                            >
                              {qCmd}
                            </button>
                          ))}
                        </div>

                        {/* Terminal Output Display */}
                        <div className="border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-terminal)] p-4 font-mono text-xs max-h-60 overflow-y-auto space-y-3">
                          {vfsLogs.map((log, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[var(--accent)]">operator@host:{log.cwd}$</span>
                                <span className="text-[var(--text-primary)] font-medium">{log.cmd}</span>
                              </div>
                              {log.output && (
                                <pre className="text-[var(--text-secondary)] whitespace-pre-wrap pl-3 leading-relaxed">
                                  {log.output}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Terminal Input Form */}
                        <form onSubmit={handleVfsCommandSubmit} className="flex gap-2">
                          <div className="flex-1 flex items-center min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg px-3 py-2 text-xs font-mono">
                            <span className="text-[var(--text-muted)] mr-2">$</span>
                            <input
                              type="text"
                              value={vfsInput}
                              onChange={(e) => setVfsInput(e.target.value)}
                              placeholder="Введите bash-команду (ls, cd, cat, grep, find, ps, crontab)"
                              className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)]"
                            />
                          </div>
                          <button
                            type="submit"
                            className="px-4 py-2 min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] font-medium rounded-lg text-xs hover:bg-[var(--bg-base)] font-mono cursor-pointer transition-colors active:scale-[0.98]"
                          >
                            Enter
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Artifacts + Investigation Tasks + Report Trigger */}
                <div className="xl:col-span-5 space-y-6 min-w-0">
                  {/* 3. ARTIFACTS & LOGS VIEWER */}
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-2xl p-4 sm:p-5 space-y-3">
                    <span className="text-sm font-medium text-[var(--text-primary)] block">
                      Извлечённые артефакты и дампы логов
                    </span>
                    <div className="space-y-3">
                      {selectedCase.artifactsLogs.map((art, idx) => (
                        <div key={idx} className="border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-terminal)] overflow-hidden">
                          <div className="bg-[var(--bg-elevated)] px-3 py-2 border-b border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] flex items-center justify-between gap-2">
                            <span className="truncate">{art.filename}</span>
                            <span className="text-[var(--text-muted)] shrink-0">Raw</span>
                          </div>
                          <pre className="p-3 text-xs font-mono text-[var(--text-secondary)] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-56">
                            {art.content}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4. INVESTIGATION TASKS WITH ZERO TRUST HASHES */}
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-2xl p-4 sm:p-5 space-y-4">
                    <span className="text-sm font-medium text-[var(--text-primary)] block">
                      Задачи расследования
                    </span>

                    <div className="space-y-3">
                      {selectedCase.tasks.map((task) => {
                        const isTaskClaimed = Boolean(selectedCase && user.claimedRewards?.includes(`task:${selectedCase.id}:${task.id}`));
                        const isSuccess = taskStatus[task.id] === true || isTaskClaimed;
                        const isFail = taskStatus[task.id] === false && !isTaskClaimed;

                        return (
                          <div
                            key={task.id}
                            className={`p-4 bg-[var(--bg-base)] border border-[var(--border-subtle)] rounded-xl space-y-3 ${
                              isSuccess ? 'border-l-2 border-l-[var(--status-success)]' : ''
                            }`}
                          >
                            <p className="text-sm text-[var(--text-primary)] font-medium leading-relaxed">
                              {task.description}
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={taskAnswers[task.id] || ''}
                                onChange={(e) => setTaskAnswers({ ...taskAnswers, [task.id]: e.target.value })}
                                placeholder="Введите значение или индикатор"
                                className="flex-1 min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg px-3 py-2 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                              />
                              <button
                                onClick={() => handleCheckAnswer(task)}
                                className="px-4 py-2 min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] font-medium rounded-lg text-xs hover:bg-[var(--bg-surface)] cursor-pointer transition-colors shrink-0 active:scale-[0.98]"
                              >
                                Проверить
                              </button>
                            </div>

                            {isSuccess && (
                              <p className="text-[var(--status-success)] text-xs font-mono tabular-nums flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                                <span>Индикатор подтверждён (+50 XP)</span>
                              </p>
                            )}
                            {isFail && (
                              <p className="text-[var(--status-danger)] text-xs flex items-center gap-2">
                                <XCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                                <span>Не совпадает. Подсказка: {task.hint}</span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Incident Report Trigger (Primary CTA) */}
                    <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end">
                      <button
                        onClick={() => setShowReportForm(true)}
                        className="w-full sm:w-auto bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 min-h-[44px] rounded-lg text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
                      >
                        <span>Перейти к составлению отчета об инциденте</span>
                        <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Report Builder Modal / Form */}
              {showReportForm && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="report-modal-title"
                  className="p-5 sm:p-6 border border-[var(--border-strong)] bg-[var(--bg-surface)] rounded-2xl shadow-lg space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <h4 id="report-modal-title" className="text-base font-medium text-[var(--text-primary)]">
                      Форма отчёта об инциденте
                    </h4>
                    <button
                      type="button"
                      aria-label="Закрыть форму отчёта"
                      onClick={() => setShowReportForm(false)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  {reportEvaluation && (
                    <div
                      className={`p-4 rounded-xl text-sm border border-[var(--border-subtle)] border-l-2 bg-[var(--bg-elevated)] space-y-3 ${
                        reportEvaluation.status === 'APPROVED'
                          ? 'border-l-[var(--status-success)]'
                          : 'border-l-[var(--status-danger)]'
                      }`}
                    >
                      <div
                        className={`font-medium flex items-center gap-2 font-mono tabular-nums ${
                          reportEvaluation.status === 'APPROVED'
                            ? 'text-[var(--status-success)]'
                            : 'text-[var(--status-danger)]'
                        }`}
                      >
                        {reportEvaluation.status === 'APPROVED' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        )}
                        <span>
                          {reportEvaluation.status === 'APPROVED' ? 'Вердикт: принято' : 'Вердикт: отклонено'} (
                          {reportEvaluation.percentage}%)
                        </span>
                      </div>
                      <p className="text-[var(--text-primary)] leading-relaxed">{reportEvaluation.zeroComment}</p>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
                        <HuginnAvatar
                          size="sm"
                          emotion={reportEvaluation.status === 'APPROVED' ? 'proud' : 'angry'}
                          rank={user.rank}
                          track={user.selectedTrack}
                        />
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {
                            resolveHuginnContext({
                              lives: user.lives,
                              streak: user.streak,
                              rank: user.rank,
                              selectedTrack: user.selectedTrack,
                              screen: 'incidents',
                              event: reportEvaluation.status === 'APPROVED' ? 'case_approved' : 'case_rejected'
                            }).quotes[0]
                          }
                        </p>
                      </div>
                      {reportEvaluation.status === 'APPROVED' && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <span className="text-xs font-sans text-[var(--text-secondary)]">
                            Разборы логов и еженедельный челлендж Конструктора кейсов — в канале проекта.
                          </span>
                          <a
                            href={TELEGRAM_CHANNEL_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={openTelegramChannel}
                            className="min-h-[44px] px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-sans font-medium inline-flex items-center justify-center gap-2 shrink-0 transition-colors duration-150"
                          >
                            <span>@cyberzero_lab</span>
                            <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                          </a>
                        </div>
                      )}
                      {reportEvaluation.status === 'REJECTED' && (
                        <ul className="list-disc list-inside space-y-1 text-xs pt-1 text-[var(--status-danger)]">
                          {reportEvaluation.sectionFeedback.executiveSummary && (
                            <li>{reportEvaluation.sectionFeedback.executiveSummary}</li>
                          )}
                          {reportEvaluation.sectionFeedback.timelineIoCs && (
                            <li>{reportEvaluation.sectionFeedback.timelineIoCs}</li>
                          )}
                          {reportEvaluation.sectionFeedback.rootCauseAnalysis && (
                            <li>{reportEvaluation.sectionFeedback.rootCauseAnalysis}</li>
                          )}
                          {reportEvaluation.sectionFeedback.remediationPlan && (
                            <li>{reportEvaluation.sectionFeedback.remediationPlan}</li>
                          )}
                        </ul>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleSubmitPracticeReport} className="space-y-4">
                    <div>
                      <label htmlFor="practice-exec-summary" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                        1. Резюме инцидента (Executive Summary)
                      </label>
                      <textarea
                        id="practice-exec-summary"
                        value={pExecSummary}
                        onChange={(e) => setPExecSummary(e.target.value)}
                        placeholder="Краткое описание произошедшего инцидента, затронутых серверов и масштаба"
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={2}
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="practice-timeline-iocs"
                        className="text-xs font-medium text-[var(--text-secondary)] mb-1 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span>2. Хронология и IoCs (Timeline &amp; Indicators)</span>
                        {pinnedLogIds.length > 0 && (
                          <span className="text-xs font-mono tabular-nums text-[var(--accent)]">
                            Закреплено из SIEM: {pinnedLogIds.length}
                          </span>
                        )}
                      </label>
                      <textarea
                        id="practice-timeline-iocs"
                        value={pTimelineIocs}
                        onChange={(e) => setPTimelineIocs(e.target.value)}
                        placeholder="IP-адреса атакующих, пути к бинарным файлам, временные метки"
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={3}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="practice-root-cause" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                        3. Первопричина (Root Cause Analysis)
                      </label>
                      <textarea
                        id="practice-root-cause"
                        value={pRootCause}
                        onChange={(e) => setPRootCause(e.target.value)}
                        placeholder="Уязвимость или ошибка конфигурации, использованная для проникновения"
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={2}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="practice-remediation" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                        4. Рекомендации по устранению (Remediation Plan)
                      </label>
                      <textarea
                        id="practice-remediation"
                        value={pRemediation}
                        onChange={(e) => setPRemediation(e.target.value)}
                        placeholder="Конкретные шаги по устранению, изоляции хоста и закрытию уязвимости"
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={2}
                        required
                      />
                    </div>

                    <div className="flex justify-between items-center pt-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setShowReportForm(false)}
                        className="px-4 py-2 min-h-[44px] rounded-lg border border-[var(--border-subtle)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingReport}
                        className="bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 min-h-[44px] rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                      >
                        {isSubmittingReport ? 'Отправка отчета' : 'Сдать отчет (+250 XP)'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SAVED REPORTS PORTFOLIO */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded-xl text-sm text-[var(--text-secondary)] flex flex-wrap items-center justify-between gap-2">
            <span>Реестр составленных отчётов по инцидентам</span>
            <span className="font-medium font-mono tabular-nums text-[var(--text-primary)]">
              Всего отчётов: {user.savedReports.length}
            </span>
          </div>

          {user.savedReports.length === 0 ? (
            <div className="text-center py-12 px-6 border border-[var(--border-subtle)] rounded-2xl bg-[var(--bg-surface)] text-sm text-[var(--text-muted)]">
              В портфолио пока нет сданных отчётов. Пройдите кейс в «Учебном полигоне» или завершите финальное расследование Сектора 0.
            </div>
          ) : (
            user.savedReports.map((rep) => (
              <div
                key={rep.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 rounded-2xl space-y-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                  <div>
                    <h4 className="font-medium text-[var(--text-primary)] text-base">{rep.caseTitle}</h4>
                    <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
                      Автор: {rep.author} · {new Date(rep.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="bg-[var(--bg-elevated)] text-[var(--status-success)] border border-[var(--border-subtle)] px-3 py-1 rounded-md text-xs font-mono font-medium tabular-nums">
                    {rep.grade} · +{rep.scoreXp} XP
                  </span>
                </div>

                <div className="space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  <p>
                    <span className="font-medium text-[var(--text-primary)]">1. Executive Summary: </span>
                    {rep.executiveSummary}
                  </p>
                  <p>
                    <span className="font-medium text-[var(--text-primary)]">2. Timeline &amp; IoCs: </span>
                    <span className="font-mono text-xs">{rep.timelineIoCs}</span>
                  </p>
                  <p>
                    <span className="font-medium text-[var(--text-primary)]">3. Root Cause: </span>
                    {rep.rootCauseAnalysis}
                  </p>
                  <p>
                    <span className="font-medium text-[var(--text-primary)]">4. Remediation: </span>
                    {rep.remediationPlan}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: CASE BUILDER (P2P SCENARIOS & EXPORT) */}
      {activeTab === 'builder' && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
          <div className="border-b border-[var(--border-subtle)] pb-4 space-y-1">
            <h3 className="text-base font-medium text-[var(--text-primary)] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Конструктор кейсов и P2P-обмен сценариями</span>
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Создайте учебную симуляцию инцидента. Контрольный ответ хешируется солью (Zero Trust) и экспортируется как токен CZ-CASE или ссылка для Telegram Mini App.
            </p>
          </div>

          <form onSubmit={handlePublishCustomCase} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="builder-title" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  Название кейса
                </label>
                <input
                  id="builder-title"
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Например: Взлом Redis через неавторизованный порт"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>

              <div>
                <label htmlFor="builder-difficulty" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  Сложность
                </label>
                <select
                  id="builder-difficulty"
                  value={customDifficulty}
                  onChange={(e) => setCustomDifficulty(e.target.value as typeof customDifficulty)}
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="Easy">Easy (Новичок)</option>
                  <option value="Medium">Medium (Специалист)</option>
                  <option value="Hard">Hard (Эксперт)</option>
                  <option value="ZeroDay">ZeroDay (Архитектор)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="builder-author" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  Автор / хэндл
                </label>
                <input
                  id="builder-author"
                  type="text"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder={user.username}
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label htmlFor="builder-target" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  Целевая система
                </label>
                <input
                  id="builder-target"
                  type="text"
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value)}
                  placeholder="Debian 12 (db-cluster-01)"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="builder-scenario" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Сценарий и легенда вторжения
              </label>
              <textarea
                id="builder-scenario"
                value={customScenario}
                onChange={(e) => setCustomScenario(e.target.value)}
                placeholder="Опишите, что произошло в инфраструктуре"
                rows={3}
                className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                required
              />
            </div>

            <div>
              <label htmlFor="builder-logs" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Артефакты и дамп лога
              </label>
              <textarea
                id="builder-logs"
                value={customLogs}
                onChange={(e) => setCustomLogs(e.target.value)}
                placeholder="Строки из /var/log/auth.log, syslog или дамп сетевого трафика"
                rows={3}
                className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="builder-question" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  Вопрос расследования
                </label>
                <input
                  id="builder-question"
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  placeholder="Какой IP атакующего зафиксирован в дампе?"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>

              <div>
                <label htmlFor="builder-answer" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  Ответ / IoC (сохраняется хеш)
                </label>
                <input
                  id="builder-answer"
                  type="text"
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="192.168.1.50 или FLAG{token}"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="builder-hint" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                Подсказка
              </label>
              <input
                id="builder-hint"
                type="text"
                value={customHint}
                onChange={(e) => setCustomHint(e.target.value)}
                placeholder="Изучите первые строки журнала соединений"
                className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium py-3 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
            >
              Сформировать пакет экспорта (+150 XP)
            </button>
          </form>

          {/* Export Package Results */}
          {exportPackage && (
            <div className="p-5 border border-[var(--border-strong)] bg-[var(--bg-base)] rounded-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <span className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
                  <Share2 className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                  <span>Пакет обмена сценарием (P2P)</span>
                </span>
                <span className="text-xs font-mono bg-[var(--bg-elevated)] text-[var(--status-success)] px-2 py-0.5 rounded-md border border-[var(--border-subtle)]">
                  SHA-256 Salt OK
                </span>
              </div>

              {/* 1. Cipher Token */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>Шифр-токен кейса (для отправки в чат)</span>
                  <button
                    onClick={async () => {
                      const ok = await copyToClipboard(exportPackage.cipherToken);
                      if (ok) {
                        setCopiedToken(true);
                        if (copiedTokenTimerRef.current) clearTimeout(copiedTokenTimerRef.current);
                        copiedTokenTimerRef.current = setTimeout(() => setCopiedToken(false), 2000);
                        sound.playKeyClick();
                      }
                    }}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 text-xs min-h-[44px] px-2 transition-colors cursor-pointer"
                  >
                    {copiedToken ? (
                      <Check className="w-4 h-4 text-[var(--status-success)]" strokeWidth={1.5} />
                    ) : (
                      <Copy className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                    )}
                    <span>{copiedToken ? 'Скопировано' : 'Копировать токен'}</span>
                  </button>
                </div>
                <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-lg text-xs font-mono break-all text-[var(--text-primary)]">
                  {exportPackage.cipherToken}
                </div>
              </div>

              {/* 2. Web URL */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>Веб-ссылка с параметром ?case=</span>
                  <button
                    onClick={async () => {
                      const ok = await copyToClipboard(exportPackage.webUrl);
                      if (ok) {
                        setCopiedWeb(true);
                        if (copiedWebTimerRef.current) clearTimeout(copiedWebTimerRef.current);
                        copiedWebTimerRef.current = setTimeout(() => setCopiedWeb(false), 2000);
                        sound.playKeyClick();
                      }
                    }}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 text-xs min-h-[44px] px-2 transition-colors cursor-pointer"
                  >
                    {copiedWeb ? (
                      <Check className="w-4 h-4 text-[var(--status-success)]" strokeWidth={1.5} />
                    ) : (
                      <Copy className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                    )}
                    <span>{copiedWeb ? 'Скопировано' : 'Копировать URL'}</span>
                  </button>
                </div>
                <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-lg text-xs font-mono break-all text-[var(--text-primary)]">
                  {exportPackage.webUrl}
                </div>
              </div>

              {/* 3. Telegram Mini App Deep Link */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span>Ссылка Telegram Mini App (?startapp=)</span>
                  {exportPackage.isTelegramSupported && exportPackage.telegramUrl && (
                    <button
                      onClick={async () => {
                        const ok = await copyToClipboard(exportPackage.telegramUrl!);
                        if (ok) {
                          setCopiedTg(true);
                          if (copiedTgTimerRef.current) clearTimeout(copiedTgTimerRef.current);
                          copiedTgTimerRef.current = setTimeout(() => setCopiedTg(false), 2000);
                          sound.playKeyClick();
                        }
                      }}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 text-xs min-h-[44px] px-2 transition-colors cursor-pointer"
                    >
                      {copiedTg ? (
                        <Check className="w-4 h-4 text-[var(--status-success)]" strokeWidth={1.5} />
                      ) : (
                        <Copy className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                      )}
                      <span>{copiedTg ? 'Скопировано' : 'Копировать TG ссылку'}</span>
                    </button>
                  )}
                </div>

                {exportPackage.isTelegramSupported && exportPackage.telegramUrl ? (
                  <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-lg text-xs font-mono break-all text-[var(--accent)]">
                    {exportPackage.telegramUrl}
                  </div>
                ) : (
                  <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-warn)] rounded-lg text-xs text-[var(--text-secondary)] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-[var(--status-warn)] mt-0.5" strokeWidth={1.5} />
                    <span>
                      Сценарий превышает лимит длины Telegram startapp ({exportPackage.telegramLength} &gt; 512 символов).
                      Прямая ссылка для бота недоступна, но сценарий можно импортировать через шифр-токен CZ-CASE.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
