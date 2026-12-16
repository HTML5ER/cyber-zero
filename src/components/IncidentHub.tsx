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
  Star
} from 'lucide-react';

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
      setImportError('Пожалуйста, введите токен или ссылку.');
      return;
    }

    const imported = importCase(importTokenInput);
    if (!imported) {
      sound.playError();
      setImportError('Неверный токен или поврежденные данные кейса. Проверьте формат CZ-CASE::... или ссылку.');
      return;
    }

    addCommunityCase(imported);
    handleSelectCase(imported);
    sound.playSuccess();
    setImportSuccessMsg(`Сценарий «${imported.title}» успешно загружен!`);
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

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto font-sans text-[var(--text-primary)]">
      {/* Navigation Sub-Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap border-b border-[var(--border-subtle)] pb-3">
        {[
          { id: 'dossier', label: 'Чёрный архив', icon: FileText },
          { id: 'practice', label: `Учебный полигон (${allPracticeCases.length})`, icon: TerminalIcon },
          { id: 'reports', label: `Портфолио (${user.savedReports.length})`, icon: ShieldCheck },
          { id: 'builder', label: 'Конструктор', icon: PlusCircle }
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
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 sm:px-3.5 min-h-[44px] rounded text-xs font-sans font-semibold whitespace-normal text-center leading-tight transition-all border cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DAILY INCIDENT DOSSIER */}
      {activeTab === 'dossier' && (
        <div className="space-y-4">
          {/* Dossier Selector Bar */}
          <div className="flex flex-wrap gap-2 pb-1">
            {DAILY_INCIDENT_DOSSIERS.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  sound.playBeep(1100, 0.04);
                  setSelectedDossier(d);
                  setVerdictOption(null);
                  setVerdictSolved(false);
                }}
                className={`px-3 py-2 min-h-[44px] rounded text-xs font-mono whitespace-nowrap border transition-all cursor-pointer ${
                  selectedDossier.id === d.id
                    ? 'bg-[var(--bg-elevated)] border-[var(--status-info)] text-[var(--status-info)] font-bold'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {d.title.split(':')[0]} ({d.year})
              </button>
            ))}
          </div>

          {/* Incident Dossier Sheet */}
          <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-mono mb-1.5">
                <span>АРХИВНОЕ ДОСЬЕ ИНЦИДЕНТА // ГОД: {selectedDossier.year}</span>
                <span className="bg-[var(--bg-elevated)] text-[var(--status-info)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
                  {selectedDossier.threatActor}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] font-sans">
                {selectedDossier.title}
              </h2>
              <div className="text-xs text-[var(--text-secondary)] mt-1 font-sans">
                <strong className="text-[var(--text-primary)]">ЖЕРТВА / ЦЕЛЬ:</strong> {selectedDossier.target}
              </div>
            </div>

            {/* Impact & Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-sans">
              <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded">
                <span className="font-bold text-[var(--status-info)] block mb-1">МАСШТАБ УЩЕРБА:</span>
                <p className="text-[var(--text-primary)] leading-relaxed">{selectedDossier.impact}</p>
              </div>
              <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded">
                <span className="font-bold text-[var(--status-info)] block mb-1">ROOT CAUSE (ПЕРВОПРИЧИНА):</span>
                <p className="text-[var(--text-primary)] leading-relaxed">{selectedDossier.rootCause}</p>
              </div>
            </div>

            {/* Kill Chain Steps */}
            <div>
              <span className="text-xs font-bold text-[var(--status-info)] block mb-2 font-sans">
                ХРОНОЛОГИЯ И КИЛЛЧЕЙН ВТОРЖЕНИЯ (CYBER KILL CHAIN):
              </span>
              <div className="space-y-1.5 font-mono text-xs">
                {selectedDossier.killChainSteps.map((step, idx) => (
                  <div key={idx} className="p-2.5 bg-[var(--bg-terminal)] border-l-2 border-[var(--status-info)] rounded text-[var(--text-primary)]">
                    {step}
                  </div>
                ))}
              </div>
            </div>

            {/* Post-Mortem & Lessons Learned */}
            <div>
              <span className="text-xs font-bold text-[var(--accent)] block mb-2 font-sans">
                УРОКИ ИНДУСТРИИ И ПОСТМОРТЕМ (ЧТО ИЗМЕНИЛИ, ЧТОБЫ ЭТО НЕ ПОВТОРИЛОСЬ):
              </span>
              <ul className="list-disc list-inside space-y-1.5 text-xs text-[var(--text-primary)] leading-relaxed bg-[var(--bg-elevated)] p-3 rounded border border-[var(--border-subtle)] font-sans">
                {selectedDossier.postMortemLessons.map((lesson, idx) => (
                  <li key={idx}>{lesson}</li>
                ))}
              </ul>
            </div>

            {/* Interactive Verdict Question */}
            <div className="border-t border-[var(--border-subtle)] pt-3 font-sans">
              <div className="text-xs font-bold text-[var(--status-warn)] mb-2 flex flex-wrap items-center justify-between gap-2">
                <span>ВЕРДИКТ АНАЛИТИКА (ЗАКРЕПЛЕНИЕ КЕЙСА)</span>
                <span className="font-mono">+100 XP ЗА ВЕРНЫЙ ОТВЕТ</span>
              </div>
              <p className="text-xs text-[var(--text-primary)] mb-3 leading-relaxed">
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
                      className={`w-full text-left p-3 min-h-[44px] rounded border text-xs transition-all cursor-pointer disabled:cursor-default ${
                        isVerdictCompleted && isCorrect
                          ? 'border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--accent)] font-bold'
                          : isSelected && !isCorrect
                          ? 'border-[var(--status-danger)] bg-[var(--bg-elevated)] text-[var(--status-danger)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      [{idx + 1}] {opt}
                    </button>
                  );
                })}
              </div>

              {isVerdictCompleted && (
                <div className="mt-3 p-3 bg-[var(--bg-elevated)] border border-[var(--accent)] text-[var(--accent)] text-xs rounded flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Вердикт подтвержден! Кейс закрыт в зачет дневного стрейка.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: READY-MADE & COMMUNITY PRACTICE CASES */}
      {activeTab === 'practice' && (
        <div className="space-y-4">
          {!selectedCase ? (
            /* Case Selection Grid & P2P Import Bar */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 rounded">
                <div className="text-xs text-[var(--text-secondary)] font-sans">
                  <span>Выберите сценарий расследования или загрузите кейс от сообщества.</span>
                </div>
                <button
                  onClick={() => setShowImportModal(true)}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--status-info)] text-[var(--status-info)] rounded text-xs font-sans font-semibold hover:bg-[var(--status-info)] hover:text-[var(--accent-ink)] transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>ИМПОРТИРОВАТЬ СЦЕНАРИЙ (P2P)</span>
                </button>
              </div>

              {/* Import Modal */}
              {showImportModal && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="import-modal-title"
                  className="p-4 bg-[var(--bg-surface)] border-2 border-[var(--status-info)] rounded space-y-3 font-sans"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                    <span id="import-modal-title" className="text-xs font-bold text-[var(--status-info)] flex items-center gap-1.5">
                      <Share2 className="w-4 h-4 shrink-0" /> ИМПОРТ КЕЙСА (CZ-CASE TOKEN / TELEGRAM URL)
                    </span>
                    <button
                      type="button"
                      aria-label="Закрыть окно импорта"
                      onClick={() => setShowImportModal(false)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <form onSubmit={handleManualImport} className="space-y-3">
                    <textarea
                      value={importTokenInput}
                      onChange={(e) => setImportTokenInput(e.target.value)}
                      placeholder="Вставьте CZ-CASE::... токен или ссылку ?case=... / ?startapp=case_..."
                      rows={3}
                      className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--status-info)]"
                    />
                    {importError && (
                      <p className="text-xs text-[var(--status-danger)] flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0" /> {importError}
                      </p>
                    )}
                    {importSuccessMsg && (
                      <p className="text-xs text-[var(--accent)] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" /> {importSuccessMsg}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowImportModal(false)}
                        className="px-3.5 py-2 min-h-[44px] rounded text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 min-h-[44px] bg-[var(--status-info)] text-[var(--accent-ink)] font-bold rounded text-xs hover:opacity-90 cursor-pointer"
                      >
                        ЗАГРУЗИТЬ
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
                  const trackBadgeStyle: Record<CaseTrack, string> = {
                    blue: 'text-[var(--status-info)] border-[var(--status-info)]/40 bg-[var(--status-info)]/10',
                    red: 'text-[var(--status-danger)] border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10',
                    purple: 'text-[var(--status-warn)] border-[var(--status-warn)]/40 bg-[var(--status-warn)]/10'
                  };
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
                      className={`p-4 rounded border cursor-pointer transition-all ${
                        isSolved
                          ? 'bg-[var(--bg-elevated)] border-[var(--accent)]'
                          : isTrackRecommended
                            ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] hover:border-[var(--accent)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs mb-2 font-mono">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[var(--accent)] font-bold">
                            {cs.isCommunity ? 'СООБЩЕСТВО' : `СЕКТОР ${cs.sectorId}`}
                          </span>
                          {cs.author && (
                            <span className="text-[var(--text-muted)] text-xs">@{cs.author}</span>
                          )}
                          {isTrackRecommended && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg-base)] text-[var(--accent)] text-xs font-bold">
                              <Star className="w-3 h-3 shrink-0" />
                              <span>РЕКОМЕНДОВАНО</span>
                            </span>
                          )}
                        </div>
                        <span className="text-xs px-2 py-0.5 rounded bg-[var(--bg-base)] text-[var(--status-warn)] border border-[var(--border-subtle)]">
                          {cs.difficulty}
                        </span>
                      </div>

                      {cs.tracks && cs.tracks.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-2 font-mono">
                          {cs.tracks.map((tr) => (
                            <span
                              key={tr}
                              className={`text-xs px-1.5 py-0.5 rounded border font-semibold uppercase ${trackBadgeStyle[tr]}`}
                            >
                              {tr}
                            </span>
                          ))}
                        </div>
                      )}

                      <h3 className="text-sm font-bold text-[var(--text-primary)] mb-1 font-sans">
                        {cs.title}
                      </h3>

                      <p className="text-xs text-[var(--text-secondary)] line-clamp-3 mb-3 font-sans leading-relaxed">
                        {cs.scenario}
                      </p>

                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-2.5 font-mono">
                        <span className="truncate">ХОСТ: {cs.targetSystem.split('(')[0]}</span>
                        <span className="text-[var(--accent)] font-bold flex items-center gap-1 shrink-0">
                          {isSolved ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>РАССЛЕДОВАНО</span>
                            </>
                          ) : (
                            <>
                              <span>НАЧАТЬ</span>
                              <ArrowRight className="w-3.5 h-3.5" />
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
            /* Active Investigation Workplace */
            <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5 rounded space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <button
                    onClick={() => setSelectedCase(null)}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] font-sans mb-1 inline-flex items-center gap-1.5 min-h-[44px] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Назад к списку кейсов</span>
                  </button>
                  <h3 className="text-base font-bold text-[var(--text-primary)] font-sans">
                    {selectedCase.title}
                  </h3>
                </div>
                <span className="text-xs font-mono text-[var(--status-warn)]">
                  СИСТЕМА: {selectedCase.targetSystem}
                </span>
              </div>

              {/* Scenario Context */}
              <div className="p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded text-xs text-[var(--text-primary)] leading-relaxed font-sans">
                <strong>ОПИСАНИЕ ИНЦИДЕНТА:</strong> {selectedCase.scenario}
              </div>

              {/* 1. SIEM / LOG FILTER TRAINER */}
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-base)] rounded p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[var(--status-info)] font-sans flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5" /> SIEM LOG MONITOR // АНАЛИЗ ПОТОКА СОБЫТИЙ
                    </span>
                    <span className="text-xs bg-[var(--bg-elevated)] text-[var(--status-info)] px-2 py-0.5 rounded font-mono border border-[var(--border-subtle)]">
                      {filteredSiemLogs.length} / {siemLogs.length} СОБЫТИЙ
                    </span>
                  </div>
                  <button
                    onClick={() => setShowSiemPanel(!showSiemPanel)}
                    className="text-xs text-[var(--status-info)] hover:text-[var(--text-primary)] flex items-center gap-1 font-sans min-h-[44px] px-2 cursor-pointer"
                  >
                    {showSiemPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    <span>{showSiemPanel ? 'Свернуть' : 'Развернуть'}</span>
                  </button>
                </div>

                {showSiemPanel && (
                  <div className="space-y-3">
                    {/* SIEM Filter Controls */}
                    <div className="flex flex-col sm:flex-row gap-2 text-xs font-mono">
                      <div className="flex-1 relative">
                        <Search className="w-4 h-4 absolute left-3 top-3 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          value={siemSearchQuery}
                          onChange={(e) => setSiemSearchQuery(e.target.value)}
                          placeholder="Поиск по regex или строке (IP, sshd, useradd, sudo, curl)..."
                          className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--status-info)]"
                        />
                      </div>

                      {/* Source Filter Buttons */}
                      <div className="flex flex-wrap gap-1.5">
                        {(['ALL', 'AUTH', 'CRON', 'SYSTEM', 'SECURITY'] as const).map((src) => (
                          <button
                            key={src}
                            onClick={() => setSiemSourceFilter(src)}
                            className={`px-2.5 py-1.5 min-h-[44px] rounded text-xs font-bold border transition-all cursor-pointer ${
                              siemSourceFilter === src
                                ? 'bg-[var(--bg-elevated)] border-[var(--status-info)] text-[var(--status-info)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {src}
                          </button>
                        ))}
                      </div>

                      {/* Severity Toggle */}
                      <button
                        onClick={() => setSiemLevelFilter(siemLevelFilter === 'ALL' ? 'WARN_CRIT' : 'ALL')}
                        className={`px-3 py-1.5 min-h-[44px] rounded text-xs font-bold border transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                          siemLevelFilter === 'WARN_CRIT'
                            ? 'bg-[var(--bg-elevated)] border-[var(--status-danger)] text-[var(--status-danger)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {siemLevelFilter === 'WARN_CRIT' ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>WARN / CRIT</span>
                          </>
                        ) : (
                          <span>ALL SEV</span>
                        )}
                      </button>
                    </div>

                    {/* SIEM Log Stream View */}
                    <div className="border border-[var(--border-subtle)] rounded bg-[var(--bg-terminal)] max-h-64 overflow-y-auto font-mono text-xs divide-y divide-[var(--border-subtle)]">
                      {filteredSiemLogs.length === 0 ? (
                        <div className="p-4 text-center text-[var(--text-muted)] font-sans">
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
                              className={`p-2.5 flex items-start justify-between gap-2 hover:bg-[var(--bg-elevated)] transition-all ${
                                isPinned ? 'bg-[var(--bg-elevated)] border-l-2 border-[var(--accent)]' : ''
                              }`}
                            >
                              <div className="flex-1 space-y-1 leading-relaxed min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="text-[var(--text-muted)]">{entry.timestamp}</span>
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                                    {entry.source}
                                  </span>
                                  <span className={`font-bold ${levelColor}`}>
                                    [{entry.level}]
                                  </span>
                                </div>
                                <div className="text-[var(--text-primary)] break-all">{entry.message}</div>
                              </div>

                              <button
                                onClick={() => handlePinSiemLog(entry)}
                                title="Закрепить строку как улику (Pin IoC)"
                                className={`flex items-center gap-1 px-2.5 py-1.5 min-h-[44px] rounded text-xs font-mono transition-all whitespace-nowrap cursor-pointer border shrink-0 ${
                                  isPinned
                                    ? 'bg-[var(--bg-elevated)] border-[var(--accent)] text-[var(--accent)] font-bold'
                                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                                }`}
                              >
                                <Pin className="w-3.5 h-3.5" />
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
              <div className="border border-[var(--border-subtle)] bg-[var(--bg-base)] rounded p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[var(--accent)] font-sans flex items-center gap-1.5">
                      <TerminalIcon className="w-3.5 h-3.5" /> ИНТЕРАКТИВНЫЙ VFS ТЕРМИНАЛ ХОСТА
                    </span>
                    <span className="text-xs text-[var(--text-muted)] font-mono">
                      CWD: {vfsSession.cwd}
                    </span>
                  </div>
                  <button
                    onClick={() => setShowVfsTerminal(!showVfsTerminal)}
                    className="text-xs text-[var(--accent)] hover:text-[var(--text-primary)] flex items-center gap-1 font-sans min-h-[44px] px-2 cursor-pointer"
                  >
                    {showVfsTerminal ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    <span>{showVfsTerminal ? 'Скрыть терминал' : 'Открыть терминал'}</span>
                  </button>
                </div>

                {showVfsTerminal && (
                  <div className="space-y-3">
                    {/* Quick Command Hints Bar */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                      <span className="text-[var(--text-muted)] py-1 font-sans">БЫСТРЫЕ КОМАНДЫ:</span>
                      {['ls -la', 'pwd', 'cat /etc/crontab', 'find / -perm -4000', 'ps aux', 'whoami'].map((qCmd) => (
                        <button
                          key={qCmd}
                          onClick={() => executeVfsCommand(qCmd)}
                          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] px-2.5 py-1.5 min-h-[44px] rounded transition-all cursor-pointer"
                        >
                          {qCmd}
                        </button>
                      ))}
                    </div>

                    {/* Terminal Output Display */}
                    <div className="border border-[var(--border-subtle)] rounded bg-[var(--bg-terminal)] p-3 font-mono text-xs max-h-56 overflow-y-auto space-y-2">
                      {vfsLogs.map((log, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="text-[var(--accent)] flex items-center gap-1">
                            <span>operator@host:{log.cwd}$</span>
                            <span className="text-[var(--text-primary)] font-bold">{log.cmd}</span>
                          </div>
                          {log.output && (
                            <pre className="text-[var(--text-secondary)] whitespace-pre-wrap pl-2 leading-relaxed">
                              {log.output}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Terminal Input Form */}
                    <form onSubmit={handleVfsCommandSubmit} className="flex gap-2">
                      <div className="flex-1 flex items-center min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded px-3 py-1.5 text-xs font-mono text-[var(--accent)]">
                        <span className="text-[var(--text-muted)] mr-2">$</span>
                        <input
                          type="text"
                          value={vfsInput}
                          onChange={(e) => setVfsInput(e.target.value)}
                          placeholder="введите bash команду (ls, cd, cat, grep, find, ps, crontab)..."
                          className="flex-1 bg-transparent border-none outline-none text-[var(--text-primary)]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--accent)] text-[var(--accent)] font-bold rounded text-xs hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] font-mono cursor-pointer transition-all"
                      >
                        ENTER
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* 3. ARTIFACTS & LOGS VIEWER */}
              <div>
                <span className="text-xs font-bold text-[var(--accent)] block mb-2 font-sans">
                  ИЗВЛЕЧЕННЫЕ АРТЕФАКТЫ И ДАМПЫ ЛОГОВ:
                </span>
                <div className="space-y-2">
                  {selectedCase.artifactsLogs.map((art, idx) => (
                    <div key={idx} className="border border-[var(--border-subtle)] rounded bg-[var(--bg-terminal)]">
                      <div className="bg-[var(--bg-elevated)] px-3 py-2 border-b border-[var(--border-subtle)] text-xs font-mono text-[var(--accent)] font-bold flex items-center justify-between">
                        <span>[FILE]: {art.filename}</span>
                        <span className="text-[var(--text-muted)]">RAW_DUMP</span>
                      </div>
                      <pre className="p-3 text-xs font-mono text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-56">
                        {art.content}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. INVESTIGATION TASKS WITH ZERO TRUST HASHES */}
              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-3 font-sans">
                <span className="text-xs font-bold text-[var(--accent)] block">
                  ЗАДАЧИ РАССЛЕДОВАНИЯ (INVESTIGATION TASKS):
                </span>

                {selectedCase.tasks.map((task) => {
                  const isTaskClaimed = Boolean(selectedCase && user.claimedRewards?.includes(`task:${selectedCase.id}:${task.id}`));
                  const isSuccess = taskStatus[task.id] === true || isTaskClaimed;
                  const isFail = taskStatus[task.id] === false && !isTaskClaimed;

                  return (
                    <div key={task.id} className="p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded text-xs space-y-2">
                      <p className="text-[var(--text-primary)] font-semibold leading-relaxed">{task.description}</p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={taskAnswers[task.id] || ''}
                          onChange={(e) => setTaskAnswers({ ...taskAnswers, [task.id]: e.target.value })}
                          placeholder="введите значение или индикатор..."
                          className="flex-1 min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded px-3 py-2 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          onClick={() => handleCheckAnswer(task)}
                          className="px-4 py-2 min-h-[44px] bg-[var(--bg-surface)] border border-[var(--accent)] text-[var(--accent)] font-bold rounded text-xs hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] cursor-pointer transition-all font-sans"
                        >
                          ПРОВЕРИТЬ
                        </button>
                      </div>

                      {isSuccess && (
                        <p className="text-[var(--accent)] text-xs flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Индикатор подтвержден! (+50 XP)</span>
                        </p>
                      )}
                      {isFail && (
                        <p className="text-[var(--status-danger)] text-xs flex items-center gap-1.5">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Не совпадает. Подсказка: {task.hint}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Incident Report Trigger */}
              <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-end">
                <button
                  onClick={() => setShowReportForm(true)}
                  className="bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-4 py-2.5 min-h-[44px] rounded text-xs hover:opacity-90 transition-all cursor-pointer font-sans flex items-center gap-1.5"
                >
                  <span>ПЕРЕЙТИ К СОСТАВЛЕНИЮ ОТЧЕТА ОБ ИНЦИДЕНТЕ</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>

              {/* Report Builder Modal / Form */}
              {showReportForm && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="report-modal-title"
                  className="mt-4 p-4 border-2 border-[var(--accent)] bg-[var(--bg-base)] rounded space-y-3 font-sans"
                >
                  <h4 id="report-modal-title" className="text-sm font-bold text-[var(--accent)] border-b border-[var(--border-subtle)] pb-2">
                    ФОРМА ОТЧЕТА ОБ ИНЦИДЕНТЕ (INCIDENT REPORT FORM)
                  </h4>

                  {reportEvaluation && (
                    <div
                      className={`p-3 rounded text-xs border space-y-1.5 ${
                        reportEvaluation.status === 'APPROVED'
                          ? 'bg-[var(--bg-elevated)] border-[var(--accent)] text-[var(--accent)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--status-danger)] text-[var(--status-danger)]'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        {reportEvaluation.status === 'APPROVED' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {reportEvaluation.status === 'APPROVED' ? 'ВЕРДИКТ: ПРИНЯТО' : 'ВЕРДИКТ: ОТКЛОНЕНО'} (
                          {reportEvaluation.percentage}%)
                        </span>
                      </div>
                      <p className="italic text-[var(--text-primary)]">{reportEvaluation.zeroComment}</p>
                      <div className="flex items-center gap-3 p-3 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)]">
                        <HuginnAvatar
                          size="sm"
                          emotion={reportEvaluation.status === 'APPROVED' ? 'proud' : 'angry'}
                          rank={user.rank}
                          track={user.selectedTrack}
                        />
                        <p className="text-xs font-sans text-[var(--text-primary)] leading-relaxed">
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
                      {reportEvaluation.status === 'REJECTED' && (
                        <ul className="list-disc list-inside space-y-0.5 text-xs pt-1 text-[var(--status-danger)]">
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

                  <form onSubmit={handleSubmitPracticeReport} className="space-y-3">
                    <div>
                      <label htmlFor="practice-exec-summary" className="text-xs font-bold text-[var(--accent)] block mb-1">
                        1. Резюме инцидента (Executive Summary):
                      </label>
                      <textarea
                        id="practice-exec-summary"
                        value={pExecSummary}
                        onChange={(e) => setPExecSummary(e.target.value)}
                        placeholder="Краткое описание произошедшего инцидента, затронутых серверов и масштаба..."
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-sans text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={2}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="practice-timeline-iocs" className="text-xs font-bold text-[var(--accent)] mb-1 flex flex-wrap items-center justify-between gap-2">
                        <span>2. Хронология и IoCs (Timeline & Indicators):</span>
                        {pinnedLogIds.length > 0 && (
                          <span className="text-xs font-mono text-[var(--status-info)]">
                            {pinnedLogIds.length} улик закреплено из SIEM
                          </span>
                        )}
                      </label>
                      <textarea
                        id="practice-timeline-iocs"
                        value={pTimelineIocs}
                        onChange={(e) => setPTimelineIocs(e.target.value)}
                        placeholder="IP-адреса атакующих, пути к бинарникам, время атаки..."
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={3}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="practice-root-cause" className="text-xs font-bold text-[var(--accent)] block mb-1">
                        3. Первопричина (Root Cause Analysis):
                      </label>
                      <textarea
                        id="practice-root-cause"
                        value={pRootCause}
                        onChange={(e) => setPRootCause(e.target.value)}
                        placeholder="Какая уязвимость или ошибка конфигурации использована для проникновения..."
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-sans text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={2}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="practice-remediation" className="text-xs font-bold text-[var(--accent)] block mb-1">
                        4. Рекомендации по устранению (Remediation Plan):
                      </label>
                      <textarea
                        id="practice-remediation"
                        value={pRemediation}
                        onChange={(e) => setPRemediation(e.target.value)}
                        placeholder="Конкретные шаги по устранению, изоляции хоста и закрытию бреши..."
                        className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-sans text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                        rows={2}
                        required
                      />
                    </div>

                    <div className="flex justify-between items-center pt-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setShowReportForm(false)}
                        className="px-3.5 py-2 min-h-[44px] rounded border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingReport}
                        className="bg-[var(--accent)] text-[var(--accent-ink)] font-bold px-4 py-2 min-h-[44px] rounded text-xs hover:opacity-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmittingReport ? 'ОТПРАВКА ОТЧЕТА...' : 'СДАТЬ ОТЧЕТ (+250 XP)'}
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
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 rounded text-xs text-[var(--text-secondary)] flex flex-wrap items-center justify-between gap-2 font-sans">
            <span>РЕЕСТР СОСТАВЛЕННЫХ ОТЧЕТОВ ПО ИНЦИДЕНТАМ (INCIDENT REPORTS PORTFOLIO)</span>
            <span className="font-bold font-mono text-[var(--accent)]">ВСЕГО ОТЧЕТОВ: {user.savedReports.length}</span>
          </div>

          {user.savedReports.length === 0 ? (
            <div className="text-center py-10 px-4 border border-[var(--border-subtle)] rounded bg-[var(--bg-surface)] text-xs text-[var(--text-muted)] font-sans">
              В вашем портфолио пока нет сданных отчетов. Пройдите кейс в «Учебном полигоне» или завершите Босс-рейд Сектора 0!
            </div>
          ) : (
            user.savedReports.map((rep) => (
              <div key={rep.id} className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 rounded space-y-3 font-sans text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                  <div>
                    <h4 className="font-bold text-[var(--text-primary)] text-sm">{rep.caseTitle}</h4>
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      АВТОР: {rep.author} // ДАТА: {new Date(rep.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="bg-[var(--bg-elevated)] text-[var(--accent)] border border-[var(--accent)] px-2.5 py-1 rounded text-xs font-mono font-bold">
                    СТАТУС: {rep.grade} (+{rep.scoreXp} XP)
                  </span>
                </div>

                <div className="space-y-2 text-xs leading-relaxed text-[var(--text-primary)]">
                  <p><strong className="text-[var(--accent)]">1. EXECUTIVE SUMMARY:</strong> {rep.executiveSummary}</p>
                  <p><strong className="text-[var(--accent)]">2. TIMELINE & IOCS:</strong> <span className="font-mono">{rep.timelineIoCs}</span></p>
                  <p><strong className="text-[var(--accent)]">3. ROOT CAUSE:</strong> {rep.rootCauseAnalysis}</p>
                  <p><strong className="text-[var(--accent)]">4. REMEDIATION:</strong> {rep.remediationPlan}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: CASE BUILDER (P2P SCENARIOS & EXPORT) */}
      {activeTab === 'builder' && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4 font-sans">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h3 className="text-sm font-bold text-[var(--accent)] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>КОНСТРУКТОР КАСТОМНЫХ КЕЙСОВ И P2P ОБМЕН СЦЕНАРИЯМИ</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
              Создайте собственную учебную симуляцию инцидента. Контрольный ответ автоматически хешируется солью (Zero Trust).
              Экспортируйте токен CZ-CASE::... или прямую ссылку для Telegram Mini App!
            </p>
          </div>

          <form onSubmit={handlePublishCustomCase} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="builder-title" className="text-xs font-bold text-[var(--accent)] block mb-1">НАЗВАНИЕ КЕЙСА:</label>
                <input
                  id="builder-title"
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="например: Взлом Redis через неавторизованный порт..."
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>

              <div>
                <label htmlFor="builder-difficulty" className="text-xs font-bold text-[var(--accent)] block mb-1">СЛОЖНОСТЬ:</label>
                <select
                  id="builder-difficulty"
                  value={customDifficulty}
                  onChange={(e) => setCustomDifficulty(e.target.value as typeof customDifficulty)}
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  <option value="Easy">Easy (Новичок)</option>
                  <option value="Medium">Medium (Специалист)</option>
                  <option value="Hard">Hard (Эксперт)</option>
                  <option value="ZeroDay">ZeroDay (Архитектор)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="builder-author" className="text-xs font-bold text-[var(--accent)] block mb-1">АВТОР / ХЭНДЛ:</label>
                <input
                  id="builder-author"
                  type="text"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder={user.username}
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label htmlFor="builder-target" className="text-xs font-bold text-[var(--accent)] block mb-1">ЦЕЛЕВАЯ СИСТЕМА:</label>
                <input
                  id="builder-target"
                  type="text"
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value)}
                  placeholder="Debian 12 (db-cluster-01)"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="builder-scenario" className="text-xs font-bold text-[var(--accent)] block mb-1">СЦЕНАРИЙ И ЛЕГЕНДА ВТОРЖЕНИЯ:</label>
              <textarea
                id="builder-scenario"
                value={customScenario}
                onChange={(e) => setCustomScenario(e.target.value)}
                placeholder="Опишите, что произошло в инфраструктуре..."
                rows={3}
                className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                required
              />
            </div>

            <div>
              <label htmlFor="builder-logs" className="text-xs font-bold text-[var(--accent)] block mb-1">АРТЕФАКТЫ / СФАБРИКОВАННЫЙ ЛОГ:</label>
              <textarea
                id="builder-logs"
                value={customLogs}
                onChange={(e) => setCustomLogs(e.target.value)}
                placeholder="Строки из /var/log/auth.log, syslog или дамп сетевого трафика..."
                rows={3}
                className="w-full bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="builder-question" className="text-xs font-bold text-[var(--accent)] block mb-1">ВОПРОС РАССЛЕДОВАНИЯ:</label>
                <input
                  id="builder-question"
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  placeholder="Какой IP атакующего зафиксирован в дампе?"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>

              <div>
                <label htmlFor="builder-answer" className="text-xs font-bold text-[var(--accent)] block mb-1">ОТВЕТ / IoC (СОХРАНЯЕТСЯ ХЕШ):</label>
                <input
                  id="builder-answer"
                  type="text"
                  value={customAnswer}
                  onChange={(e) => setCustomAnswer(e.target.value)}
                  placeholder="192.168.1.50 или FLAG{...}"
                  className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="builder-hint" className="text-xs font-bold text-[var(--accent)] block mb-1">ПОДСКАЗКА:</label>
              <input
                id="builder-hint"
                type="text"
                value={customHint}
                onChange={(e) => setCustomHint(e.target.value)}
                placeholder="Изучите первые строки журнала соединений..."
                className="w-full min-h-[44px] bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] bg-[var(--accent)] text-[var(--accent-ink)] font-bold py-2.5 rounded text-xs hover:opacity-90 transition-all cursor-pointer uppercase tracking-wider"
            >
              СФОРМИРОВАТЬ ПАКЕТ ЭКСПОРТА (+150 XP)
            </button>
          </form>

          {/* Export Package Results */}
          {exportPackage && (
            <div className="mt-4 p-4 border-2 border-[var(--status-info)] bg-[var(--bg-base)] rounded space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <span className="text-xs font-bold text-[var(--status-info)] flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 shrink-0" /> ПАКЕТ ОБМЕНА СЦЕНАРИЕМ (P2P SHARING)
                </span>
                <span className="text-xs font-mono bg-[var(--bg-elevated)] text-[var(--status-info)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
                  SHA-256 SALT OK
                </span>
              </div>

              {/* 1. Cipher Token */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] mb-1">
                  <span>ШИФР-ТОКЕН КЕЙСА (ДЛЯ ПРЯМОЙ ОТПРАВКИ В ЧАТ):</span>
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
                    className="text-[var(--status-info)] hover:text-[var(--text-primary)] flex items-center gap-1 text-xs min-h-[44px] px-2 cursor-pointer"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedToken ? 'Скопировано!' : 'Копировать токен'}</span>
                  </button>
                </div>
                <div className="p-2.5 bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded text-xs font-mono break-all text-[var(--status-info)]">
                  {exportPackage.cipherToken}
                </div>
              </div>

              {/* 2. Web URL */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] mb-1">
                  <span>ВЕБ-ССЫЛКА С ПАРАМЕТРОМ ?case=:</span>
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
                    className="text-[var(--status-info)] hover:text-[var(--text-primary)] flex items-center gap-1 text-xs min-h-[44px] px-2 cursor-pointer"
                  >
                    {copiedWeb ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedWeb ? 'Скопировано!' : 'Копировать URL'}</span>
                  </button>
                </div>
                <div className="p-2.5 bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded text-xs font-mono break-all text-[var(--text-primary)]">
                  {exportPackage.webUrl}
                </div>
              </div>

              {/* 3. Telegram Mini App Deep Link */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] mb-1">
                  <span>ССЫЛКА TELEGRAM MINI APP (?startapp=...):</span>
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
                      className="text-[var(--status-info)] hover:text-[var(--text-primary)] flex items-center gap-1 text-xs min-h-[44px] px-2 cursor-pointer"
                    >
                      {copiedTg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedTg ? 'Скопировано!' : 'Копировать TG ссылку'}</span>
                    </button>
                  )}
                </div>

                {exportPackage.isTelegramSupported && exportPackage.telegramUrl ? (
                  <div className="p-2.5 bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded text-xs font-mono break-all text-[var(--accent)]">
                    {exportPackage.telegramUrl}
                  </div>
                ) : (
                  <div className="p-2.5 bg-[var(--bg-elevated)] border border-[var(--status-warn)] rounded text-xs text-[var(--status-warn)] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span>
                        Сценарий превышает лимит длины Telegram startapp ({exportPackage.telegramLength} &gt; 512 символов).
                        Прямая ссылка для бота недоступна, но исследователи могут импортировать сценарий через шифр-токен CZ-CASE::...
                      </span>
                    </div>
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
