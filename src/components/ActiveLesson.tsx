import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../context/useGame';
import { SECTORS_DATA } from '../data/roadmapData';
import { resolveModuleByNodeId } from '../data/curriculumRegistry';
import { ModularLessonPlayer } from './curriculum/ModularLessonPlayer';
import { ConstructZero } from './ConstructZero';
import { sound } from '../utils/soundEffects';
import { verifyHash } from '../utils/cryptoValidator';
import { validateCliCommand, SUID_SEARCH_VALIDATION_SPEC } from '../utils/cliParser';
import { createVfsSession, type VfsSession } from '../utils/vfsEngine';
import { evaluateIncidentReport, REPORT_RUBRICS, type ReportEvaluationResult } from '../utils/reportEvaluator';
import { trackEvent } from '../utils/telemetry';
import confetti from 'canvas-confetti';
import { 
  Terminal as TerminalIcon, 
  ExternalLink, 
  CheckCircle2, 
  XCircle,
  ArrowRight, 
  ArrowLeft,
  FileText,
  KeyRound,
  AlertTriangle,
  RotateCcw,
  Flame
} from 'lucide-react';

export const ActiveLesson: React.FC = () => {
  const { activeNodeId, setCurrentView } = useGame();

  // Check if activeNodeId belongs to any registered Modular Curriculum module (M01..M05)
  const curriculumTarget = resolveModuleByNodeId(activeNodeId);
  if (curriculumTarget) {
    return (
      <ModularLessonPlayer
        key={curriculumTarget.module.moduleId}
        moduleData={curriculumTarget.module}
        initialLessonId={curriculumTarget.mode === 'quiz' ? 'module_quiz' : curriculumTarget.lessonId}
        onBackToRoadmap={() => setCurrentView('roadmap')}
      />
    );
  }

  return <SectorNodeLesson />;
};

