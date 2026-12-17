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
          'Точный синтаксис команды поиска SUID. Терминал принял ввод без ошибок. Можно переходить к полигону.'
        );
      } else {
        sound.playError();
        setCliOutput(`bash: ${cliInput}: ${parsedRes.feedback || 'command syntax incorrect.'}`);
        setZeroEmotion('angry');
        setZeroComment('Проверь синтаксис и флаги команды по подсказке. Порядок и имена аргументов критичны.');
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
      setZeroComment('Точный синтаксис команды. Терминал принял ввод без ошибок. Двигайся дальше к полигону.');
    } else {
      sound.playError();
      setCliOutput(`bash: ${cliInput}: command syntax incorrect or missing target flags. Попробуйте ещё раз.`);
      setZeroEmotion('angry');
      setZeroComment('Проверь синтаксис и флаги команды по подсказке.');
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
        setZeroComment('Не подойдёт: «readme» — это только имя файла. Подключись по SSH к bandit.labs.overthewire.org:2220 и выполни «cat readme», чтобы извлечь 32-значный пароль.');
        return;
      }
      if (cleanInput === 'bandit0') {
        sound.playError();
        setFlagError(true);
        setZeroEmotion('glitch');
        setZeroComment('bandit0 — это логин для входа по SSH. Подключись к серверу и прочитай пароль из файла readme.');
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
          ? 'Артефакт полигона верифицирован. Доступ к проверочному квизу открыт.'
          : 'Флаг полигона подтверждён. Доступ к проверочному квизу открыт.'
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
      setZeroComment('Верно. Архитектурное понимание подтверждено.');
    } else {
      const stillAlive = deductLife();
      setZeroEmotion('angry');
      if (!stillAlive) {
        setZeroComment('Критический сбой: 0 жизней. Система заблокирована. Восстанови HP в Блиц-аркаде.');
      } else {
        setZeroComment('Ошибка (-1 HP). Разбери объяснение перед следующим вопросом.');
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
          `Тест не сдан: точность ${percentage}% (требуется от 50%). Верных ответов: ${quizScore} из ${totalQuestions}. Пересдай тест.`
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
          <strong key={index} className="text-[var(--text-primary)] font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={index}
            className="font-mono text-[0.9em] px-1 py-0.5 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-[var(--accent)]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={index} className="not-italic font-medium text-[var(--text-primary)]">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  const stageTitles = ['01 Теория', '02 CLI-практика', '03 CTF-полигон', '04 Квиз', '05 Результат'];

  return (
    <div ref={topLessonRef} className="space-y-6 pb-8 max-w-4xl mx-auto scroll-mt-20">
      {/* Top Header & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <button
          type="button"
          onClick={() => setCurrentView('roadmap')}
          className="min-h-[44px] px-3 flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium transition-colors cursor-pointer shrink-0 rounded-lg hover:bg-[var(--bg-elevated)]"
        >
          <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Вернуться к карте</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono overflow-x-auto max-w-full pb-1 tabular-nums">
          {stageTitles.map((st, i) => (
            <span
              key={st}
              className={`px-3 py-1 rounded-md whitespace-nowrap shrink-0 border transition-colors ${
                stage === i
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] border-b-2 border-b-[var(--accent)] font-medium'
                  : stage > i
                  ? 'text-[var(--status-success)] bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] bg-[var(--bg-surface)] border-[var(--border-subtle)]'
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
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
          <div className="flex flex-wrap items-start justify-between border-b border-[var(--border-subtle)] pb-4 gap-3">
            <div className="space-y-1">
              <span className="text-xs font-mono text-[var(--accent)] font-medium tabular-nums">
                {isBossFight ? 'Финальное расследование' : currentNode.code}
              </span>
              <h2 className="text-xl font-sans font-medium text-[var(--text-primary)] leading-snug">
                {isBossFight ? currentSector.bossChallenge.title : currentNode.title}
              </h2>
            </div>
            {!isBossFight && currentNode.certificationRef && (
              <div className="text-right hidden sm:block">
                <span className="text-xs text-[var(--text-muted)] block">Сертификация</span>
                <span className="text-xs font-mono text-[var(--text-secondary)] font-medium tabular-nums">
                  {currentNode.certificationRef.name} ({currentNode.certificationRef.code})
                </span>
              </div>
            )}
          </div>

          <div className="font-sans text-[15px] leading-relaxed text-[var(--text-secondary)] space-y-4 whitespace-pre-wrap">
            {isBossFight ? (
              <div className="space-y-4">
                <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-danger)] rounded-xl text-[var(--text-primary)] space-y-1">
                  <h4 className="text-xs font-medium text-[var(--status-danger)]">Сводка инцидента</h4>
                  <p className="font-sans text-[15px] leading-relaxed text-[var(--text-primary)]">
                    {renderFormattedText(currentSector.bossChallenge.scenario)}
                  </p>
                </div>

                <div className="border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-terminal)] overflow-hidden">
                  <div className="bg-[var(--bg-elevated)] px-4 py-2 border-b border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] font-medium flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {activeSectorId === 1
                        ? 'Дамп сетевого трафика (PCAP / ARP / HTTP)'
                        : activeSectorId === 2
                        ? 'Журнал событий Windows (PowerShell / Sysmon)'
                        : 'Системный лог атаки (/var/log/auth.log + audit)'}
                    </span>
                    {activeSectorId === 0 && (
                      <button
                        type="button"
                        onClick={() => setShowVfsTerminal(!showVfsTerminal)}
                        className="min-h-[44px] text-xs bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-base)] px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center gap-2"
                      >
                        <span>{showVfsTerminal ? 'Скрыть VFS-терминал' : 'Открыть VFS-терминал хоста'}</span>
                        {!showVfsTerminal && <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />}
                      </button>
                    )}
                  </div>
                  <pre className="p-4 text-xs font-mono text-[var(--text-secondary)] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {currentSector.bossChallenge.logs}
                  </pre>
                </div>

                {/* Embedded VFS Terminal inside Boss Fight (Sector 0 Linux host) */}
                {showVfsTerminal && activeSectorId === 0 && (
                  <div className="border border-[var(--border-strong)] rounded-xl bg-[var(--bg-terminal)] p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)] border-b border-[var(--border-subtle)] pb-2">
                      <span>VFS · {vfsSession.user}@{vfsSession.hostname}:{vfsSession.cwd}</span>
                      <span className="text-[var(--text-muted)]">Live shell</span>
                    </div>
                    <div className="max-h-48 overflow-y-auto font-mono text-xs space-y-2">
                      {vfsLogs.map((log, i) => (
                        <div key={i} className="space-y-1">
                          <div className="text-[var(--accent)]">
                            operator@cyberzero:{log.cwd}$ {log.cmd}
                          </div>
                          <div className="text-[var(--text-secondary)] whitespace-pre-wrap">{log.output}</div>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleVfsCommand} className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)] text-xs font-mono">$</span>
                      <input
                        type="text"
                        value={vfsInput}
                        onChange={(e) => setVfsInput(e.target.value)}
                        aria-label="VFS terminal command"
                        placeholder="ls -la, cat /etc/sudoers, find / -perm -4000, crontab -l"
                        className="flex-1 min-h-[44px] bg-transparent text-xs font-mono text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                      />
                      <button
                        type="submit"
                        className="min-h-[44px] text-xs font-mono font-medium bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] px-4 py-2 rounded-lg border border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        Run
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              renderFormattedText(currentNode.theoryContent)
            )}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {isBossFight ? 'Финальный экзамен' : `Источник: ${currentNode.authoritativeSource}`}
            </span>
            <button
              type="button"
              onClick={() => setStage(isBossFight ? 3 : 1)}
              className="min-h-[44px] flex items-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
            >
              <span>{isBossFight ? 'Перейти к вопросам расследования' : 'Перейти к практике в CLI'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 1: MICRO-PRACTICE CLI */}
      {stage === 1 && !isBossFight && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 gap-3">
            <h3 className="text-base font-medium text-[var(--text-primary)] flex items-center gap-2">
              <TerminalIcon className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Микро-практика в терминале Linux</span>
            </h3>
            <span className="text-xs text-[var(--text-muted)] font-mono">Bash</span>
          </div>

          <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent)] rounded-xl text-[15px] text-[var(--text-primary)] leading-relaxed space-y-1">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Задача</p>
            <p>{renderFormattedText(currentNode.microPractice.task)}</p>
          </div>

          {/* Interactive Shell Input */}
          <form onSubmit={handleCliSubmit} className="space-y-3">
            <div className="bg-[var(--bg-terminal)] border border-[var(--border-strong)] rounded-xl p-3 flex flex-wrap sm:flex-nowrap items-center gap-2 font-mono text-xs">
              <span className="text-[var(--accent)] font-medium">operator@cyberzero:~$</span>
              <input
                type="text"
                value={cliInput}
                onChange={(e) => setCliInput(e.target.value)}
                aria-label="CLI practice command"
                placeholder={currentNode.microPractice.hint}
                className="flex-1 min-w-[160px] min-h-[44px] bg-transparent text-[var(--text-primary)] outline-none font-mono placeholder:text-[var(--text-muted)]"
                autoFocus
              />
              <button
                type="submit"
                className="min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] px-4 py-2 rounded-lg text-xs font-medium hover:bg-[var(--bg-surface)] transition-colors cursor-pointer active:scale-[0.98]"
              >
                Выполнить
              </button>
            </div>
          </form>

          {cliOutput && (
            <div className="bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl p-4 font-mono text-xs text-[var(--text-secondary)] overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-48">
              {cliOutput}
            </div>
          )}

          <div className="flex justify-between items-center pt-3 border-t border-[var(--border-subtle)] gap-3">
            <button
              type="button"
              onClick={() => setStage(0)}
              className="min-h-[44px] px-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2 transition-colors cursor-pointer rounded-lg hover:bg-[var(--bg-elevated)]"
            >
              <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Теория</span>
            </button>

            {cliSuccess && (
              <button
                type="button"
                onClick={() => setStage(2)}
                className="min-h-[44px] flex items-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>Перейти к CTF полигону</span>
                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE 2: EXTERNAL CTF LAB */}
      {stage === 2 && !isBossFight && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
          <div className="flex flex-wrap items-center justify-between border-b border-[var(--border-subtle)] pb-4 gap-3">
            <h3 className="text-base font-medium text-[var(--text-primary)] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>Практический полигон</span>
            </h3>
            <span className="text-xs font-mono bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] px-2 py-1 rounded-md font-medium">
              {currentNode.externalLab.platform}
            </span>
          </div>

          <div className="space-y-4 text-[15px] leading-relaxed text-[var(--text-primary)]">
            <div className="p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl space-y-1">
              <span className="font-mono text-xs font-medium text-[var(--text-secondary)] block">
                Комната: {currentNode.externalLab.roomName}
              </span>
              <p className="text-[var(--text-primary)]">{renderFormattedText(currentNode.externalLab.objective)}</p>
            </div>

            <a
              href={currentNode.externalLab.url}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--bg-base)] transition-colors cursor-pointer"
            >
              <span>Открыть полигон {currentNode.externalLab.platform} в новой вкладке</span>
              <ExternalLink className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            </a>
          </div>

          {/* Salted Hash Flag Verification Form */}
          <form onSubmit={handleVerifyFlag} className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
            <div>
              <label htmlFor="ctf-flag-input" className="text-xs font-medium text-[var(--text-secondary)] block mb-2">
                {currentNode.externalLab.validationType === 'artifact_verification'
                  ? 'Подтверждающий артефакт или пароль полигона'
                  : 'Флаг прохождения полигона'}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="ctf-flag-input"
                  type="text"
                  value={flagInput}
                  onChange={(e) => setFlagInput(e.target.value)}
                  placeholder={currentNode.externalLab.promptHint}
                  className={`flex-1 min-h-[44px] bg-[var(--bg-terminal)] border rounded-lg px-3 py-2 text-xs font-mono outline-none ${
                    flagError
                      ? 'border-[var(--status-danger)] text-[var(--status-danger)]'
                      : flagVerified
                      ? 'border-[var(--status-success)] text-[var(--status-success)]'
                      : 'border-[var(--border-strong)] text-[var(--text-primary)] focus:border-[var(--accent)]'
                  }`}
                  disabled={flagVerified}
                  required
                />
                <button
                  type="submit"
                  disabled={flagVerified}
                  className="min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-base)] font-medium px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shrink-0 active:scale-[0.98]"
                >
                  {flagVerified ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" strokeWidth={1.5} />
                      <span>Верифицировано</span>
                    </>
                  ) : (
                    <span>Проверить</span>
                  )}
                </button>
              </div>
            </div>

            {flagVerified && (
              <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-success)] text-[var(--text-primary)] text-xs rounded-lg flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--status-success)]" strokeWidth={1.5} />
                <span>Флаг подтверждён криптографическим хэшем. Доступ к проверочному квизу открыт.</span>
              </div>
            )}
          </form>

          <div className="flex justify-between items-center pt-3 border-t border-[var(--border-subtle)] gap-3">
            <button
              type="button"
              onClick={() => setStage(1)}
              className="min-h-[44px] px-3 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2 transition-colors cursor-pointer rounded-lg hover:bg-[var(--bg-elevated)]"
            >
              <ArrowLeft className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>CLI-практика</span>
            </button>

            {flagVerified && (
              <button
                type="button"
                onClick={() => setStage(3)}
                className="min-h-[44px] flex items-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
              >
                <span>Перейти к квизу</span>
                <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE 3: QUIZ */}
      {stage === 3 && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
          {isOutOfLives && (
            <div className="border border-[var(--status-danger)]/40 border-l-2 border-l-[var(--status-danger)] bg-[var(--bg-elevated)] p-4 rounded-xl space-y-4">
              <div className="flex items-start gap-3 text-[var(--status-danger)]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-1" strokeWidth={1.5} />
                <div className="space-y-1">
                  <h3 className="text-sm font-medium text-[var(--status-danger)]">
                    Критический сбой: 0 HP · Система заблокирована
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Здоровье ядра (HP) упало до нуля. Прохождение и завершение квиза заблокировано. Восстановите HP в Блиц-аркаде или вернитесь на главную панель.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentView('blitz')}
                  className="flex-1 min-h-[44px] py-2 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white text-sm font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                  <span>Восстановить HP в Блиц-аркаде</span>
                  <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('dashboard')}
                  className="flex-1 min-h-[44px] py-2 px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-base)] text-sm font-medium transition-colors cursor-pointer"
                >
                  Перейти на дашборд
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
                <div className="border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-danger)] bg-[var(--bg-elevated)] p-6 rounded-xl space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--status-danger)] shrink-0">
                      <AlertTriangle className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-mono text-[var(--status-danger)] block">
                        Доступ ограничен · низкая точность
                      </span>
                      <h3 className="text-base font-medium text-[var(--text-primary)] tabular-nums">
                        Тест узла не сдан ({failPercentage}%)
                      </h3>
                    </div>
                  </div>

                  <div className="p-4 bg-[var(--bg-terminal)] border border-[var(--border-subtle)] rounded-xl text-sm space-y-2">
                    <p className="text-[var(--text-secondary)] font-mono text-xs tabular-nums">
                      Правильных ответов:{' '}
                      <span className="font-medium text-[var(--status-danger)]">{quizScore}</span> из{' '}
                      <span className="font-medium text-[var(--text-primary)]">{totalQ}</span>
                    </p>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      Для завершения узла и перехода к следующим этапам необходимо набрать не менее{' '}
                      <strong className="text-[var(--text-primary)] font-medium">50% правильных ответов</strong>. Пересдайте тест или вернитесь к теории.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isOutOfLives}
                      onClick={handleRetryQuiz}
                      className="flex-1 min-h-[44px] py-2 px-4 rounded-lg bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                      <span>Пересдать тест</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleBackToTheoryFromQuiz}
                      className="flex-1 min-h-[44px] py-2 px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-base)] text-[var(--text-primary)] text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                      <span>Повторить теорию</span>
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
                  <div className="text-sm text-[var(--text-secondary)]">
                    Вопросы для этого узла не найдены.
                  </div>
                );
              }

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <span className="text-xs font-mono text-[var(--accent)] font-medium tabular-nums">
                      Вопрос {currentQuizIdx + 1} из {quizList.length}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      Проверка архитектурного понимания
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-medium text-[var(--text-primary)] leading-relaxed mb-4">
                      {renderFormattedText(currentQ.question)}
                    </h4>

                    <div className="space-y-2">
                      {currentQ.options.map((opt, idx) => {
                        const isSelected = selectedOption === idx;
                        const isCorrect = idx === currentQ.correctIndex;

                        let btnStyle =
                          'border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]';
                        if (quizAnswered) {
                          if (isCorrect) {
                            btnStyle =
                              'border-[var(--border-strong)] border-l-2 border-l-[var(--status-success)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium';
                          } else if (isSelected) {
                            btnStyle =
                              'border-[var(--status-danger)]/50 border-l-2 border-l-[var(--status-danger)] bg-[var(--bg-elevated)] text-[var(--status-danger)] line-through';
                          } else {
                            btnStyle = 'border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-muted)] opacity-50';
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
                            className={`w-full min-h-[44px] text-left p-3 rounded-lg border text-sm leading-relaxed transition-colors flex items-start gap-3 cursor-pointer disabled:cursor-not-allowed active:scale-[0.98] ${btnStyle}`}
                          >
                            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums mt-0.5 shrink-0">
                              [{idx + 1}]
                            </span>
                            <span>{renderFormattedText(opt)}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizAnswered && (
                      <div
                        className={`mt-4 p-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 rounded-xl text-sm leading-relaxed space-y-2 ${
                          selectedOption === currentQ.correctIndex
                            ? 'border-l-[var(--status-success)]'
                            : 'border-l-[var(--status-danger)]'
                        }`}
                      >
                        <p className="text-xs font-medium flex items-center gap-2">
                          {selectedOption === currentQ.correctIndex ? (
                            <span className="text-[var(--status-success)] flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                              <span>Верно</span>
                            </span>
                          ) : (
                            <span className="text-[var(--status-danger)] flex items-center gap-2 font-mono tabular-nums">
                              <XCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                              <span>Ошибка (-1 HP)</span>
                            </span>
                          )}
                        </p>
                        <p className="text-[var(--text-secondary)]">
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
                        className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-5 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
                      >
                        <span>
                          {currentQuizIdx + 1 < quizList.length
                            ? 'Следующий вопрос'
                            : isBossFight
                            ? 'Составить итоговый отчёт'
                            : 'Завершить узел'}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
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
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 rounded-2xl space-y-6">
          {isBossFight && !reportSubmitted ? (
            /* Boss Incident Report Terminal with Scoring Matrix */
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <h3 className="text-base font-medium text-[var(--text-primary)] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                  <span>Итоговый отчёт по инциденту</span>
                </h3>
                <span className="text-xs font-mono tabular-nums bg-[var(--bg-elevated)] text-[var(--status-danger)] border border-[var(--border-subtle)] px-2 py-1 rounded-md font-medium">
                  Защита Сектора {currentSector.id}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Заполните отчёт по результатам расследования. Система оценит его по рубрике реагирования на инциденты (порог одобрения: 75%).
              </p>

              {/* 1. Executive Summary */}
              <div>
                <label htmlFor="boss-exec-summary" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  1. Executive Summary (резюме инцидента для руководства)
                </label>
                <textarea
                  id="boss-exec-summary"
                  value={execSummary}
                  onChange={(e) => setExecSummary(e.target.value)}
                  placeholder="Краткое описание атаки, скомпрометированный сервер и масштаб угрозы"
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] ${
                    reportEvaluation?.sectionFeedback.executiveSummary ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.executiveSummary && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{reportEvaluation.sectionFeedback.executiveSummary}</span>
                  </p>
                )}
              </div>

              {/* 2. Timeline and IoCs */}
              <div>
                <label htmlFor="boss-timeline-iocs" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  2. Timeline &amp; IoCs (хронология и индикаторы компрометации)
                </label>
                <textarea
                  id="boss-timeline-iocs"
                  value={timelineIocs}
                  onChange={(e) => setTimelineIocs(e.target.value)}
                  placeholder="Внешний IP-адрес атакующего, время входа, скомпрометированный аккаунт, путь к бинарнику SUID"
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded-lg p-3 text-xs font-mono text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] ${
                    reportEvaluation?.sectionFeedback.timelineIoCs ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.timelineIoCs && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{reportEvaluation.sectionFeedback.timelineIoCs}</span>
                  </p>
                )}
              </div>

              {/* 3. Root Cause Analysis */}
              <div>
                <label htmlFor="boss-root-cause" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  3. Root Cause Analysis (техническая первопричина взлома)
                </label>
                <textarea
                  id="boss-root-cause"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="Вектор первоначального проникновения через SSH и механизм повышения привилегий"
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] ${
                    reportEvaluation?.sectionFeedback.rootCauseAnalysis ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.rootCauseAnalysis && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{reportEvaluation.sectionFeedback.rootCauseAnalysis}</span>
                  </p>
                )}
              </div>

              {/* 4. Remediation Plan */}
              <div>
                <label htmlFor="boss-remediation" className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                  4. Remediation &amp; Hardening (план устранения и защиты)
                </label>
                <textarea
                  id="boss-remediation"
                  value={remediation}
                  onChange={(e) => setRemediation(e.target.value)}
                  placeholder="Конкретные действия: ротация SSH-ключей, очистка /etc/sudoers, снятие SUID-бита"
                  rows={2}
                  className={`w-full bg-[var(--bg-terminal)] border rounded-lg p-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] ${
                    reportEvaluation?.sectionFeedback.remediationPlan ? 'border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
                  }`}
                  required
                />
                {reportEvaluation?.sectionFeedback.remediationPlan && (
                  <p className="text-xs text-[var(--status-danger)] mt-1 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{reportEvaluation.sectionFeedback.remediationPlan}</span>
                  </p>
                )}
              </div>

              {reportEvaluation && reportEvaluation.status === 'REJECTED' && (
                <div className="p-3 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] border-l-2 border-l-[var(--status-danger)] text-[var(--status-danger)] text-xs rounded-lg font-mono tabular-nums">
                  Отклонено · оценка {reportEvaluation.percentage}%. Исправьте замечания выше.
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingReport || reportSubmitted}
                className="w-full min-h-[44px] bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium py-3 rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
              >
                {isSubmittingReport ? 'Отправка отчёта' : 'Защитить отчёт и завершить сектор (+300 XP)'}
              </button>
            </form>
          ) : (
            /* Standard Victory / Completion Screen */
            <div className="text-center py-6 space-y-4">
              <div className="w-12 h-12 bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--status-success)] rounded-xl flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" strokeWidth={1.5} />
              </div>

              <h2 className="text-xl font-medium text-[var(--text-primary)]">
                {isBossFight ? `Босс-рейд Сектора ${currentSector.id} завершён` : 'Узел обучения успешно освоен'}
              </h2>

              <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                {isBossFight
                  ? `Отчёт об инциденте принят в реестр портфолио. Сектор ${currentSector.id} закрыт, получен допуск к следующему эшелону.`
                  : 'Вы освоили теоретическую базу, сдали микро-практику в CLI, подтвердили флаг на внешнем полигоне и ответили на проверочные вопросы.'}
              </p>

              <div className="inline-flex items-center gap-2 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-4 py-2 rounded-lg text-xs font-mono tabular-nums text-[var(--text-primary)] font-medium">
                <span>+{isBossFight ? 300 : 150} XP начислено · Стрейк обновлён</span>
                <Flame className="w-4 h-4 text-[var(--status-warn)]" strokeWidth={1.5} />
              </div>

              <div className="pt-4 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentView('roadmap')}
                  className="min-h-[44px] bg-[var(--text-primary)] text-[var(--bg-base)] hover:bg-white font-medium px-6 py-2 rounded-lg text-sm transition-colors cursor-pointer active:scale-[0.98]"
                >
                  Вернуться к карте сети
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
