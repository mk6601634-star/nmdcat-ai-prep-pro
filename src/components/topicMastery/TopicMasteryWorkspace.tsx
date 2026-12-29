import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  History,
  RotateCcw,
  Bot,
  Layers,
  Award,
  X,
  Send,
  Zap,
  Target,
  Sparkles,
  FileText,
  Calculator,
  Network,
  Trophy,
  Printer,
  BookOpen,
  MoreHorizontal,
  Timer
} from 'lucide-react';
import {
  TopicMasterySession,
  TopicMasteryContext,
  TopicMasteryStageId,
  TopicMasteryStageData
} from '../../types/topicMastery';
import { SyllabusTopic, MCQQuestion, SavedMistake } from '../../types';
import { PMDC_SYLLABUS_TOPICS } from '../../data/nmdcatData';
import {
  getRelevantStagesForSubject,
  getNextStage,
  getPreviousStage,
  normalizeStageId,
  calculateTopicMasteryScore,
  computeTopicMasteryStatus,
  normalizeTopicMasterySession,
  identifyWeakAreasFromResults
} from '../../utils/topicMasteryUtils';
import {
  saveTopicMasterySession,
  subscribeToUserTopicMasterySessions,
  deleteTopicMasterySession
} from '../../lib/firestoreService';
import { auth, onAuthStateChanged } from '../../lib/firebase';
import type { User } from '../../lib/firebase';

// Components
import { TopicMasteryLauncher } from './TopicMasteryLauncher';
import { TopicMasteryHistory } from './TopicMasteryHistory';
import { StudySheetExportModal } from './StudySheetExportModal';
import { PomodoroTimerBar } from '../PomodoroTimerBar';
import { ConstantsUnitsDrawer } from '../ConstantsUnitsDrawer';
import { consumePendingAppAction } from '../../utils/appActions';

// Stages
import { TutorStage } from './stages/TutorStage';
import { MindMapStage } from './stages/MindMapStage';
import { SmartNotesStage } from './stages/SmartNotesStage';
import { FormulasStage } from './stages/FormulasStage';
import { ReactionsStage } from './stages/ReactionsStage';
import { DefinitionsStage } from './stages/DefinitionsStage';
import { MnemonicsStage } from './stages/MnemonicsStage';
import { TrapsAndApplicationsStage } from './stages/TrapsAndApplicationsStage';
import { FlashcardsStage } from './stages/FlashcardsStage';
import { PracticeMCQStage } from './stages/PracticeMCQStage';
import { WeakAreaRepairStage } from './stages/WeakAreaRepairStage';
import { FinalTestStage } from './stages/FinalTestStage';

export interface TopicMasteryWorkspaceProps {
  firebaseUser?: User | null;
  topics?: SyllabusTopic[];
  questionBank?: MCQQuestion[];
  savedMistakes?: SavedMistake[];
  setSavedMistakes?: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  onSignIn?: () => void;
  initialTopicContext?: TopicMasteryContext | null;
}

