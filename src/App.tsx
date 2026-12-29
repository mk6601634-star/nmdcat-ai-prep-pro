import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { Sidebar, NAV_CATEGORIES } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { RightSidebar } from './components/RightSidebar';
import { QuickActionFAB } from './components/QuickActionFAB';
import { BottomMobileNav } from './components/BottomMobileNav';
import { ErrorBoundary } from './components/ErrorBoundary';

// Code-split heavy workspaces for lightning-fast initial load & snappy navigation
const Dashboard = lazy(() => import('./components/Dashboard').then(m => ({ default: m.Dashboard })));
const LearnWorkspace = lazy(() => import('./components/LearnWorkspace').then(m => ({ default: m.LearnWorkspace })));
const PracticeWorkspace = lazy(() => import('./components/PracticeWorkspace').then(m => ({ default: m.PracticeWorkspace })));
const ResourceWorkspace = lazy(() => import('./components/ResourceWorkspace').then(m => ({ default: m.ResourceWorkspace })));
const ReviewWorkspace = lazy(() => import('./components/ReviewWorkspace').then(m => ({ default: m.ReviewWorkspace })));
const InsightsWorkspace = lazy(() => import('./components/InsightsWorkspace').then(m => ({ default: m.InsightsWorkspace })));
const AIWorkspace = lazy(() => import('./components/AIWorkspace').then(m => ({ default: m.AIWorkspace })));
const SettingsWorkspace = lazy(() => import('./components/SettingsWorkspace').then(m => ({ default: m.SettingsWorkspace })));
const AdminPlatformSuite = lazy(() => import('./components/AdminPlatformSuite').then(m => ({ default: m.AdminPlatformSuite })));
const SimpleAiQuizGenerator = lazy(() => import('./components/SimpleAiQuizGenerator').then(m => ({ default: m.SimpleAiQuizGenerator })));
const PrismWorkspace = lazy(() => import('./components/prism/PrismWorkspace').then(m => ({ default: m.PrismWorkspace })));
const TopicMasteryWorkspace = lazy(() => import('./components/topicMastery/TopicMasteryWorkspace').then(m => ({ default: m.TopicMasteryWorkspace })));
const UniversalSearchModal = lazy(() => import('./components/UniversalSearchModal').then(m => ({ default: m.UniversalSearchModal })));