const SectorNodeLesson: React.FC = () => {
  const { 
    user, 
    activeSectorId, 
    activeNodeId, 
    deductLife, 
    completeNode, 
    saveReport,
    recordQuizAttempt,
    setCurrentView 
  } = useGame();

  const currentSector = SECTORS_DATA.find((s) => s.id === activeSectorId) || SECTORS_DATA[0];
  const isBossFight = Boolean(activeNodeId && activeNodeId.startsWith('boss_fight_'));
  const currentNode =
    currentSector.nodes.find((n) => n.id === activeNodeId) ||
    currentSector.nodes[0] ||
    SECTORS_DATA[0].nodes[0];

  const lastTrackedStartRef = useRef<string | null>(null);
  useEffect(() => {
    const resolvedNodeId = activeNodeId || currentNode.id;
    const startKey = `${resolvedNodeId}:${isBossFight ? 'boss' : 'lesson'}`;
    if (lastTrackedStartRef.current === startKey) return;
    lastTrackedStartRef.current = startKey;
    trackEvent('lesson_start', {
      track: user.selectedTrack ?? 'core',
      sectorId: currentSector.id,
      nodeId: resolvedNodeId,
      mode: isBossFight ? 'boss' : 'lesson'
    });
  }, [activeNodeId, currentNode.id, currentSector.id, isBossFight, user.selectedTrack]);


  // Stage in lesson: 0 = Theory, 1 = Hands-on CLI, 2 = Mandatory CTF Lab, 3 = Quiz, 4 = Boss Report / Victory
  const [stage, setStage] = useState<number>(0);

  // Hands-on CLI state
  const [cliInput, setCliInput] = useState('');
  const [cliOutput, setCliOutput] = useState<string | null>(null);
  const [cliSuccess, setCliSuccess] = useState(false);

  // External Lab Flag state
  const [flagInput, setFlagInput] = useState('');
  const [flagVerified, setFlagVerified] = useState(false);
  const [flagError, setFlagError] = useState(false);

  // Quiz state
  const [currentQuizIdx, setCurrentQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [quizPassed, setQuizPassed] = useState<boolean>(false);
  const [zeroComment, setZeroComment] = useState<string | null>(null);
  const [zeroEmotion, setZeroEmotion] = useState<'idle' | 'talking' | 'grinning' | 'angry' | 'glitch'>('idle');

  // Boss Fight Incident Report state
  const [execSummary, setExecSummary] = useState('');
  const [timelineIocs, setTimelineIocs] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [remediation, setRemediation] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportEvaluation, setReportEvaluation] = useState<ReportEvaluationResult | null>(null);

  // Interactive VFS in Boss Raid
  const [showVfsTerminal, setShowVfsTerminal] = useState(false);
  const [vfsSession] = useState<VfsSession>(() => createVfsSession('boss_sector_0'));
  const [vfsInput, setVfsInput] = useState('');
  const [vfsLogs, setVfsLogs] = useState<Array<{ cmd: string; output: string; cwd: string }>>([
    { cmd: 'whoami && pwd', output: 'operator\n/home/operator', cwd: '/home/operator' },
    { cmd: 'cat /home/operator/notes.txt', output: '[OPERATOR LOG]: Incident investigation active. Check /var/log/auth.log and SUID binaries in /usr/local/bin.', cwd: '/home/operator' }
  ]);

  const isOutOfLives = user.lives <= 0;

  const guideContainerRef = useRef<HTMLDivElement>(null);
  const topLessonRef = useRef<HTMLDivElement>(null);

  // Smoothly scroll mobile viewport to guide whenever ZERO reacts or speaks
  useEffect(() => {
    if (zeroComment && guideContainerRef.current && typeof guideContainerRef.current.scrollIntoView === 'function') {
      guideContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [zeroComment]);

  // Scroll to top of lesson when stage changes
  useEffect(() => {
    if (topLessonRef.current && typeof topLessonRef.current.scrollIntoView === 'function') {
      topLessonRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [stage]);

  // Terminal CLI submission handler
  const handleCliSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Node 0.4 uses the smart AST parser for SUID command with any argument order and optional 2>/dev/null
    if (currentNode.code === '[0.4]') {
      const parsedRes = validateCliCommand(cliInput, SUID_SEARCH_VALIDATION_SPEC);
      if (parsedRes.valid) {
        sound.playSuccess();
        setCliOutput(currentNode.microPractice.successOutput);
        setCliSuccess(true);
        setZeroEmotion('grinning');
        setZeroComment(
          parsedRes.tip ||
          'Отличный синтаксис команды поиска SUID! Терминал принял ввод без ошибок. Двигайся к полигону.'
        );
      } else {
        sound.playError();
        setCliOutput(`bash: ${cliInput}: ${parsedRes.feedback || 'command syntax incorrect.'}`);
        setZeroEmotion('angry');
        setZeroComment('И что ты ввел? Читай подсказку внимательнее. Синтаксис флагов критичен.');
      }
      return;
    }

    // Default regex check for other nodes (guarded against invalid patterns)
    let isCliMatch = false;
    const trimmedCli = cliInput.trim();
    try {
      const regex = new RegExp(currentNode.microPractice.expectedCommandRegex, 'i');
      isCliMatch = regex.test(trimmedCli);
    } catch {
      isCliMatch = trimmedCli.toLowerCase().includes(currentNode.microPractice.expectedCommandRegex.toLowerCase());
    }

    if (isCliMatch) {
      sound.playSuccess();
      setCliOutput(currentNode.microPractice.successOutput);
      setCliSuccess(true);
      setZeroEmotion('grinning');
      setZeroComment('Отличный синтаксис команды. Терминал принял ввод без ошибок. Двигайся дальше к полигону.');
    } else {
      sound.playError();
      setCliOutput(`bash: ${cliInput}: command syntax incorrect or missing target flags. Попробуйте еще раз.`);
      setZeroEmotion('angry');
      setZeroComment('И что ты ввел? Читай подсказку внимательнее. Синтаксис флагов критичен.');
    }
  };

  // Flag verification handler using Zero Trust salted hashes
  const handleVerifyFlag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = flagInput.trim().toLowerCase();

    // Specific anti-cheat & educational guidance checks
    if (currentNode.id === 'node_0_1') {
      if (cleanInput === 'readme') {
        sound.playError();
        setFlagError(true);
        setZeroEmotion('angry');
        setZeroComment('Не прокатит! "readme" — это всего лишь имя файла. Подключись по SSH к bandit.labs.overthewire.org:2220 и выполни "cat readme", чтобы извлечь настоящий 32-значный пароль!');
        return;
      }
      if (cleanInput === 'bandit0') {
        sound.playError();
        setFlagError(true);
        setZeroEmotion('glitch');
        setZeroComment('bandit0 — это логин для входа по SSH. Зайди на сервер и прочитай секретный пароль из файла readme!');
        return;
      }
    }

    const isAccepted = verifyHash(flagInput, currentNode.externalLab.acceptedHashes);

    if (isAccepted) {
      sound.playSuccess();
      setFlagVerified(true);
      setFlagError(false);
      setZeroEmotion('grinning');
      setZeroComment(
        currentNode.externalLab.validationType === 'artifact_verification'
          ? 'Артефакт полигона верифицирован! Доступ к проверочному квизу разблокирован.'
          : 'Флаг полигона подтвержден! Доступ к проверочному квизу разблокирован.'
      );
    } else {
      sound.playError();
      setFlagError(true);
      setZeroEmotion('glitch');
      setZeroComment(
        currentNode.externalLab.platform === 'OverTheWire'
          ? 'Неверный артефакт. Внимательно исследуй файлы на сервере Bandit и скопируй точное имя или токен.'
          : 'Неверный флаг. Внимательно пройди комнату на полигоне и скопируй правильный токен.'
      );
    }
  };

  // Quiz answer handler
  const handleSelectQuizOption = (optionIdx: number) => {
    if (quizAnswered || isOutOfLives) return;
    setSelectedOption(optionIdx);
    setQuizAnswered(true);

    const quizList = isBossFight ? currentSector.bossChallenge.questions : currentNode.quiz;
    const currentQ = quizList[currentQuizIdx];
    const isCorrect = optionIdx === currentQ.correctIndex;

    recordQuizAttempt(currentQ.topicTags || [], isCorrect);

    if (isCorrect) {
      sound.playSuccess();
      setQuizScore((prev) => prev + 1);
      setZeroEmotion('grinning');
      setZeroComment('Точно в яблочко. Архитектурное понимание на уровне.');
    } else {
      const stillAlive = deductLife();
      setZeroEmotion('angry');
      if (!stillAlive) {
        setZeroComment('КРИТИЧЕСКИЙ СБОЙ! 0 жизней. Система заблокирована. Иди в Блиц восстанавливать здоровье ядра.');
      } else {
        setZeroComment('Мимо! Минус жизнь (HP). Перечитай объяснение ошибки, иначе потеряешь остаток целостности.');
      }
    }
  };

  const handleNextQuizQuestion = () => {
    if (isOutOfLives) return;
    sound.playBeep(980, 0.04);
    const quizList = isBossFight ? currentSector.bossChallenge.questions : currentNode.quiz;
    if (currentQuizIdx + 1 < quizList.length) {
      setCurrentQuizIdx((prev) => prev + 1);
      setSelectedOption(null);
      setQuizAnswered(false);
    } else {
      // Quiz finished for this node! Check passing score (>= 50%)
      const totalQuestions = quizList.length;
      const percentage = totalQuestions > 0 ? Math.round((quizScore / totalQuestions) * 100) : 0;
      const isPass = percentage >= 50;

      setQuizFinished(true);
      setQuizPassed(isPass);

      if (isPass) {
        sound.playSuccess();
        if (isBossFight) {
          setStage(4); // Move to Report filling
        } else {
          handleFinishLesson();
        }
      } else {
        sound.playError();
        setZeroEmotion('glitch');
        setZeroComment(
          `ТЕСТ ПРОВАЛЕН! Точность ${percentage}% (нужно >= 50%). Вы набрали ${quizScore} из ${totalQuestions}. Доступ заблокирован — пересдайте тест.`
        );
      }
    }
  };

  const handleRetryQuiz = () => {
    if (isOutOfLives) return;
    sound.playBeep(1000, 0.04);
    setCurrentQuizIdx(0);
    setSelectedOption(null);
    setQuizAnswered(false);
    setQuizScore(0);
    setQuizFinished(false);
    setQuizPassed(false);
    setZeroEmotion('idle');
    setZeroComment(null);
  };

  const handleBackToTheoryFromQuiz = () => {
    sound.playBeep(900, 0.04);
    setStage(0);
    setCurrentQuizIdx(0);
    setSelectedOption(null);
    setQuizAnswered(false);
    setQuizScore(0);
    setQuizFinished(false);
    setQuizPassed(false);
    setZeroEmotion('idle');
    setZeroComment(null);
  };

  const handleFinishLesson = () => {
    completeNode(currentNode.id);
    trackEvent('lesson_complete', {
      track: user.selectedTrack ?? 'core',
      sectorId: currentSector.id,
      nodeId: currentNode.id,
      mode: 'lesson',
      status: 'passed'
    });
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
    setStage(4); // Victory stage
  };

  // Boss Fight Report submission handler with zero-knowledge evaluation
  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingReport || reportSubmitted || isOutOfLives) return;
    setIsSubmittingReport(true);
    const bossKey = activeNodeId && REPORT_RUBRICS[activeNodeId] ? activeNodeId : 'boss_fight_0';
    const rubric = REPORT_RUBRICS[bossKey];
    const result = evaluateIncidentReport(
      {
        caseId: bossKey,
        executiveSummary: execSummary,
        timelineIoCs: timelineIocs,
        rootCauseAnalysis: rootCause,
        remediationPlan: remediation
      },
      rubric
    );

    setReportEvaluation(result);

    if (result.status === 'APPROVED') {
      saveReport({
        caseId: bossKey,
        caseTitle: currentSector.bossChallenge.title,
        author: user.username,
        executiveSummary: execSummary,
        timelineIoCs: timelineIocs,
        rootCauseAnalysis: rootCause,
        remediationPlan: remediation,
        grade: result.percentage >= 90 ? 'PERFECT' : 'APPROVED',
        scoreXp: 300
      });
      completeNode(activeNodeId || bossKey, 300);
      trackEvent('lesson_complete', {
        track: user.selectedTrack ?? 'core',
        sectorId: currentSector.id,
        nodeId: activeNodeId || bossKey,
        mode: 'boss',
        status: 'approved',
        scorePct: result.percentage
      });
      setReportSubmitted(true);
      setZeroEmotion('grinning');
      setZeroComment(result.zeroComment);
      sound.playSuccess();
      confetti({
        particleCount: 120,
        spread: 100,
        origin: { y: 0.5 }
      });
    } else {
      setIsSubmittingReport(false);
      sound.playError();
      setZeroEmotion('angry');
      setZeroComment(result.zeroComment);
    }
  };

  // VFS interactive command submit
  const handleVfsCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vfsInput.trim()) return;
    const cmdToRun = vfsInput;
    const promptCwd = vfsSession.cwd;
    setVfsInput('');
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

  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*[^*\n]+?\*\*|`[^`\n]+?`|\*\S(?:[^*\n]*?\S)?\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={index} className="text-[var(--accent)] font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={index}
            className="font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--accent)]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={index} className="italic text-[var(--text-primary)]">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  const stageTitles = ['1. ТЕОРИЯ', '2. CLI ПРАКТИКА', '3. CTF ПОЛИГОН', '4. КВИЗ', '5. РЕЗУЛЬТАТ'];

  return (
    <div ref={topLessonRef} className="space-y-6 pb-20 max-w-3xl mx-auto scroll-mt-20">
      {/* Top Header & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <button
          type="button"
          onClick={() => setCurrentView('roadmap')}
          className="min-h-[44px] px-2 flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] font-mono cursor-pointer shrink-0 rounded"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> ВЕРНУТЬСЯ К КАРТЕ
        </button>

        <div className="flex items-center gap-1.5 text-xs font-mono font-bold overflow-x-auto max-w-full pb-1">
          {stageTitles.map((st, i) => (
            <span
              key={st}
              className={`px-2.5 py-1 rounded whitespace-nowrap shrink-0 border ${
                stage === i
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] font-bold'
                  : stage > i
                  ? 'text-[var(--accent)] bg-[var(--accent)]/10 border-[var(--border-strong)]'
                  : 'text-[var(--text-secondary)] bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
              }`}
            >
              {st}
            </span>
          ))}
        </div>
      </div>

      {/* Construct ZERO Interactive Banner with Auto-Scroll Anchor */}
      <div ref={guideContainerRef} className="scroll-mt-24">
        <ConstructZero 
          emotion={zeroEmotion}
          customMessage={zeroComment || undefined}
          screen="lesson"
          inline
          compact
        />
      </div>

      {/* STAGE 0: THEORY */}
      {stage === 0 && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 gap-3">
            <div>
              <span className="text-xs font-mono text-[var(--accent)] font-bold">
                {isBossFight ? 'БОСС-РЕЙД' : currentNode.code}
              </span>
              <h2 className="text-lg font-sans font-bold text-[var(--text-primary)]">
                {isBossFight ? currentSector.bossChallenge.title : currentNode.title}
              </h2>
            </div>
            {!isBossFight && currentNode.certificationRef && (
              <div className="text-right hidden sm:block">
                <span className="text-xs font-mono text-[var(--text-muted)] block">СЕРТИФИКАЦИЯ:</span>
                <span className="text-xs font-mono text-[var(--status-warn)] font-bold">
                  {currentNode.certificationRef.name} ({currentNode.certificationRef.code})
                </span>
              </div>
            )}
          </div>

          <div className="font-sans text-[15px] leading-relaxed text-[var(--text-primary)] space-y-3 whitespace-pre-wrap">
            {isBossFight ? (
              <div className="space-y-3">
                <div className="p-3.5 bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/40 rounded text-[var(--text-primary)]">
                  <h4 className="font-mono text-xs font-bold text-[var(--status-danger)] mb-1">СВОДКА ИНЦИДЕНТА:</h4>
                  <p className="font-sans text-[15px] leading-relaxed">
                    {renderFormattedText(currentSector.bossChallenge.scenario)}
                  </p>
                </div>

                <div className="border border-[var(--border-subtle)] rounded bg-[var(--bg-terminal)]">
                  <div className="bg-[var(--bg-elevated)] px-3 py-2 border-b border-[var(--border-subtle)] text-xs font-mono text-[var(--accent)] font-bold flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {activeSectorId === 1
                        ? 'ДАМП СЕТЕВОГО ТРАФИКА (PCAP / ARP / HTTP)'
                        : activeSectorId === 2
                        ? 'ЖУРНАЛ СОБЫТИЙ WINDOWS (POWERSHELL / SYSMON)'
                        : 'СИСТЕМНЫЙ ЛОГ АТАКИ (/var/log/auth.log + audit)'}
                    </span>
                    {activeSectorId === 0 && (
                      <button
                        type="button"
                        onClick={() => setShowVfsTerminal(!showVfsTerminal)}
                        className="min-h-[44px] text-xs bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)] px-3 py-1.5 rounded cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{showVfsTerminal ? 'СКРЫТЬ VFS ТЕРМИНАЛ' : 'ОТКРЫТЬ VFS ТЕРМИНАЛ ХОСТА'}</span>
                        {!showVfsTerminal && <ArrowRight className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                  <pre className="p-3 text-xs font-mono text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {currentSector.bossChallenge.logs}
                  </pre>
                </div>

                {/* Embedded VFS Terminal inside Boss Fight (Sector 0 Linux host) */}
                {showVfsTerminal && activeSectorId === 0 && (
                  <div className="border border-[var(--border-strong)] rounded bg-[var(--bg-terminal)] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--accent)] border-b border-[var(--border-subtle)] pb-1.5">
                      <span>VFS TERMINAL // {vfsSession.user}@{vfsSession.hostname}:{vfsSession.cwd}</span>
                      <span className="text-xs text-[var(--text-muted)]">LIVE SHELL</span>
                    </div>
                    <div className="max-h-48 overflow-y-auto font-mono text-xs space-y-1">
                      {vfsLogs.map((log, i) => (
                        <div key={i} className="space-y-0.5">
                          <div className="text-[var(--accent)]">
                            operator@cyberzero:{log.cwd}$ {log.cmd}
                          </div>
                          <div className="text-[var(--text-secondary)] whitespace-pre-wrap">{log.output}</div>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleVfsCommand} className="flex items-center gap-2 pt-1.5 border-t border-[var(--border-subtle)]">
                      <span className="text-[var(--accent)] text-xs font-mono">$</span>
                      <input
                        type="text"
                        value={vfsInput}
                        onChange={(e) => setVfsInput(e.target.value)}
                        aria-label="VFS terminal command"
                        placeholder="ls -la, cat /etc/sudoers, find / -perm -4000, crontab -l..."
                        className="flex-1 min-h-[44px] bg-transparent text-xs font-mono text-[var(--accent)] outline-none placeholder:text-[var(--text-muted)]"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] text-xs font-mono font-bold bg-[var(--accent)]/20 text-[var(--accent)] px-3 py-1.5 rounded border border-[var(--accent)] cursor-pointer"
                      >
                        RUN
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              renderFormattedText(currentNode.theoryContent)
            )}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {isBossFight ? 'ФИНАЛЬНЫЙ ЭКЗАМЕН' : `ИСТОЧНИК: ${currentNode.authoritativeSource}`}
            </span>
            <button
              type="button"
              onClick={() => setStage(isBossFight ? 3 : 1)}
              className="min-h-[44px] flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2 rounded text-xs hover:opacity-90 transition-all cursor-pointer"
            >
              {isBossFight ? 'ПЕРЕЙТИ К ВОПРОСАМ РАССЛЕДОВАНИЯ' : 'ПЕРЕЙТИ К ПРАКТИКЕ В CLI'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 1: MICRO-PRACTICE CLI */}
      {stage === 1 && !isBossFight && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h3 className="text-sm font-mono font-bold text-[var(--accent)] flex items-center gap-2">
              <TerminalIcon className="w-4 h-4" />
              МИКРО-ПРАКТИКА В ТЕРМИНАЛЕ LINUX
            </h3>
            <span className="text-xs text-[var(--text-muted)] font-mono">BASH_SHELL_EMU</span>
          </div>

          <div className="p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded text-[15px] text-[var(--text-primary)] leading-relaxed font-sans">
            <p className="font-mono text-xs font-bold text-[var(--accent)] mb-1">ЗАДАЧА:</p>
            <p>{renderFormattedText(currentNode.microPractice.task)}</p>
          </div>

          {/* Interactive Shell Input */}
          <form onSubmit={handleCliSubmit} className="space-y-3">
            <div className="bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded p-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2 font-mono text-xs">
              <span className="text-[var(--accent)] font-bold">operator@cyberzero:~$</span>
              <input
                type="text"
                value={cliInput}
                onChange={(e) => setCliInput(e.target.value)}
                aria-label="CLI practice command"
                placeholder={currentNode.microPractice.hint}
                className="flex-1 min-w-[160px] min-h-[44px] bg-transparent text-[var(--accent)] outline-none font-mono placeholder:text-[var(--text-muted)]"
                autoFocus
              />
              <button
                type="submit"
                className="min-h-[44px] bg-[var(--accent)]/20 border border-[var(--accent)] text-[var(--accent)] px-4 py-2 rounded text-xs font-bold hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] transition-all cursor-pointer"
              >
                ВЫПОЛНИТЬ
              </button>
            </div>
          </form>

          {cliOutput && (
            <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded p-3 font-mono text-xs text-[var(--text-primary)] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-48">
              {cliOutput}
            </div>
          )}

          <div className="flex justify-between items-center pt-2 gap-2">
            <button
              type="button"
              onClick={() => setStage(0)}
              className="min-h-[44px] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1.5 font-mono cursor-pointer rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> ТЕОРИЯ
            </button>

            {cliSuccess && (
              <button
                type="button"
                onClick={() => setStage(2)}
                className="min-h-[44px] flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2 rounded text-xs hover:opacity-90 transition-all cursor-pointer"
              >
                ПЕРЕЙТИ К CTF ПОЛИГОНУ
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE 2: EXTERNAL CTF LAB */}
      {stage === 2 && !isBossFight && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 gap-2">
            <h3 className="text-sm font-mono font-bold text-[var(--accent)] flex items-center gap-2">
              <KeyRound className="w-4 h-4" />
              ОБЯЗАТЕЛЬНЫЙ ПРАКТИЧЕСКИЙ ПОЛИГОН (LAB CHALLENGE)
            </h3>
            <span className="text-xs font-mono bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)] px-2 py-0.5 rounded font-bold">
              {currentNode.externalLab.platform}
            </span>
          </div>

          <div className="space-y-3 text-[15px] leading-relaxed text-[var(--text-primary)] font-sans">
            <div className="p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded">
              <span className="font-mono text-xs font-bold text-[var(--accent)] block mb-1">
                КОМНАТА: {currentNode.externalLab.roomName}
              </span>
              <p className="text-[var(--text-primary)]">{renderFormattedText(currentNode.externalLab.objective)}</p>
            </div>

            <a
              href={currentNode.externalLab.url}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--accent)]/10 border border-[var(--accent)] text-[var(--accent)] px-4 py-2.5 rounded text-xs font-mono font-bold hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] transition-all cursor-pointer"
            >
              ОТКРЫТЬ ПОЛИГОН {currentNode.externalLab.platform} В НОВОЙ ВКЛАДКЕ
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Salted Hash Flag Verification Form */}
          <form onSubmit={handleVerifyFlag} className="border-t border-[var(--border-subtle)] pt-3 space-y-3">
            <div>
              <label htmlFor="ctf-flag-input" className="text-xs font-mono font-bold text-[var(--accent)] block mb-1.5">
                {currentNode.externalLab.validationType === 'artifact_verification'
                  ? 'ПОДТВЕРЖДАЮЩИЙ АРТЕФАКТ / ПАРОЛЬ ПОЛИГОНА:'
                  : 'ФЛАГ ПРОХОЖДЕНИЯ ПОЛИГОНА:'}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="ctf-flag-input"
                  type="text"
                  value={flagInput}
                  onChange={(e) => setFlagInput(e.target.value)}
                  placeholder={currentNode.externalLab.promptHint}
                  className={`flex-1 min-h-[44px] bg-[var(--bg-terminal)] border rounded px-3 py-2 text-xs font-mono outline-none ${
                    flagError
                      ? 'border-[var(--status-danger)] text-[var(--status-danger)]'
                      : flagVerified
                      ? 'border-[var(--status-success)] text-[var(--status-success)]'
                      : 'border-[var(--border-strong)] text-[var(--text-primary)]'
                  }`}
                  disabled={flagVerified}
                  required
                />
                <button
                  type="submit"
                  disabled={flagVerified}
                  className="min-h-[44px] bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2 rounded text-xs hover:opacity-90 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {flagVerified ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ВЕРИФИЦИРОВАНО</span>
                    </>
                  ) : (
                    'ПРОВЕРИТЬ'
                  )}
                </button>
              </div>
            </div>

            {flagVerified && (
              <div className="p-3 bg-[var(--status-success)]/15 border border-[var(--status-success)] text-[var(--status-success)] text-xs font-mono rounded flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Флаг успешно подтвержден криптографическим хэшем! Доступ к проверочному квизу разблокирован.</span>
              </div>
            )}
          </form>

          <div className="flex justify-between items-center pt-2 gap-2">
            <button
              type="button"
              onClick={() => setStage(1)}
              className="min-h-[44px] px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center gap-1.5 font-mono cursor-pointer rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> CLI ПРАКТИКА
            </button>

            {flagVerified && (
              <button
                type="button"
                onClick={() => setStage(3)}
                className="min-h-[44px] flex items-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2 rounded text-xs hover:opacity-90 transition-all cursor-pointer"
              >
                ПЕРЕЙТИ К КВИЗУ
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE 3: QUIZ */}
      {stage === 3 && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4">
          {isOutOfLives && (
            <div className="border-2 border-[var(--status-danger)] bg-[var(--status-danger)]/10 p-4 rounded space-y-3 font-mono">
              <div className="flex items-start gap-2.5 text-[var(--status-danger)]">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold uppercase">
                    КРИТИЧЕСКИЙ СБОЙ: 0 HP // СИСТЕМА ЗАБЛОКИРОВАНА
                  </h3>
                  <p className="text-[15px] text-[var(--text-primary)] font-sans leading-relaxed">
                    Ваше здоровье ядра (HP) упало до нуля. Прохождение и завершение квиза заблокировано. Восстановите HP в Блиц-Аркаде или вернитесь на главную панель.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentView('blitz')}
                  className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[var(--status-danger)] text-[var(--accent-ink)] text-xs font-bold hover:opacity-90 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>ВОССТАНОВИТЬ HP В БЛИЦ-АРКАДЕ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('dashboard')}
                  className="flex-1 min-h-[44px] py-2.5 px-3 rounded border border-[var(--status-danger)]/60 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 text-xs font-bold transition-all cursor-pointer"
                >
                  ПЕРЕЙТИ НА ДАШБОРД
                </button>
              </div>
            </div>
          )}

          {quizFinished && !quizPassed ? (
            /* Quiz Failed (< 50%) Blocking Screen */
            (() => {
              const totalQ = isBossFight ? currentSector.bossChallenge.questions.length : currentNode.quiz.length;
              const failPercentage = totalQ > 0 ? Math.round((quizScore / totalQ) * 100) : 0;
              return (
                <div className="border-2 border-[var(--status-danger)] bg-[var(--status-danger)]/10 p-5 rounded text-center space-y-4 font-mono">
                  <div className="w-12 h-12 rounded bg-[var(--status-danger)]/20 border border-[var(--status-danger)] flex items-center justify-center mx-auto text-[var(--status-danger)]">
                    <AlertTriangle className="w-6 h-6" />
                  </div>

                  <div>
                    <span className="text-xs tracking-widest text-[var(--status-danger)] uppercase block font-mono">
                      // ДОСТУП ЗАБЛОКИРОВАН: НИЗКАЯ ТОЧНОСТЬ
                    </span>
                    <h3 className="text-base font-bold text-[var(--status-danger)] mt-1 uppercase">
                      ТЕСТ УЗЛА НЕ СДАН ({failPercentage}%)
                    </h3>
                  </div>

                  <div className="p-3 bg-[var(--bg-terminal)] border border-[var(--status-danger)]/40 rounded text-xs space-y-1.5">
                    <p className="text-[var(--text-secondary)]">
                      Правильных ответов:{' '}
                      <span className="font-bold text-[var(--status-danger)]">{quizScore}</span> из{' '}
                      <span className="font-bold text-[var(--text-primary)]">{totalQ}</span>
                    </p>
                    <p className="text-[15px] text-[var(--text-primary)] leading-relaxed font-sans">
                      Для завершения узла и перехода к следующим этапам необходимо набрать не менее <strong className="text-[var(--accent)] font-semibold">50% правильных ответов</strong>. Пересдайте тест или вернитесь к теории.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <button
                      type="button"
                      disabled={isOutOfLives}
                      onClick={handleRetryQuiz}
                      className="flex-1 min-h-[44px] py-2.5 px-3 rounded bg-[var(--status-danger)]/20 hover:bg-[var(--status-danger)]/30 border border-[var(--status-danger)] text-[var(--text-primary)] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <RotateCcw className="w-4 h-4" />
                      ПЕРЕСДАТЬ ТЕСТ
                    </button>
                    <button
                      type="button"
                      onClick={handleBackToTheoryFromQuiz}
                      className="flex-1 min-h-[44px] py-2.5 px-3 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] text-[var(--text-primary)] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      ПОВТОРИТЬ ТЕОРИЮ
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            (() => {
              const quizList = isBossFight ? currentSector.bossChallenge.questions : currentNode.quiz;
              const currentQ = quizList[currentQuizIdx];
              if (!currentQ) {
                return (
                  <div className="text-xs text-[var(--text-secondary)] font-mono">
                    Вопросы для этого узла не найдены.
                  </div>
                );
              }

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <span className="text-xs font-mono text-[var(--accent)] font-bold">
                      ВОПРОС {currentQuizIdx + 1} ИЗ {quizList.length}
                    </span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      ПРОВЕРКА АРХИТЕКТУРНОГО ПОНИМАНИЯ
                    </span>
                  </div>

                  <div>
                    <h4 className="text-[15px] sm:text-base font-semibold text-[var(--text-primary)] leading-relaxed mb-4 font-sans">
                      {renderFormattedText(currentQ.question)}
                    </h4>

                    <div className="space-y-2">
                      {currentQ.options.map((opt, idx) => {
                        const isSelected = selectedOption === idx;
                        const isCorrect = idx === currentQ.correctIndex;

                        let btnStyle =
                          'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)]';
                        if (quizAnswered) {
                          if (isCorrect) {
                            btnStyle =
                              'border-[var(--status-success)] bg-[var(--status-success)]/20 text-[var(--status-success)] font-semibold';
                          } else if (isSelected) {
                            btnStyle =
                              'border-[var(--status-danger)] bg-[var(--status-danger)]/20 text-[var(--status-danger)] line-through';
                          } else {
                            btnStyle = 'border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50';
                          }
                        } else if (isOutOfLives) {
                          btnStyle =
                            'border-[var(--border-subtle)] bg-[var(--bg-terminal)] text-[var(--text-muted)] opacity-50 cursor-not-allowed';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={quizAnswered || isOutOfLives}
                            onClick={() => handleSelectQuizOption(idx)}
                            className={`w-full min-h-[46px] text-left p-3 rounded border text-[15px] leading-relaxed transition-all flex items-start gap-2.5 cursor-pointer disabled:cursor-not-allowed ${btnStyle}`}
                          >
                            <span className="font-mono text-xs text-[var(--accent)] font-bold mt-1">[{idx + 1}]</span>
                            <span className="font-sans">{renderFormattedText(opt)}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizAnswered && (
                      <div className="mt-4 p-3.5 bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded text-[15px] text-[var(--text-primary)] leading-relaxed">
                        <p className="font-mono text-xs font-bold mb-1.5 flex items-center gap-1.5">
                          {selectedOption === currentQ.correctIndex ? (
                            <span className="text-[var(--status-success)] flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" /> ВЕРНО!
                            </span>
                          ) : (
                            <span className="text-[var(--status-danger)] flex items-center gap-1.5">
                              <XCircle className="w-4 h-4" /> ОШИБКА (-1 HP)
                            </span>
                          )}
                        </p>
                        <p className="font-sans text-[15px] leading-relaxed text-[var(--text-primary)]">
                          {renderFormattedText(currentQ.explanation)}
                        </p>
                      </div>
                    )}
                  </div>

                  {quizAnswered && !isOutOfLives && (
                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={handleNextQuizQuestion}
                        className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-4 py-2 rounded text-xs hover:opacity-90 transition-all cursor-pointer"
                      >
                        {currentQuizIdx + 1 < quizList.length ? 'СЛЕДУЮЩИЙ ВОПРОС' : isBossFight ? 'СОСТАВИТЬ ИТОГОВЫЙ ОТЧЕТ' : 'ЗАВЕРШИТЬ УЗЕЛ'}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </>
              );
            })()
          )}
        </div>
      )}

      {/* STAGE 4: BOSS REPORT OR VICTORY SCREEN */}
      {stage === 4 && (
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 rounded space-y-4">
          {isBossFight && !reportSubmitted ? (
            /* Boss Incident Report Terminal with Scoring Matrix */
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--status-danger)]/30 pb-2">
                <h3 className="text-sm font-mono font-bold text-[var(--status-danger)] flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  СОСТАВЛЕНИЕ ИТОГОВОГО ОТЧЕТА ПО ИНЦИДЕНТУ (INCIDENT REPORT)
                </h3>
                <span className="text-xs font-mono bg-[var(--status-danger)]/20 text-[var(--status-danger)] border border-[var(--status-danger)] px-2 py-0.5 rounded font-bold">
                  ЗАЩИТА СЕКТОРА {currentSector.id}
                </span>
              </div>

              <p className="font-sans text-[15px] leading-relaxed text-[var(--text-primary)]">
                Заполните профессиональный отчет. Система оценит его по рубрике реагирования на инциденты (порог одобрения: 75%).
              </p>

              {/* 1. Executive Summary */}
              <div>
                <label htmlFor="boss-exec-summary" className="text-xs font-mono font-bold text-[var(--accent)] block mb-1">
                  1. EXECUTIVE SUMMARY (Резюме инцидента для руководства):
                </label>
                <textarea
                  id="boss-exec-summary"
                  value={execSummary}
                  onChange={(e) => setExecSummary(e.target.value)}
                  placeholder="Краткое описание атаки, скомпрометированный сервер и масштаб угрозы..."
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded p-2.5 text-sm font-sans text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] ${
                    reportEvaluation?.sectionFeedback.executiveSummary ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.executiveSummary && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{reportEvaluation.sectionFeedback.executiveSummary}</span>
                  </p>
                )}
              </div>

              {/* 2. Timeline and IoCs */}
              <div>
                <label htmlFor="boss-timeline-iocs" className="text-xs font-mono font-bold text-[var(--accent)] block mb-1">
                  2. TIMELINE & IOCS (Хронология и индикаторы компрометации):
                </label>
                <textarea
                  id="boss-timeline-iocs"
                  value={timelineIocs}
                  onChange={(e) => setTimelineIocs(e.target.value)}
                  placeholder="Внешний IP-адрес атакующего, время входа, скомпрометированный аккаунт, путь к бинарнику с правами SUID..."
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded p-2.5 text-sm font-sans text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] ${
                    reportEvaluation?.sectionFeedback.timelineIoCs ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.timelineIoCs && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{reportEvaluation.sectionFeedback.timelineIoCs}</span>
                  </p>
                )}
              </div>

              {/* 3. Root Cause Analysis */}
              <div>
                <label htmlFor="boss-root-cause" className="text-xs font-mono font-bold text-[var(--accent)] block mb-1">
                  3. ROOT CAUSE ANALYSIS (Техническая первопричина взлома):
                </label>
                <textarea
                  id="boss-root-cause"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="Вектор первоначального проникновения через SSH и механизм повышения привилегий через sudo find / GTFOBins..."
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded p-2.5 text-sm font-sans text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] ${
                    reportEvaluation?.sectionFeedback.rootCauseAnalysis ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.rootCauseAnalysis && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{reportEvaluation.sectionFeedback.rootCauseAnalysis}</span>
                  </p>
                )}
              </div>

              {/* 4. Remediation Plan */}
              <div>
                <label htmlFor="boss-remediation" className="text-xs font-mono font-bold text-[var(--accent)] block mb-1">
                  4. REMEDIATION & HARDENING (План устранения и защиты):
                </label>
                <textarea
                  id="boss-remediation"
                  value={remediation}
                  onChange={(e) => setRemediation(e.target.value)}
                  placeholder="Конкретные действия: ротация SSH-ключей, очистка /etc/sudoers, удаление SUID-бита / бинарника..."
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded p-2.5 text-sm font-sans text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] ${
                    reportEvaluation?.sectionFeedback.remediationPlan ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.remediationPlan && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{reportEvaluation.sectionFeedback.remediationPlan}</span>
                  </p>
                )}
              </div>

              {reportEvaluation && reportEvaluation.status === 'REJECTED' && (
                <div className="p-3 bg-[var(--status-danger)]/20 border border-[var(--status-danger)] text-[var(--status-danger)] text-xs rounded font-mono">
                  [СТАТУС: REJECTED // ОЦЕНКА: {reportEvaluation.percentage}%] Отчет отклонен. Исправьте замечания выше.
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingReport || reportSubmitted}
                className="w-full min-h-[44px] bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold py-2.5 rounded text-xs hover:opacity-90 transition-all cursor-pointer uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingReport ? 'ОТПРАВКА ОТЧЕТА...' : 'ЗАЩИТИТЬ ОТЧЕТ И СДАТЬ БОСС-РЕЙД (+300 XP)'}
              </button>
            </form>
          ) : (
            /* Standard Victory / Completion Screen */
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 bg-[var(--accent)]/20 border-2 border-[var(--accent)] text-[var(--accent)] rounded flex items-center justify-center mx-auto shadow-[0_0_25px_var(--accent-glow)]">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <h2 className="text-xl font-sans font-bold text-[var(--text-primary)]">
                {isBossFight ? `БОСС-РЕЙД СЕКТОРА ${currentSector.id} УСПЕШНО ЗАВЕРШЕН!` : 'УЗЕЛ ОБУЧЕНИЯ УСПЕШНО ОСВОЕН!'}
              </h2>

              <p className="font-sans text-[15px] text-[var(--text-primary)] max-w-md mx-auto leading-relaxed">
                {isBossFight
                  ? `Отчет об инциденте принят в реестр портфолио. Сектор ${currentSector.id} полностью закрыт! Получено звание и допуск к следующему эшелону.`
                  : 'Вы освоили теоретическую базу, сдали микро-практику в CLI, подтвердили флаг на внешнем полигоне и ответили на проверочные вопросы.'}
              </p>

              <div className="inline-flex items-center gap-2 bg-[var(--accent)]/10 border border-[var(--border-strong)] px-4 py-2 rounded text-xs font-mono text-[var(--accent)] font-bold">
                <span>+{isBossFight ? 300 : 150} XP НАЧИСЛЕНО // СТРЕЙК ОБНОВЛЕН</span>
                <Flame className="w-4 h-4 text-[var(--status-warn)]" />
              </div>

              <div className="pt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentView('roadmap')}
                  className="min-h-[44px] bg-[var(--accent)] text-[var(--accent-ink)] font-mono font-bold px-6 py-2.5 rounded text-xs hover:opacity-90 transition-all cursor-pointer uppercase tracking-wider"
                >
                  ВЕРНУТЬСЯ К КАРТЕ СЕТИ
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