export const TopicMasteryWorkspace: React.FC<TopicMasteryWorkspaceProps> = ({
  firebaseUser,
  topics = PMDC_SYLLABUS_TOPICS,
  questionBank = [],
  savedMistakes = [],
  setSavedMistakes,
  initialTopicContext
}) => {
  // Wait for Firebase Auth resolution before subscribing or writing
  const [resolvedUid, setResolvedUid] = useState<string | null>(() => firebaseUser?.uid || auth.currentUser?.uid || null);
  const [authReady, setAuthReady] = useState<boolean>(() => Boolean(firebaseUser?.uid || auth.currentUser?.uid));

  useEffect(() => {
    if (firebaseUser?.uid) {
      setResolvedUid(firebaseUser.uid);
      setAuthReady(true);
    }
    const unsubAuth = onAuthStateChanged(auth, (usr) => {
      setResolvedUid(usr?.uid || null);
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, [firebaseUser?.uid]);

  // Navigation View State
  const [viewState, setViewState] = useState<'launcher' | 'workspace' | 'history'>('launcher');
  const [preselectedSubject, setPreselectedSubject] = useState<SyllabusTopic['subject'] | null>(null);
  const [userSessions, setUserSessions] = useState<TopicMasterySession[]>([]);
  const [currentSession, setCurrentSession] = useState<TopicMasterySession | null>(null);
  const [isReviewMode, setIsReviewMode] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'focus' | 'fast_track'>('focus');

  // Floating AI Assistant Drawer & Study Sheet Export Modal
  const [isAssistantOpen, setIsAssistantOpen] = useState<boolean>(false);
  const [assistantQuestion, setAssistantQuestion] = useState<string>('');
  const [initialTutorPrompt, setInitialTutorPrompt] = useState<string | undefined>(undefined);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [showStudyToolsMenu, setShowStudyToolsMenu] = useState<boolean>(false);
  const [showInlineTimer, setShowInlineTimer] = useState<boolean>(false);
  const hasAutoResumedLastRef = useRef<boolean>(false);
  const [isReadingQuizOpen, setIsReadingQuizOpen] = useState<boolean>(false);
  const [readingSubheading, setReadingSubheading] = useState<string>('');
  const [readingPageRange, setReadingPageRange] = useState<string>('');
  const [readingQuizCount, setReadingQuizCount] = useState<number>(5);
  const [readingQuizLoading, setReadingQuizLoading] = useState<boolean>(false);
  const [readingQuizError, setReadingQuizError] = useState<string | null>(null);
  const [readingQuizItems, setReadingQuizItems] = useState<Array<{ question: string; options: string[]; correctAnswer: string; explanation: string }>>([]);
  const [readingQuizAnswers, setReadingQuizAnswers] = useState<Record<number, number>>({});
  const [readingQuizSubmitted, setReadingQuizSubmitted] = useState<boolean>(false);

  // Subscribe to Firestore + localStorage (merged by updatedAt) once auth is resolved
  useEffect(() => {
    if (!authReady || !resolvedUid) return;

    const unsubscribe = subscribeToUserTopicMasterySessions(resolvedUid, (rawSessions) => {
      const normalizedList = (rawSessions || []).map(normalizeTopicMasterySession);
      setUserSessions(normalizedList);

      // Reconcile currently open session if another device saved a newer updatedAt
      setCurrentSession(prev => {
        if (!prev) return prev;
        const match = normalizedList.find(s => s.sessionId === prev.sessionId);
        if (!match) return prev;
        const remoteTs = new Date(match.updatedAt || 0).getTime();
        const localTs = new Date(prev.updatedAt || 0).getTime();
        if (remoteTs > localTs) {
          return match;
        }
        return prev;
      });

      // Zero-Friction Resume: auto-open the last active Topic Mastery session on reopen
      if (!hasAutoResumedLastRef.current && !initialTopicContext) {
        hasAutoResumedLastRef.current = true;
        try {
          const lastId = localStorage.getItem('nmdcat_last_tm_session_id');
          if (lastId) {
            const match = normalizedList.find(s => (s.sessionId || s.id) === lastId);
            if (match) {
              setCurrentSession(match);
              setIsReviewMode(match.status === 'completed');
              setViewState('workspace');
            }
          }
        } catch {}
      }
    });

    return () => unsubscribe();
  }, [authReady, resolvedUid]);

  // Handle initial topic context if provided from outside
  useEffect(() => {
    if (initialTopicContext && viewState === 'launcher' && !currentSession && authReady) {
      handleStartNewSession(initialTopicContext);
    }
  }, [initialTopicContext, authReady]);

  // Autosave current session whenever it changes (never during Review Mode)
  const saveSessionRef = useRef<(session: TopicMasterySession) => void>(() => {});
  saveSessionRef.current = (session: TopicMasterySession) => {
    if (!session || isReviewMode) return;
    saveTopicMasterySession(session).catch(err => {
      console.warn('Auto-saving topic mastery session notice:', err);
    });
  };

  const updateSession = useCallback(
    (updater: (prev: TopicMasterySession) => TopicMasterySession) => {
      if (isReviewMode) return;
      setCurrentSession(prev => {
        if (!prev) return prev;
        const rawUpdated = updater(prev);
        const normalized = normalizeTopicMasterySession({
          ...rawUpdated,
          updatedAt: new Date().toISOString()
        });
        saveSessionRef.current(normalized);
        return normalized;
      });
    },
    [isReviewMode]
  );

  // Persist last active Topic Mastery session ID for Zero-Friction Resume
  useEffect(() => {
    try {
      if (viewState === 'workspace' && currentSession?.sessionId) {
        localStorage.setItem('nmdcat_last_tm_session_id', currentSession.sessionId);
      } else if (viewState === 'launcher') {
        localStorage.removeItem('nmdcat_last_tm_session_id');
      }
    } catch {}
  }, [viewState, currentSession?.sessionId]);

  // Listen for direct actions from All Tools, Ctrl+K & Home Subject Cards
  useEffect(() => {
    const applyAction = (type: string, payload?: Record<string, any>) => {
      if (type === 'open_session_history') {
        setViewState('history');
      } else if (type === 'open_topic_mastery_subject') {
        if (payload?.subject) {
          setPreselectedSubject(payload.subject);
        }
        setViewState('launcher');
      } else if (type === 'open_export_sheet') {
        if (currentSession) {
          setIsExportModalOpen(true);
        } else if (userSessions.length > 0) {
          setCurrentSession(userSessions[0]);
          setViewState('workspace');
          setIsExportModalOpen(true);
        }
      }
    };

    const pending = consumePendingAppAction(['open_session_history', 'open_export_sheet', 'open_topic_mastery_subject']);
    if (pending) applyAction(pending.type, pending.payload);

    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (
        detail?.type === 'open_session_history' ||
        detail?.type === 'open_export_sheet' ||
        detail?.type === 'open_topic_mastery_subject'
      ) {
        applyAction(detail.type, detail.payload);
      }
    };
    window.addEventListener('nmdcat:action', handler);
    return () => window.removeEventListener('nmdcat:action', handler);
  }, [currentSession, userSessions]);

  // Track active study timeSpentMinutes every 60s
  useEffect(() => {
    if (viewState !== 'workspace' || !currentSession || isReviewMode) return;
    const interval = setInterval(() => {
      updateSession(prev => ({
        ...prev,
        timeSpentMinutes: (prev.timeSpentMinutes || 0) + 1,
        timeSpent: (prev.timeSpentMinutes || 0) + 1
      }));
    }, 60000);
    return () => clearInterval(interval);
  }, [viewState, currentSession?.sessionId, isReviewMode, updateSession]);

  // Helper to persist AI-generated stageData onto the session document
  const updateStageData = useCallback(
    <K extends keyof TopicMasteryStageData>(key: K, value: TopicMasteryStageData[K]) => {
      updateSession(prev => ({
        ...prev,
        stageData: {
          ...(prev.stageData || {}),
          [key]: value
        }
      }));
    },
    [updateSession]
  );

  // Handler: Start a brand new mastery session (or resume existing in-progress session for the same topic)
  const handleStartNewSession = (context: TopicMasteryContext, forceNew = false) => {
    const userId = resolvedUid || firebaseUser?.uid || auth.currentUser?.uid || '';
    const normalizeKey = (val?: string) => (val || '').trim().toLowerCase().replace(/\s+/g, ' ');

    if (!forceNew) {
      const existingInProgress = userSessions.find(
        s =>
          s &&
          (s.status === 'in_progress' || s.status === 'not_started') &&
          normalizeKey(s.subjectName || s.subject) === normalizeKey(context.subjectName || String(context.subjectId)) &&
          (
            (s.topicId && context.topicId && s.topicId === context.topicId) ||
            normalizeKey(s.topicName || s.topic) === normalizeKey(context.topicName)
          )
      );

      if (existingInProgress) {
        const resumed = normalizeTopicMasterySession({
          ...existingInProgress,
          updatedAt: new Date().toISOString()
        });
        setCurrentSession(resumed);
        setIsReviewMode(false);
        setViewMode('focus');
        setViewState('workspace');
        if (userId) {
          saveTopicMasterySession(userId, resumed).catch(err => console.warn(err));
        }
        return;
      }
    }

    const sessionId = context.sessionId || `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newSession = normalizeTopicMasterySession({
      id: sessionId,
      sessionId,
      userId,
      subject: context.subjectName,
      subjectId: String(context.subjectId || context.subjectName).toLowerCase(),
      subjectName: context.subjectName,
      chapter: context.chapterName,
      chapterId: context.chapterId,
      chapterName: context.chapterName,
      topicId: context.topicId,
      topic: context.topicName,
      topicName: context.topicName,
      studyMode: context.studyMode || 'single_topic',
      classLevel: context.classLevel,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'in_progress',
      currentStage: 'notes',
      completedStages: [],
      tutorConversation: [],
      mcqResults: [],
      mcqPerformance: [],
      flashcardResults: [],
      flashcardPerformance: [],
      weakAreas: [],
      stageData: {},
      timeSpentMinutes: 0
    });

    setCurrentSession(newSession);
    setIsReviewMode(false);
    setViewMode('focus');
    setViewState('workspace');
    if (userId) {
      saveTopicMasterySession(userId, newSession).catch(err => console.warn(err));
    }
  };

  // Handler: Resume an unfinished session
  const handleResumeSession = (session: TopicMasterySession) => {
    setCurrentSession(normalizeTopicMasterySession(session));
    setIsReviewMode(false);
    setViewMode('focus');
    setViewState('workspace');
  };

  // Handler: Review an existing completed session (read-only)
  const handleReviewSession = (session: TopicMasterySession) => {
    setCurrentSession(normalizeTopicMasterySession(session));
    setIsReviewMode(true);
    setViewMode('focus');
    setViewState('workspace');
  };

  // Handler: Practice Again (Creates a fresh new session for the same topic)
  const handlePracticeAgain = (session: TopicMasterySession) => {
    const context: TopicMasteryContext = {
      subjectId: session.subjectId || session.subject,
      subjectName: session.subjectName || session.subject,
      chapterId: session.chapterId || 'chapter',
      chapterName: session.chapterName || session.chapter,
      topicId: session.topicId,
      topicName: session.topicName || session.topic,
      sessionId: `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };
    handleStartNewSession(context, true);
  };

  // Handler: Delete session
  const handleDeleteSession = async (sessionId: string) => {
    const userId = resolvedUid || firebaseUser?.uid || auth.currentUser?.uid || '';
    await deleteTopicMasterySession(userId, sessionId);
    setUserSessions(prev => prev.filter(s => (s.sessionId || s.id) !== sessionId));
    if (currentSession && (currentSession.sessionId === sessionId || currentSession.id === sessionId)) {
      setCurrentSession(null);
      setViewState('launcher');
    }
  };

  // Handler: Change active stage (automatically switches from fast_track to focus)
  const handleStageSelect = (stageId: TopicMasteryStageId) => {
    if (!currentSession) return;
    const normalizedId = normalizeStageId(stageId);
    setViewMode('focus');
    if (isReviewMode) {
      setCurrentSession(prev => (prev ? { ...prev, currentStage: normalizedId } : prev));
    } else {
      updateSession(prev => ({
        ...prev,
        currentStage: normalizedId
      }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handler: Mark stage completed
  const handleStageComplete = (completedStageId: TopicMasteryStageId) => {
    if (!currentSession || isReviewMode) return;
    const normalizedId = normalizeStageId(completedStageId);
    updateSession(prev => {
      const validIds = new Set(getRelevantStagesForSubject(prev.subjectName).map(s => s.id));
      if (!validIds.has(normalizedId)) return prev;
      const alreadyCompleted = prev.completedStages.includes(normalizedId);
      const newCompletedStages = alreadyCompleted
        ? prev.completedStages
        : [...prev.completedStages, normalizedId];
      return {
        ...prev,
        completedStages: newCompletedStages
      };
    });
  };

  // Handler: Cross-stage quick tutor prompt (always switches to focus + Step 4 Flashcards & AI Tutor)
  const handleAskTutor = (prompt: string) => {
    setInitialTutorPrompt(prompt);
    setViewMode('focus');
    handleStageSelect('flashcards_tutor');
  };

  // Dynamic 6-step stages for current subject
  const currentSubjectStages = useMemo(() => {
    if (!currentSession) return [];
    return getRelevantStagesForSubject(currentSession.subjectName);
  }, [currentSession?.subjectName]);

  const activeMasteryScore = useMemo(() => {
    if (!currentSession) return 0;
    return calculateTopicMasteryScore(currentSession);
  }, [currentSession]);

  const activeStageId = normalizeStageId(currentSession?.currentStage);
  const currentStageIndex = useMemo(() => {
    const idx = currentSubjectStages.findIndex(s => s.id === activeStageId);
    return idx >= 0 ? idx : 0;
  }, [currentSubjectStages, activeStageId]);

  const currentStageDef = currentSubjectStages[currentStageIndex];
  const prevStageId = currentSession ? getPreviousStage(currentSession.subjectName, activeStageId) : null;
  const nextStageId = currentSession ? getNextStage(currentSession.subjectName, activeStageId) : null;
  const prevStageDef = currentSubjectStages.find(s => s.id === prevStageId) || null;
  const nextStageDef = currentSubjectStages.find(s => s.id === nextStageId) || null;

  // Save & Continue to Next Step
  const handleAdvanceToNextStage = () => {
    if (!currentSession) return;
    if (!isReviewMode) {
      handleStageComplete(activeStageId);
    }
    if (nextStageId) {
      handleStageSelect(nextStageId);
    }
  };

  const handleGoToPreviousStage = () => {
    if (!currentSession || !prevStageId) return;
    handleStageSelect(prevStageId);
  };

  // Only marks pre-reading steps that actually exist for this subject (Steps 1-3)
  const handleMarkAllPreReadingsComplete = () => {
    if (!currentSession) return;
    const validIds = new Set(currentSubjectStages.map(s => s.id));
    const preReadingIds: TopicMasteryStageId[] = (['notes', 'core_aids', 'mindmap_traps'] as TopicMasteryStageId[]).filter(
      id => validIds.has(id)
    );
    if (!isReviewMode) {
      updateSession(prev => ({
        ...prev,
        completedStages: Array.from(new Set([...prev.completedStages, ...preReadingIds])),
        currentStage: 'mcqs_weak_areas'
      }));
    }
    setViewMode('focus');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render Launcher View
  if (viewState === 'launcher') {
    return (
      <TopicMasteryLauncher
        topics={topics}
        onStartMastery={(ctx) => handleStartNewSession(ctx, false)}
        inProgressSessions={userSessions}
        onResumeSession={handleResumeSession}
        onOpenHistory={() => setViewState('history')}
        preselectedSubject={preselectedSubject}
      />
    );
  }

  // Render History View (with exact matching prop names)
  if (viewState === 'history') {
    return (
      <div className="space-y-5">
        <button
          onClick={() => setViewState('launcher')}
          className="px-3.5 py-2 rounded-lg studio-btn-secondary text-slate-900 dark:text-white hover:border-black/[0.14] dark:hover:border-white/[0.14] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Study Browser
        </button>

        <TopicMasteryHistory
          sessions={userSessions}
          onResumeSession={handleResumeSession}
          onReviewSession={handleReviewSession}
          onPracticeAgain={handlePracticeAgain}
          onDeleteSession={handleDeleteSession}
          onStartNewTopic={() => setViewState('launcher')}
        />
      </div>
    );
  }

  // Render Main Workspace View
  if (!currentSession) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">No active topic mastery session.</p>
        <button
          onClick={() => setViewState('launcher')}
          className="px-4 py-2 rounded-lg studio-btn-primary font-medium text-xs cursor-pointer"
        >
          Select a Topic
        </button>
      </div>
    );
  }

  const topicContext: TopicMasteryContext = {
    subjectId: currentSession.subjectId,
    subjectName: currentSession.subjectName,
    chapterId: currentSession.chapterId,
    chapterName: currentSession.chapterName,
    topicId: currentSession.topicId,
    topicName: currentSession.topicName,
    studyMode: currentSession.studyMode || 'single_topic',
    classLevel: currentSession.classLevel,
    sessionId: currentSession.sessionId
  };

  const handleDeepDiveSection = (sectionTitle: string) => {
    const clean = sectionTitle.trim();
    if (!clean) return;
    handleStartNewSession(
      {
        subjectId: currentSession.subjectId,
        subjectName: currentSession.subjectName,
        chapterId: currentSession.chapterId,
        chapterName: currentSession.chapterName,
        topicId: `deep_${clean.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        topicName: clean,
        studyMode: 'single_topic',
        sessionId: `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
      },
      false
    );
  };

  const subjLower = (currentSession.subjectName || '').toLowerCase();
  const stageData = currentSession.stageData || {};

  // Helper to render Step 2: Subject-aligned Core Aids
  const renderCoreAids = () => (
    <div className="space-y-6">
      {subjLower === 'physics' && (
        <FormulasStage
          context={topicContext}
          onAskTutor={handleAskTutor}
          isCompleted={currentSession.completedStages.includes('core_aids')}
          onToggleComplete={() => handleStageComplete('core_aids')}
          onNavigateStage={handleStageSelect}
          savedData={stageData.formulas}
          onSaveData={(items) => updateStageData('formulas', items)}
        />
      )}

      {subjLower === 'chemistry' && (
        <>
          <ReactionsStage
            context={topicContext}
            onAskTutor={handleAskTutor}
            isCompleted={currentSession.completedStages.includes('core_aids')}
            onToggleComplete={() => handleStageComplete('core_aids')}
            onNavigateStage={handleStageSelect}
            savedData={stageData.reactions}
            onSaveData={(items) => updateStageData('reactions', items)}
          />
          <FormulasStage
            context={topicContext}
            onAskTutor={handleAskTutor}
            isCompleted={currentSession.completedStages.includes('core_aids')}
            onToggleComplete={() => handleStageComplete('core_aids')}
            onNavigateStage={handleStageSelect}
            savedData={stageData.formulas}
            onSaveData={(items) => updateStageData('formulas', items)}
          />
          <DefinitionsStage
            context={topicContext}
            onAskTutor={handleAskTutor}
            isCompleted={currentSession.completedStages.includes('core_aids')}
            onToggleComplete={() => handleStageComplete('core_aids')}
            onNavigateStage={handleStageSelect}
            savedData={stageData.definitions}
            onSaveData={(items) => updateStageData('definitions', items)}
          />
          <MnemonicsStage
            context={topicContext}
            onAskTutor={handleAskTutor}
            isCompleted={currentSession.completedStages.includes('core_aids')}
            onToggleComplete={() => handleStageComplete('core_aids')}
            onNavigateStage={handleStageSelect}
            savedData={stageData.mnemonics}
            onSaveData={(items) => updateStageData('mnemonics', items)}
          />
        </>
      )}

      {(subjLower === 'biology' || subjLower === 'english') && (
        <>
          <DefinitionsStage
            context={topicContext}
            onAskTutor={handleAskTutor}
            isCompleted={currentSession.completedStages.includes('core_aids')}
            onToggleComplete={() => handleStageComplete('core_aids')}
            onNavigateStage={handleStageSelect}
            savedData={stageData.definitions}
            onSaveData={(items) => updateStageData('definitions', items)}
          />
          <MnemonicsStage
            context={topicContext}
            onAskTutor={handleAskTutor}
            isCompleted={currentSession.completedStages.includes('core_aids')}
            onToggleComplete={() => handleStageComplete('core_aids')}
            onNavigateStage={handleStageSelect}
            savedData={stageData.mnemonics}
            onSaveData={(items) => updateStageData('mnemonics', items)}
          />
        </>
      )}

      {subjLower !== 'physics' && subjLower !== 'chemistry' && subjLower !== 'biology' && subjLower !== 'english' && (
        <TrapsAndApplicationsStage
          context={topicContext}
          onAskTutor={handleAskTutor}
          isCompleted={currentSession.completedStages.includes('core_aids')}
          onToggleComplete={() => handleStageComplete('core_aids')}
          onNavigateStage={handleStageSelect}
        />
      )}
    </div>
  );

  return (
    <div className="space-y-5 relative">
      {/* Review Mode Banner */}
      {isReviewMode && (
        <div className="p-3.5 rounded-xl bg-[#22C997]/10 dark:bg-[#22C997]/12 border border-[#22C997]/25 dark:border-[#22C997]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-slate-900 dark:text-white">
            <strong>Review Mode (Read-Only):</strong> Viewing a completed session. Changes will not overwrite past results.
          </span>
          <ConstantsUnitsDrawer />

          <button
            onClick={() => handlePracticeAgain(currentSession)}
            className="px-3.5 py-1.5 rounded-lg studio-btn-primary font-medium text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Practice Again
          </button>
        </div>
      )}

      {/* Single Clean Workspace Header + Collapsible Study Tools Menu */}
      <div className="p-4 sm:p-5 rounded-2xl studio-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-20">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap text-xs text-[#76729A] dark:text-[#98A6D4]">
            <button
              onClick={() => setViewState('launcher')}
              className="hover:text-violet-600 dark:hover:text-cyan-300 inline-flex items-center gap-1 font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Topics
            </button>
            <span>&middot;</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-300">{currentSession.subjectName}</span>
            <span>&middot;</span>
            <span className="truncate max-w-xs">{currentSession.chapterName}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#14122B] dark:text-[#F5F7FF] tracking-tight flex items-center gap-2.5 flex-wrap">
            <span>{currentSession.topicName}</span>
            <span className="px-2.5 py-0.5 rounded-full studio-well text-[11px] font-mono font-bold text-violet-600 dark:text-cyan-300">
              Step {Math.max(1, currentSubjectStages.findIndex(s => s.id === activeStageId) + 1)} of {currentSubjectStages.length}
            </span>
            {currentSession.status === 'completed' && (
              <span className="px-2.5 py-0.5 rounded-full clay-mint text-[11px] font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {currentSession.masteryStatus}
              </span>
            )}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative">
          <div className="px-3 py-2 rounded-full studio-well flex items-center gap-1.5 text-xs font-bold tabular-nums">
            <Award className="w-3.5 h-3.5 text-emerald-500" />
            <span>{activeMasteryScore}%</span>
          </div>

          <ConstantsUnitsDrawer />

          {/* Single Unified "Study Tools" Menu (keeps every power feature 1 click away without clutter) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowStudyToolsMenu(prev => !prev)}
              className="px-3.5 py-2 rounded-full studio-btn-secondary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4 text-violet-600 dark:text-cyan-300" />
              <span>Study Tools</span>
            </button>

            {showStudyToolsMenu && (
              <div className="absolute right-0 mt-2 w-64 studio-card rounded-2xl p-2 shadow-2xl z-40 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowStudyToolsMenu(false);
                    setIsExportModalOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-violet-500/10 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-violet-500" />
                  <span>Export A5 / A4 Study Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowStudyToolsMenu(false);
                    setShowInlineTimer(prev => !prev);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-violet-500/10 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                >
                  <Timer className="w-4 h-4 text-emerald-500" />
                  <span>{showInlineTimer ? 'Hide Pomodoro Timer' : 'Show Pomodoro Timer'}</span>
                </button>
                {!isReviewMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowStudyToolsMenu(false);
                        setReadingSubheading(currentSession.topicName || '');
                        setReadingPageRange('');
                        setReadingQuizItems([]);
                        setReadingQuizAnswers({});
                        setReadingQuizSubmitted(false);
                        setReadingQuizError(null);
                        setIsReadingQuizOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-violet-500/10 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-amber-500" />
                      <span>Test Me on What I Just Read</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowStudyToolsMenu(false);
                        handleMarkAllPreReadingsComplete();
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-violet-500/10 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-cyan-500" />
                      <span>Skip to Practice MCQs</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowStudyToolsMenu(false);
                    setViewMode(prev => (prev === 'focus' ? 'fast_track' : 'focus'));
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-violet-500/10 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-pink-500" />
                  <span>{viewMode === 'focus' ? 'Switch to Fast-Track Overview' : 'Switch to 6-Step Focus'}</span>
                </button>
                <div className="border-t border-black/5 dark:border-white/10 my-1" />
                <button
                  type="button"
                  onClick={() => {
                    setShowStudyToolsMenu(false);
                    setViewState('history');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-violet-500/10 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                >
                  <History className="w-4 h-4 text-indigo-400" />
                  <span>Session History</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowStudyToolsMenu(false);
                    handlePracticeAgain(currentSession);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-500/10 text-rose-500 text-xs font-semibold flex items-center gap-2.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Session</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Pomodoro Study Timer (toggled cleanly from Study Tools) */}
      {showInlineTimer && (
        <PomodoroTimerBar
          firebaseUser={firebaseUser}
          sessionLabel={currentSession.topicName}
          onLogMinutes={(mins) => {
            updateSession((prev) => ({
              ...prev,
              timeSpentMinutes: (prev.timeSpentMinutes || 0) + mins
            }));
          }}
        />
      )}

      {/* Numbered Horizontal 6-Step Indicator (Frosted Glass + Glowing Nodes) */}
      <div className="studio-card p-3 rounded-2xl overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 min-w-max">
          {currentSubjectStages.map((stage, idx) => {
            const isActive = viewMode === 'focus' && activeStageId === stage.id;
            const isCompleted = currentSession.completedStages.includes(stage.id);

            return (
              <button
                key={stage.id}
                onClick={() => handleStageSelect(stage.id)}
                className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'clay-lavender font-bold shadow-md'
                    : isCompleted
                    ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35 font-semibold'
                    : 'studio-well text-[#4B4870] dark:text-[#B4BEE0] hover:border-violet-400/40 font-medium'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : isCompleted
                      ? 'clay-mint'
                      : 'bg-white/60 dark:bg-white/10 text-[#4B4870] dark:text-[#B4BEE0]'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-3 h-3" /> : idx + 1}
                </span>
                <span>{stage.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {viewMode === 'fast_track' ? (
        /* FAST-TRACK OVERVIEW (Strictly aligned with the 6-step sequence) */
        <div className="space-y-8">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#22C997] dark:text-[#22C997]" />
              <span>1. Notes &amp; Concepts</span>
            </h3>
            <SmartNotesStage
              context={topicContext}
              onAskTutor={handleAskTutor}
              isCompleted={currentSession.completedStages.includes('notes')}
              onToggleComplete={() => handleStageComplete('notes')}
              onNavigateStage={handleStageSelect}
              savedData={stageData.notes}
              onSaveData={(items) => updateStageData('notes', items)}
              savedChapterSequence={stageData.chapterSequence}
              onSaveChapterSequence={(seq) => updateStageData('chapterSequence', seq)}
              onDeepDiveSection={handleDeepDiveSection}
            />
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#22C997] dark:text-[#22C997]" />
              <span>2. Core Aids ({currentSession.subjectName})</span>
            </h3>
            {renderCoreAids()}
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-[#22C997] dark:text-[#22C997]" />
              <span>3. Mind Map &amp; Exam Traps</span>
            </h3>
            <MindMapStage
              context={topicContext}
              onAskTutor={handleAskTutor}
              isCompleted={currentSession.completedStages.includes('mindmap_traps')}
              onToggleComplete={() => handleStageComplete('mindmap_traps')}
              onNavigateStage={handleStageSelect}
              savedData={stageData.mindMap}
              onSaveData={(map) => updateStageData('mindMap', map)}
            />
            <TrapsAndApplicationsStage
              context={topicContext}
              onAskTutor={handleAskTutor}
              isCompleted={currentSession.completedStages.includes('mindmap_traps')}
              onToggleComplete={() => handleStageComplete('mindmap_traps')}
              onNavigateStage={handleStageSelect}
            />
          </section>

          {/* Interactive Steps 4-6 Launch Cards (including Weak Area Repair) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => handleStageSelect('flashcards_tutor')}
              className="p-5 rounded-xl studio-card hover:border-black/[0.14] dark:hover:border-white/[0.14] shadow-sm text-left space-y-2 cursor-pointer"
            >
              <Layers className="w-5 h-5 text-[#22C997] dark:text-[#22C997]" />
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">4. Flashcards &amp; AI Tutor</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {(currentSession.flashcardResults || []).length} cards reviewed &bull; {(currentSession.tutorConversation || []).length} tutor msgs
              </p>
            </button>

            <button
              onClick={() => handleStageSelect('mcqs_weak_areas')}
              className="p-5 rounded-xl studio-card hover:border-black/[0.14] dark:hover:border-white/[0.14] shadow-sm text-left space-y-2 cursor-pointer"
            >
              <CheckCircle2 className="w-5 h-5 text-[#22C997] dark:text-[#22C997]" />
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">5. MCQs &amp; Weak Areas</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {(currentSession.mcqResults || []).length} MCQs attempted &bull; {(currentSession.weakAreas || []).length} weak areas
              </p>
            </button>

            <button
              onClick={() => handleStageSelect('final_test')}
              className="p-5 rounded-xl studio-card hover:border-black/[0.14] dark:hover:border-white/[0.14] shadow-sm text-left space-y-2 cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-amber-500" />
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">6. Final Test</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentSession.finalTestResult ? `Scored ${currentSession.finalTestResult.percentage}%` : 'Timed 10-question mastery check'}
              </p>
            </button>
          </section>
        </div>
      ) : (
        /* 6-STEP FOCUS VIEW */
        <div className="space-y-6">
          <div className="min-h-[420px]">
            {activeStageId === 'notes' && (
              <SmartNotesStage
                context={topicContext}
                onAskTutor={handleAskTutor}
                isCompleted={currentSession.completedStages.includes('notes')}
                onToggleComplete={() => handleStageComplete('notes')}
                onNavigateStage={handleStageSelect}
                savedData={stageData.notes}
                onSaveData={(items) => updateStageData('notes', items)}
                savedChapterSequence={stageData.chapterSequence}
                onSaveChapterSequence={(seq) => updateStageData('chapterSequence', seq)}
                onDeepDiveSection={handleDeepDiveSection}
              />
            )}

            {activeStageId === 'core_aids' && renderCoreAids()}

            {activeStageId === 'mindmap_traps' && (
              <div className="space-y-6">
                <MindMapStage
                  context={topicContext}
                  onAskTutor={handleAskTutor}
                  isCompleted={currentSession.completedStages.includes('mindmap_traps')}
                  onToggleComplete={() => handleStageComplete('mindmap_traps')}
                  onNavigateStage={handleStageSelect}
                  savedData={stageData.mindMap}
                  onSaveData={(map) => updateStageData('mindMap', map)}
                />
                <TrapsAndApplicationsStage
                  context={topicContext}
                  onAskTutor={handleAskTutor}
                  isCompleted={currentSession.completedStages.includes('mindmap_traps')}
                  onToggleComplete={() => handleStageComplete('mindmap_traps')}
                  onNavigateStage={handleStageSelect}
                />
              </div>
            )}

            {activeStageId === 'flashcards_tutor' && (
              <div className="space-y-6">
                <FlashcardsStage
                  context={topicContext}
                  onAskTutor={handleAskTutor}
                  flashcardResults={currentSession.flashcardResults || []}
                  onUpdateResults={(results) =>
                    updateSession(prev => ({
                      ...prev,
                      flashcardResults: results,
                      flashcardPerformance: results,
                      weakAreas: identifyWeakAreasFromResults(prev.mcqResults || [], results)
                    }))
                  }
                  isCompleted={currentSession.completedStages.includes('flashcards_tutor')}
                  onToggleComplete={() => handleStageComplete('flashcards_tutor')}
                  onNavigateStage={handleStageSelect}
                />
                <TutorStage
                  context={topicContext}
                  messages={currentSession.tutorConversation}
                  onUpdateMessages={(msgs) => updateSession(prev => ({ ...prev, tutorConversation: msgs }))}
                  onAskTutor={handleAskTutor}
                  isCompleted={currentSession.completedStages.includes('flashcards_tutor')}
                  onToggleComplete={() => handleStageComplete('flashcards_tutor')}
                  onNavigateStage={handleStageSelect}
                  initialPrompt={initialTutorPrompt}
                  onClearExternalPrompt={() => setInitialTutorPrompt(undefined)}
                />
              </div>
            )}

            {activeStageId === 'mcqs_weak_areas' && (
              <div className="space-y-6">
                <PracticeMCQStage
                  context={topicContext}
                  questionBank={questionBank}
                  mcqResults={currentSession.mcqResults || []}
                  onUpdateResults={(results) =>
                    updateSession(prev => ({
                      ...prev,
                      mcqResults: results,
                      mcqPerformance: results,
                      weakAreas: identifyWeakAreasFromResults(results, prev.flashcardResults || [])
                    }))
                  }
                  onAskTutor={handleAskTutor}
                  isCompleted={currentSession.completedStages.includes('mcqs_weak_areas')}
                  onToggleComplete={() => handleStageComplete('mcqs_weak_areas')}
                  onNavigateStage={handleStageSelect}
                />
                <WeakAreaRepairStage
                  context={topicContext}
                  mcqResults={currentSession.mcqResults || []}
                  flashcardResults={currentSession.flashcardResults || []}
                  onAskTutor={handleAskTutor}
                  isCompleted={currentSession.completedStages.includes('mcqs_weak_areas')}
                  onToggleComplete={() => handleStageComplete('mcqs_weak_areas')}
                  onNavigateStage={handleStageSelect}
                />
              </div>
            )}

            {activeStageId === 'final_test' && (
              <FinalTestStage
                context={topicContext}
                questionBank={questionBank}
                finalTestResult={currentSession.finalTestResult}
                onCompleteTest={(result) => {
                  updateSession(prev => {
                    const completedStages: TopicMasteryStageId[] = prev.completedStages.includes('final_test')
                      ? prev.completedStages
                      : [...prev.completedStages, 'final_test' as TopicMasteryStageId];
                    const nextDraft: TopicMasterySession = {
                      ...prev,
                      finalTestResult: result,
                      status: 'completed',
                      completedStages,
                      completedAt: new Date().toISOString()
                    };
                    return {
                      ...nextDraft,
                      masteryScore: calculateTopicMasteryScore(nextDraft),
                      masteryStatus: computeTopicMasteryStatus(nextDraft)
                    };
                  });
                }}
                onAskTutor={handleAskTutor}
                onPracticeAgain={() => handlePracticeAgain(currentSession)}
                savedMistakes={savedMistakes}
                setSavedMistakes={setSavedMistakes}
              />
            )}
          </div>

          {/* Sticky Back & Save & Continue Footer */}
          <div className="sticky bottom-4 z-30 p-3.5 rounded-xl bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border border-slate-200/70 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              onClick={handleGoToPreviousStage}
              disabled={!prevStageId}
              className="w-full sm:w-auto px-4 py-2 rounded-lg studio-btn-secondary disabled:opacity-40 disabled:cursor-not-allowed text-slate-900 dark:text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back{prevStageDef ? `: ${prevStageDef.shortLabel}` : ''}</span>
            </button>

            <div className="text-center hidden md:block">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Step {currentStageIndex + 1} of {currentSubjectStages.length} &bull;{' '}
                <strong className="text-slate-900 dark:text-white">{currentStageDef?.label}</strong>
              </span>
            </div>

            {nextStageId ? (
              <button
                onClick={handleAdvanceToNextStage}
                className="w-full sm:w-auto px-5 py-2 rounded-lg studio-btn-primary font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Save &amp; Continue to {nextStageDef?.shortLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => setViewState('history')}
                className="w-full sm:w-auto px-5 py-2 rounded-lg clay-mint font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>View Session History</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Printable A5 / A4 Study Sheet Export Modal */}
      {isExportModalOpen && (
        <StudySheetExportModal
          session={currentSession}
          allSessions={userSessions}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}

      {/* Test Me on What I Just Read Micro-Quiz Modal */}
      {isReadingQuizOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-2xl max-h-[90vh] studio-card rounded-xl shadow-xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#22C997] dark:text-[#22C997]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Test Me on What I Just Read ({currentSession.subjectName})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReadingQuizOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar text-xs">
              {readingQuizItems.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-slate-500 dark:text-slate-400">
                    Enter the sub-heading and physical page range you just finished reading in <strong>{currentSession.chapterName}</strong>.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-7 space-y-1">
                      <label className="font-semibold text-slate-500 dark:text-slate-400">Sub-heading / Topic</label>
                      <input
                        type="text"
                        placeholder="e.g., Significant Figures"
                        value={readingSubheading}
                        onChange={(e) => setReadingSubheading(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-5 space-y-1">
                      <label className="font-semibold text-slate-500 dark:text-slate-400">Page Range</label>
                      <input
                        type="text"
                        placeholder="e.g., p. 4–7"
                        value={readingPageRange}
                        onChange={(e) => setReadingPageRange(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-500 dark:text-slate-400">Length:</span>
                      {[5, 10].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setReadingQuizCount(cnt)}
                          className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                            readingQuizCount === cnt
                              ? 'studio-btn-primary'
                              : 'studio-well text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-white/10'
                          }`}
                        >
                          {cnt} MCQs
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={readingQuizLoading || !readingSubheading.trim()}
                      onClick={async () => {
                        setReadingQuizLoading(true);
                        setReadingQuizError(null);
                        try {
                          const { aiFetch } = await import('../../lib/aiRequest');
                          const data = await aiFetch<{ questions?: any[] }>('/api/generate-quiz-simple', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              subject: currentSession.subjectName,
                              chapter: currentSession.chapterName,
                              topic: readingPageRange.trim()
                                ? `${readingSubheading.trim()} (${readingPageRange.trim()})`
                                : readingSubheading.trim(),
                              pageRange: readingPageRange.trim(),
                              difficultyMode: 'ADVANCED',
                              quantity: readingQuizCount
                            })
                          });
                          const qs = data.questions || [];
                          if (qs.length === 0) throw new Error('No questions returned. Try refining the topic.');
                          setReadingQuizItems(qs);
                          setReadingQuizAnswers({});
                          setReadingQuizSubmitted(false);
                        } catch (err: any) {
                          setReadingQuizError(err?.message || 'Failed to generate reading check.');
                        } finally {
                          setReadingQuizLoading(false);
                        }
                      }}
                      className="px-4 py-2 rounded-lg studio-btn-primary disabled:opacity-50 font-semibold cursor-pointer"
                    >
                      {readingQuizLoading ? 'Generating...' : 'Start Comprehension Check'}
                    </button>
                  </div>
                  {readingQuizError && (
                    <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-[#FF5A6E] border border-rose-200 dark:border-[#FF5A6E]/30">
                      {readingQuizError}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-white/10">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {readingSubheading} {readingPageRange ? `(${readingPageRange})` : ''}
                    </span>
                    {readingQuizSubmitted ? (
                      <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-[#22C997] dark:bg-[#22C997]/15 text-[#22C997] dark:text-[#22C997] font-bold">
                        Score:{' '}
                        {readingQuizItems.reduce((sum, q, i) => {
                          const cIdx = ['A', 'B', 'C', 'D'].indexOf(q.correctAnswer);
                          return sum + (readingQuizAnswers[i] === cIdx ? 1 : 0);
                        }, 0)}
                        /{readingQuizItems.length}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReadingQuizSubmitted(true)}
                        className="px-3.5 py-1.5 rounded-lg clay-mint font-semibold cursor-pointer"
                      >
                        Check Answers
                      </button>
                    )}
                  </div>

                  {readingQuizItems.map((q, idx) => {
                    const correctIdx = ['A', 'B', 'C', 'D'].indexOf(q.correctAnswer);
                    const picked = readingQuizAnswers[idx];
                    return (
                      <div key={idx} className="p-3.5 rounded-xl studio-well border border-slate-200/70 dark:border-white/10 space-y-2.5">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {idx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(q.options || []).map((opt, oIdx) => {
                            let cls =
                              picked === oIdx
                                ? 'bg-[#22C997]/10 dark:bg-[#22C997]/14 border-[#22C997] dark:border-[#22C997] text-[#22C997] dark:text-[#22C997] font-semibold'
                                : 'bg-white dark:bg-slate-800 border-slate-200/70 dark:border-white/10 text-slate-700 dark:text-slate-300';
                            if (readingQuizSubmitted) {
                              if (oIdx === correctIdx) cls = 'bg-emerald-50 dark:bg-[#22C997] dark:bg-[#22C997]/20 border-[#22C997] text-emerald-800 dark:text-emerald-200 font-semibold';
                              else if (picked === oIdx) cls = 'bg-rose-50 dark:bg-rose-500/20 border-[#FF5A6E] text-rose-800 dark:text-rose-200 font-semibold';
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={readingQuizSubmitted}
                                onClick={() => setReadingQuizAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                                className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${cls}`}
                              >
                                <strong>{String.fromCharCode(65 + oIdx)}.</strong> {opt}
                              </button>
                            );
                          })}
                        </div>
                        {readingQuizSubmitted && q.explanation && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-white/10">
                            <strong className="text-[#22C997] dark:text-[#22C997]">Reason:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Quick AI Tutor Modal */}
      {activeStageId !== 'flashcards_tutor' && (
        <>
          <div className="fixed bottom-20 lg:bottom-6 right-5 z-40">
            <button
              onClick={() => setIsAssistantOpen(true)}
              className="px-4 py-2.5 rounded-xl studio-btn-primary font-medium text-xs shadow-md inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span className="hidden sm:inline">Ask AI Tutor</span>
            </button>
          </div>

          {isAssistantOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs">
              <div className="w-full max-w-lg studio-card rounded-xl p-5 shadow-lg space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/10">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Ask AI Tutor</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{currentSession.topicName}</p>
                  </div>
                  <button
                    onClick={() => setIsAssistantOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  value={assistantQuestion}
                  onChange={e => setAssistantQuestion(e.target.value)}
                  placeholder={`Ask a question about ${currentSession.topicName}...`}
                  rows={3}
                  className="w-full p-3 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#22C997] dark:focus:border-[#22C997] resize-none"
                />

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setIsAssistantOpen(false)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (!assistantQuestion.trim()) return;
                      setIsAssistantOpen(false);
                      handleAskTutor(assistantQuestion.trim());
                      setAssistantQuestion('');
                    }}
                    disabled={!assistantQuestion.trim()}
                    className="px-4 py-2 rounded-lg studio-btn-primary disabled:opacity-40 font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TopicMasteryWorkspace;