const WorkspaceLoadingSkeleton = () => (
  <div className="w-full space-y-5 animate-pulse py-2">
    <div className="h-24 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 flex items-center justify-between shadow-sm">
      <div className="space-y-2.5 w-1/2">
        <div className="h-3.5 bg-slate-200 dark:bg-slate-700 rounded w-1/3" />
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-2/3" />
      </div>
      <div className="h-9 w-24 bg-slate-200 dark:bg-slate-700 rounded-lg" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="h-36 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 space-y-3 shadow-sm">
          <div className="h-3.5 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
          <div className="h-16 bg-slate-100 dark:bg-slate-700/60 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);

import type { User } from './lib/firebase';

import {
  PMDC_SYLLABUS_TOPICS
} from './data/nmdcatData';
import {
  SyllabusTopic,
  MCQQuestion,
  ExamAttempt,
  SavedMistake,
  DailyTarget,
  SubjectType
} from './types';

import NMDCAT_CONFIG from './constants/nmdcatConfig';

import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  signInAnonymously,
  onAuthStateChanged
} from './lib/firebase';
import {
  saveUserProfile,
  getUserProfile,
  initializeUserTopics,
  subscribeToUserTopics,
  saveTopicStatusToFirestore,
  subscribeToSavedMistakes,
  saveMistakeToFirestore,
  removeMistakeFromFirestore,
  subscribeToExamAttempts,
  saveExamAttemptToFirestore,
  removeUndefinedFields,
  subscribeToDailyTargets,
  saveDailyTargetToFirestore,
  subscribeToPublishedMcqs
} from './lib/firestoreService';
import { usePresenceHeartbeat } from './hooks/usePresenceHeartbeat';
import { GlobalQuickActionsMenu } from './components/GlobalQuickActionsMenu';
import { ConstantsUnitsDrawer } from './components/ConstantsUnitsDrawer';
import { SnapBookPageButton } from './components/SnapBookPageButton';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('nmdcat_last_active_tab');
      if (saved && saved !== 'admin' && saved !== 'admin_suite') return saved;
    } catch {}
    return 'dashboard';
  });

  useEffect(() => {
    try {
      if (activeTab && activeTab !== 'admin' && activeTab !== 'admin_suite') {
        localStorage.setItem('nmdcat_last_active_tab', activeTab);
      }
    } catch {}
  }, [activeTab]);

  // Global cross-link listener for contextual 1-click actions
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.type) return;
      if (detail.type === 'ask_ai_tutor_prompt') {
        setActiveTab('ai_chat');
      } else if (detail.type === 'quiz_topic' || detail.type === 'open_traps_mode' || detail.type === 'open_saved_mcqs') {
        setActiveTab('simple_ai_quiz');
      } else if (detail.type === 'open_export_sheet' || detail.type === 'open_session_history') {
        setActiveTab('topic_mastery');
      }
    };
    window.addEventListener('nmdcat:action', handler);
    return () => window.removeEventListener('nmdcat:action', handler);
  }, []);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  // Activate heartbeat & session audit recording
  usePresenceHeartbeat(firebaseUser);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (usr) => {
      if (usr) {
        setFirebaseUser(usr);
        const profile = await getUserProfile(usr.uid);
        if (profile) {
          if (profile.userName) setUserName(profile.userName);
          if (profile.examDate) setExamDate(profile.examDate);
          if (typeof profile.targetScore === 'number') setTargetScore(profile.targetScore);
        }
      } else {
        setFirebaseUser(null);
        // Seamless anonymous fallback so that Firestore persistence is active immediately
        signInAnonymously(auth).catch((err) => {
          console.info('Anonymous authentication notice:', err?.message || err);
        });
      }
    });
    return () => unsubscribe();
  }, []);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('nmdcat_theme');
    return saved ? saved === 'dark' : false;
  });

  useEffect(() => {
    localStorage.setItem('nmdcat_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [isDarkMode]);

  const defaultUserName = 'NMDCAT Aspirant';
  const defaultExamDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString().slice(0, 10);

  const [userName, setUserName] = useState<string>(() => {
    const saved = localStorage.getItem('nmdcat_user_name');
    return saved || defaultUserName;
  });

  const [examDate, setExamDate] = useState<string>(() => {
    const saved = localStorage.getItem('nmdcat_exam_date');
    return saved || defaultExamDate;
  });

  const [targetScore, setTargetScore] = useState<number>(() => {
    const saved = localStorage.getItem('nmdcat_target_score');
    return saved ? parseInt(saved, 10) || NMDCAT_CONFIG.TOTAL_MCQS : NMDCAT_CONFIG.TOTAL_MCQS;
  });

  useEffect(() => {
    localStorage.setItem('nmdcat_user_name', userName);
    localStorage.setItem('nmdcat_exam_date', examDate);
    localStorage.setItem('nmdcat_target_score', String(targetScore));

    if (firebaseUser) {
      saveUserProfile(firebaseUser.uid, { userName, examDate, targetScore, email: firebaseUser.email || undefined });
    }
  }, [userName, examDate, targetScore, firebaseUser]);

  const targetExamDate = new Date(examDate + 'T00:00:00');
  const today = new Date();
  const diffTime = targetExamDate.getTime() - today.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const [topics, setTopics] = useState<SyllabusTopic[]>(() => {
    const saved = localStorage.getItem('nmdcat_topics');
    return saved ? JSON.parse(saved) : PMDC_SYLLABUS_TOPICS;
  });

  const initialTopicSeed = useRef<SyllabusTopic[]>(topics);
  const previousTopics = useRef<SyllabusTopic[]>([]);
  const isRemoteTopicsUpdate = useRef(false);

  useEffect(() => {
    if (previousTopics.current.length === 0) {
      previousTopics.current = topics;
    }
  }, [topics]);

  const [questionBank, setQuestionBank] = useState<MCQQuestion[]>(() => {
    try {
      const saved = localStorage.getItem('nmdcat_qbank');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Real-time synchronization of the 2,593+ published PMDC MCQs from Firestore
  useEffect(() => {
    const unsubQBank = subscribeToPublishedMcqs((remoteMcqs) => {
      if (remoteMcqs && remoteMcqs.length > 0) {
        setQuestionBank(remoteMcqs);
        try {
          localStorage.setItem('nmdcat_qbank', JSON.stringify(remoteMcqs));
          localStorage.setItem('nmdcat_qbank_count', String(remoteMcqs.length));
        } catch {}
      }
    });

    return () => {
      unsubQBank();
    };
  }, []);

  const [savedMistakes, setSavedMistakes] = useState<SavedMistake[]>(() => {
    const saved = localStorage.getItem('nmdcat_mistakes');
    return saved ? JSON.parse(saved) : [];
  });

  const [examHistory, setExamHistory] = useState<ExamAttempt[]>(() => {
    const saved = localStorage.getItem('nmdcat_exam_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [dailyTargets, setDailyTargets] = useState<DailyTarget[]>(() => {
    const saved = localStorage.getItem('nmdcat_daily_targets');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    if (!firebaseUser) return;

    initializeUserTopics(firebaseUser.uid, initialTopicSeed.current, PMDC_SYLLABUS_TOPICS).catch(() => {
      // initialization errors are logged inside firestoreService
    });

    const unsubTopics = subscribeToUserTopics(firebaseUser.uid, (remoteTopics) => {
      isRemoteTopicsUpdate.current = true;
      previousTopics.current = remoteTopics;
      setTopics(remoteTopics);
    });

    const unsubMistakes = subscribeToSavedMistakes(firebaseUser.uid, (remoteMistakes) => {
      setSavedMistakes(remoteMistakes);
    });

    const unsubAttempts = subscribeToExamAttempts(firebaseUser.uid, (remoteAttempts) => {
      setExamHistory(remoteAttempts);
    });

    const unsubTargets = subscribeToDailyTargets(firebaseUser.uid, (remoteTargets) => {
      setDailyTargets(remoteTargets);
    });

    return () => {
      unsubTopics();
      unsubMistakes();
      unsubAttempts();
      unsubTargets();
    };
  }, [firebaseUser]);

  const [drillSubject, setDrillSubject] = useState<SubjectType>('Biology');
  const [drillTopic, setDrillTopic] = useState<string | undefined>(undefined);

  useEffect(() => {
    localStorage.setItem('nmdcat_topics', JSON.stringify(topics));

    if (!firebaseUser) return;
    if (isRemoteTopicsUpdate.current) {
      isRemoteTopicsUpdate.current = false;
      return;
    }

    const previous = previousTopics.current;
    previousTopics.current = topics;

    if (!previous.length) {
      return;
    }

    topics.forEach((topic: SyllabusTopic) => {
      const matching = previous.find((prev: SyllabusTopic) => prev.id === topic.id);
      if (!matching || matching.status !== topic.status) {
        saveTopicStatusToFirestore(firebaseUser.uid, topic).catch(() => {
          console.warn('Topic persistence failed for topic', topic.id);
        });
      }
    });
  }, [topics, firebaseUser]);

  useEffect(() => {
    localStorage.setItem('nmdcat_mistakes', JSON.stringify(savedMistakes));
  }, [savedMistakes]);

  useEffect(() => {
    localStorage.setItem('nmdcat_exam_history', JSON.stringify(examHistory));
  }, [examHistory]);

  useEffect(() => {
    localStorage.setItem('nmdcat_daily_targets', JSON.stringify(dailyTargets));
  }, [dailyTargets]);

  // Authentication handlers with developer-friendly error reporting
  const handleSignInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const code = err?.code || err?.name || 'unknown_error';
      const message = err?.message || String(err);
      console.error(`[FirebaseAuth] Google sign-in failed (${code}):`, message, err);

      // Do not alert if user simply closed the popup window
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        console.info('[FirebaseAuth] Sign-in popup was closed by the user.');
        return;
      }

      if (code === 'auth/popup-blocked') {
        alert('Google sign-in popup was blocked by your browser. Please allow popups for localhost:3000 to sign in.');
        return;
      }

      if (code === 'auth/unauthorized-domain') {
        alert(`Google sign-in error: The domain "${window.location.hostname}" is not authorized in Firebase Console. Add it to Authorized Domains under Firebase Auth Settings.`);
        return;
      }

      alert(`Google sign-in failed (${code}): ${message}\n\nCheck browser console for full error details.`);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err: any) {
      console.error('Sign-out failed:', err);
      const code = err?.code || err?.name || 'unknown_error';
      const message = err?.message || String(err);
      alert(`Sign-out failed (${code}): ${message}\n\nCheck console for full error details.`);
    }
  };

  const handleSetExamHistory = (newHistory: ExamAttempt[] | ((prev: ExamAttempt[]) => ExamAttempt[])) => {
    setExamHistory((prev: ExamAttempt[]) => {
      const updated = typeof newHistory === 'function' ? newHistory(prev) : newHistory;
      if (firebaseUser && updated.length > 0) {
        saveExamAttemptToFirestore(firebaseUser.uid, removeUndefinedFields(updated[0]));
      }
      return updated;
    });
  };

  const handleSetSavedMistakes = (newMistakes: SavedMistake[] | ((prev: SavedMistake[]) => SavedMistake[])) => {
    setSavedMistakes((prev: SavedMistake[]) => {
      const updated = typeof newMistakes === 'function' ? newMistakes(prev) : newMistakes;
      if (firebaseUser) {
        const updatedIds = new Set(updated.map((m: SavedMistake) => m.questionId));
        prev.forEach((m: SavedMistake) => {
          if (m.questionId && !updatedIds.has(m.questionId)) {
            removeMistakeFromFirestore(firebaseUser.uid, m.questionId);
          }
        });
        updated.forEach((m: SavedMistake) => {
          const prevMatch = prev.find((p: SavedMistake) => p.questionId === m.questionId);
          if (!prevMatch || JSON.stringify(prevMatch) !== JSON.stringify(m)) {
            saveMistakeToFirestore(firebaseUser.uid, removeUndefinedFields(m));
          }
        });
      }
      return updated;
    });
  };

  const handleSetDailyTargets = (newTargets: DailyTarget[] | ((prev: DailyTarget[]) => DailyTarget[])) => {
    setDailyTargets((prev: DailyTarget[]) => {
      const updated = typeof newTargets === 'function' ? newTargets(prev) : newTargets;
      if (firebaseUser) {
        updated.forEach((t: DailyTarget) => saveDailyTargetToFirestore(firebaseUser.uid, t));
      }
      return updated;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev: boolean) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleApproveStagedMcq = (newMcq: MCQQuestion) => {
    setQuestionBank((prev: MCQQuestion[]) => [newMcq, ...prev]);
  };

  const getTabInfo = (tabId: string) => {
    for (const cat of NAV_CATEGORIES) {
      const found = cat.items.find(item => item.id === tabId);
      if (found) {
        return { category: cat.label, title: found.label };
      }
    }

    const fallbackMap: Record<string, { category: string; title: string }> = {
      home: { category: 'Workspace', title: 'Home' },
      dashboard: { category: 'Workspace', title: 'Home' },
      learn: { category: 'Study', title: 'Syllabus & Study Plan' },
      topic_mastery: { category: 'Study', title: 'Study' },
      practice: { category: 'Quiz & MCQ Bank', title: 'Practice & Mocks' },
      simple_ai_quiz: { category: 'Quiz & MCQ Bank', title: 'Quiz & MCQ Bank' },
      review: { category: 'Review', title: 'Mistake Book' },
      mistake_book: { category: 'Review', title: 'Mistake Book' },
      mistake_vault: { category: 'Review', title: 'Mistake Book' },
      progress: { category: 'More', title: 'Progress & Analytics' },
      ai: { category: 'AI', title: 'AI Tutor & PRISM' },
      prism: { category: 'AI', title: 'AI Tutor & PRISM' },
      resources: { category: 'More', title: 'Resources' },
      settings: { category: 'More', title: 'Settings' },
      quick_practice: { category: 'Quiz & MCQ Bank', title: 'Practice & Mocks' },
      mock: { category: 'Quiz & MCQ Bank', title: 'Mock Exams' },
      aitutor: { category: 'AI', title: 'AI Tutor & PRISM' },
      mistakes: { category: 'Review', title: 'Mistake Book' },
      flashcards: { category: 'More', title: 'Flashcards' },
      srs: { category: 'Review', title: 'SRS Review' }
    };

    return fallbackMap[tabId] || { category: 'Workspace', title: 'Home' };
  };

  const currentTabInfo = getTabInfo(activeTab);

  const isDashboard = ['dashboard', 'home', 'continue_learning', 'todays_plan', 'notifications'].includes(activeTab);
  const isStudyTopicMastery = activeTab === 'topic_mastery';
  const isLearnGroup = ['learn', 'book_tracker', 'sequential_practice', 'study_plan', 'learning_paths'].includes(activeTab);
  const isQuizGeneratorTab = activeTab === 'simple_ai_quiz';
  const isPracticeGroup = ['practice', 'quick_practice', 'custom_builder', 'mock_exams', 'past_papers', 'challenge_mode', 'mock'].includes(activeTab);
  const isResourceGroup = ['resources', 'notes', 'flashcards', 'formula_lib', 'reaction_lib', 'definitions', 'mind_maps', 'mnemonics', 'knowledge_graph', 'vault'].includes(activeTab);
  const isReviewGroup = ['review', 'mistake_book', 'mistake_vault', 'weak_topics', 'bookmarks', 'srs_review', 'incorrect_qs', 'revision_queue', 'mistakes', 'srs', 'adaptive'].includes(activeTab);
  const isInsightsGroup = ['progress', 'performance_dash', 'subject_analytics', 'achievements', 'study_streak', 'ai_insights', 'rewards', 'ecosystem', 'productivity'].includes(activeTab);
  const isAIGroup = ['ai', 'prism', 'ai_chat', 'ai_tutor', 'aitutor', 'ai_strategy', 'ai_recommendations', 'ai_question_gen', 'ai_study_planner', 'advanced_ai', 'studio'].includes(activeTab);
  const isSettingsGroup = ['settings', 'profile', 'downloads', 'offline_content', 'preferences', 'help', 'feedback', 'logout', 'content_pipeline'].includes(activeTab);

  if (activeTab === 'admin' || activeTab === 'admin_suite') {
    return (
      <Suspense fallback={<WorkspaceLoadingSkeleton />}>
        <AdminPlatformSuite
          onReturnToStudentApp={() => setActiveTab('dashboard')}
          currentUser={firebaseUser}
          userName={userName}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen font-sans transition-colors duration-200 flex flex-col studio-canvas relative overflow-x-hidden">
      {/* Global Living Colorful Aurora Mesh Backdrop (shines through frosted glass on EVERY page) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="aurora-orb-1 absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-violet-500/30 dark:bg-violet-600/30 blur-[110px]" />
        <div className="aurora-orb-2 absolute top-[12%] -right-24 w-[440px] h-[440px] rounded-full bg-cyan-400/28 dark:bg-cyan-500/26 blur-[110px]" />
        <div className="aurora-orb-3 absolute bottom-[-10%] left-[22%] w-[480px] h-[480px] rounded-full bg-rose-400/26 dark:bg-fuchsia-600/24 blur-[120px]" />
        <div className="aurora-orb-1 absolute bottom-[12%] right-[18%] w-[380px] h-[380px] rounded-full bg-amber-300/28 dark:bg-emerald-500/22 blur-[110px]" />
      </div>

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        daysRemaining={daysRemaining}
        userName={userName}
        examHistory={examHistory}
        savedMistakes={savedMistakes}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(prev => !prev)}
      />

      <div className={`relative z-10 flex-1 flex flex-col transition-all duration-200 ease-out ${
        isSidebarCollapsed ? 'lg:pl-[84px]' : 'lg:pl-[256px]'
      }`}>
        <TopBar
          onOpenSearch={() => setIsSearchOpen(true)}
          onToggleMobileMenu={() => setIsMobileOpen(prev => !prev)}
          activeTabTitle={currentTabInfo.title}
          activeTabCategory={currentTabInfo.category}
          userName={userName}
          userEmail={firebaseUser?.email ?? undefined}
          userPhotoUrl={firebaseUser?.photoURL || undefined}
          isFirebaseAuthenticated={!!firebaseUser}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onNavigateToTab={setActiveTab}
          isDarkMode={isDarkMode}
          onToggleTheme={() => setIsDarkMode(prev => !prev)}
          examHistory={examHistory}
          savedMistakes={savedMistakes}
          daysRemaining={daysRemaining}
        />

        <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <main className="w-full min-w-0 pb-24 lg:pb-12 page-enter">
            <ErrorBoundary fallbackTitle="Workspace temporary error" onReset={() => setActiveTab('dashboard')}>
              <Suspense fallback={<WorkspaceLoadingSkeleton />}>
              {isDashboard && (
                <Dashboard
                  topics={topics}
                  examHistory={examHistory}
                  savedMistakes={savedMistakes}
                  dailyTargets={dailyTargets}
                  setDailyTargets={handleSetDailyTargets}
                  setActiveTab={setActiveTab}
                  daysRemaining={daysRemaining}
                  userName={userName}
                  setUserName={setUserName}
                  examDate={examDate}
                  setExamDate={setExamDate}
                  targetScore={targetScore}
                  firebaseUser={firebaseUser}
                />
              )}

              {(isStudyTopicMastery || isLearnGroup) && (
                <div className="space-y-5">
                  <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl studio-well">
                    <button
                      onClick={() => setActiveTab('topic_mastery')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isStudyTopicMastery
                          ? 'clay-mint shadow-md'
                          : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
                      }`}
                    >
                      Topic Mastery
                    </button>
                    <button
                      onClick={() => setActiveTab('sequential_practice')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isLearnGroup
                          ? 'clay-lavender shadow-md'
                          : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
                      }`}
                    >
                      Syllabus &amp; Study Plan
                    </button>
                  </div>

                  {isStudyTopicMastery ? (
                    <TopicMasteryWorkspace
                      firebaseUser={firebaseUser}
                      topics={topics}
                      questionBank={questionBank}
                      savedMistakes={savedMistakes}
                      setSavedMistakes={handleSetSavedMistakes}
                      onSignIn={handleSignInGoogle}
                    />
                  ) : (
                    <LearnWorkspace
                      activeSubTab={activeTab}
                      onNavigateToTab={setActiveTab}
                      questionBank={questionBank}
                      topics={topics}
                      dailyTargets={dailyTargets}
                      setDailyTargets={handleSetDailyTargets}
                      daysRemaining={daysRemaining}
                      savedMistakes={savedMistakes}
                      examHistory={examHistory}
                      firebaseUser={firebaseUser}
                    />
                  )}
                </div>
              )}

              {(isQuizGeneratorTab || isPracticeGroup) && (
                <div className="space-y-5">
                  <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl studio-well overflow-x-auto max-w-full">
                    <button
                      onClick={() => setActiveTab('simple_ai_quiz')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        isQuizGeneratorTab
                          ? 'clay-pill-marigold shadow-md'
                          : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
                      }`}
                    >
                      AI Generator &amp; Saved MCQ Bank
                    </button>
                    <button
                      onClick={() => setActiveTab('practice')}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        isPracticeGroup
                          ? 'clay-lavender shadow-md'
                          : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
                      }`}
                    >
                      Practice &amp; Mocks
                    </button>
                  </div>

                  {isQuizGeneratorTab ? (
                    <SimpleAiQuizGenerator
                      questionBank={questionBank}
                      savedMistakes={savedMistakes}
                      setSavedMistakes={handleSetSavedMistakes}
                      firebaseUser={firebaseUser}
                      setExamHistory={handleSetExamHistory}
                      onSignIn={handleSignInGoogle}
                    />
                  ) : (
                    <PracticeWorkspace
                      activeSubTab={activeTab}
                      onNavigateToTab={setActiveTab}
                      questionBank={questionBank}
                      savedMistakes={savedMistakes}
                      setSavedMistakes={handleSetSavedMistakes}
                      examHistory={examHistory}
                      setExamHistory={handleSetExamHistory}
                      topics={topics}
                      drillSubject={drillSubject}
                      drillTopic={drillTopic}
                      setDailyTargets={handleSetDailyTargets}
                    />
                  )}
                </div>
              )}

              {isResourceGroup && (
                <ResourceWorkspace
                  activeSubTab={activeTab}
                  onNavigateToTab={setActiveTab}
                  firebaseUser={firebaseUser}
                  onSignInGoogle={handleSignInGoogle}
                  savedMistakes={savedMistakes}
                  setSavedMistakes={handleSetSavedMistakes}
                  setExamHistory={handleSetExamHistory}
                />
              )}

              {isReviewGroup && (
                <ReviewWorkspace
                  activeSubTab={activeTab}
                  onNavigateToTab={setActiveTab}
                  savedMistakes={savedMistakes}
                  setSavedMistakes={handleSetSavedMistakes}
                  questionBank={questionBank}
                  setDailyTargets={handleSetDailyTargets}
                  topics={topics}
                />
              )}

              {isInsightsGroup && (
                <InsightsWorkspace
                  activeSubTab={activeTab}
                  onNavigateToTab={setActiveTab}
                  examHistory={examHistory}
                  topics={topics}
                />
              )}

              {isAIGroup && (
                <AIWorkspace
                  activeSubTab={activeTab}
                  onNavigateToTab={setActiveTab}
                  onApproveStagedMcq={handleApproveStagedMcq}
                  topics={topics}
                  savedMistakes={savedMistakes}
                  setSavedMistakes={handleSetSavedMistakes}
                  examHistory={examHistory}
                  setExamHistory={handleSetExamHistory}
                  dailyTargets={dailyTargets}
                  setDailyTargets={handleSetDailyTargets}
                  daysRemaining={daysRemaining}
                  firebaseUser={firebaseUser}
                  onSignIn={handleSignInGoogle}
                />
              )}

              {isSettingsGroup && (
                <SettingsWorkspace
                  activeSubTab={activeTab}
                  onNavigateToTab={setActiveTab}
                  userName={userName}
                  setUserName={setUserName}
                  examDate={examDate}
                  setExamDate={setExamDate}
                  targetScore={targetScore}
                  setTargetScore={setTargetScore}
                  userEmail={firebaseUser?.email ?? undefined}
                  daysRemaining={daysRemaining}
                  isDarkMode={isDarkMode}
                  onToggleTheme={() => setIsDarkMode(prev => !prev)}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>
        </div>
      </div>

      <BottomMobileNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      {!isDashboard && !isAIGroup && <GlobalQuickActionsMenu onNavigateToTab={setActiveTab} />}
      <ConstantsUnitsDrawer headless />
      <SnapBookPageButton headless subject="NMDCAT" />

      {isSearchOpen && (
        <Suspense fallback={null}>
          <UniversalSearchModal
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            onSelectResult={(tabId) => setActiveTab(tabId)}
            topics={topics}
            savedMistakes={savedMistakes}
            firebaseUser={firebaseUser}
          />
        </Suspense>
      )}
    </div>
  );
}
