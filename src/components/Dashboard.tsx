import React, { useState, useEffect } from 'react';
import {
  SyllabusTopic,
  ExamAttempt,
  SavedMistake,
  DailyTarget,
  SubjectType
} from '../types';
import {
  Clock,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Circle,
  BookOpen,
  FileQuestion,
  Bot,
  Edit3,
  X,
  Save,
  RefreshCw,
  Play,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  Zap,
  Eye,
  BookMarked,
  Camera,
  FolderOpen,
  Atom,
  Target
} from 'lucide-react';
import { dispatchAppAction } from '../utils/appActions';
import type { User } from '../lib/firebase';
import {
  subscribeToUserTopicMasterySessions,
  subscribeToUserTextbookBookmarks,
  getWeeklyStudyMinutes
} from '../lib/firestoreService';
import { TopicMasterySession } from '../types/topicMastery';
import { TextbookBookmark } from '../types';
import { FORMULA_DATABASE, REACTION_DATABASE } from '../data/nmdcatData';
import { FormattedMathContent } from './FormattedMathContent';
import { PhysicalBookTracker } from './PhysicalBookTracker';
import { PomodoroTimerBar } from './PomodoroTimerBar';
import { generateAiPlanFromActualData } from '../utils/aiPlanner';
import NMDCAT_CONFIG from '../constants/nmdcatConfig';
import {
  calculateOverallAccuracy,
  calculateSubjectAnalytics
} from '../utils/analyticsCalculations';
import { getDueMistakes } from '../utils/srsScheduler';

export interface DashboardProps {
  topics: SyllabusTopic[];
  examHistory: ExamAttempt[];
  savedMistakes: SavedMistake[];
  dailyTargets: DailyTarget[];
  setDailyTargets: React.Dispatch<React.SetStateAction<DailyTarget[]>>;
  setActiveTab: (tab: string) => void;
  daysRemaining: number;
  userName?: string;
  setUserName?: (name: string) => void;
  examDate?: string;
  setExamDate?: (date: string) => void;
  targetScore?: number;
  firebaseUser?: User | null;
}

interface QuickRecallItem {
  id: string;
  kind: 'Formula' | 'Reaction' | 'Mnemonic';
  subject: string;
  prompt: string;
  answer: string;
  detail?: string;
}

export const Dashboard: React.FC<DashboardProps> = ({
  topics,
  examHistory,
  savedMistakes,
  dailyTargets,
  setDailyTargets,
  setActiveTab,
  daysRemaining,
  userName = 'NMDCAT Aspirant',
  setUserName,
  examDate = '2026-08-25',
  setExamDate,
  targetScore = NMDCAT_CONFIG.TOTAL_MCQS,
  firebaseUser
}) => {
  const [isEditingQuickProfile, setIsEditingQuickProfile] = useState(false);
  const [tempName, setTempName] = useState(userName);
  const [tempDate, setTempDate] = useState(examDate);
  const [masterySessions, setMasterySessions] = useState<TopicMasterySession[]>([]);
  const [textbookBookmarks, setTextbookBookmarks] = useState<TextbookBookmark[]>([]);
  const [weeklyStudyMinutes, setWeeklyStudyMinutes] = useState<number>(0);
  const [showWeeklySnapshot, setShowWeeklySnapshot] = useState<boolean>(true);
  const [omrBubbles, setOmrBubbles] = useState<Record<number, number>>({
    0: 1,
    1: 2,
    2: 0,
    3: 3,
    4: 1,
    5: 2
  });
  const [recallDeck, setRecallDeck] = useState<QuickRecallItem[]>([]);
  const [recallIndex, setRecallIndex] = useState(0);
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  // Subscribe to saved Topic Mastery sessions for the 60-Second Daily Recall Card
  useEffect(() => {
    try {
      const raw = localStorage.getItem('nmdcat_topic_mastery_sessions');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMasterySessions(parsed);
      }
    } catch {}

    if (!firebaseUser?.uid) return;
    const unsub = subscribeToUserTopicMasterySessions(firebaseUser.uid, (sessions) => {
      if (sessions && sessions.length > 0) {
        setMasterySessions(sessions);
      }
    });
    return () => unsub();
  }, [firebaseUser?.uid]);

  // Subscribe to physical textbook bookmarks & 7-day study minutes for Weekly Snapshot
  useEffect(() => {
    const unsubBooks = subscribeToUserTextbookBookmarks(firebaseUser?.uid, (items) => {
      setTextbookBookmarks(items || []);
    });
    getWeeklyStudyMinutes(firebaseUser?.uid)
      .then((mins) => setWeeklyStudyMinutes(mins))
      .catch(() => {});
    return () => unsubBooks();
  }, [firebaseUser?.uid]);

  const buildRecallDeck = (sessions: TopicMasterySession[]): QuickRecallItem[] => {
    const pool: QuickRecallItem[] = [];
    // Prioritize weak / needs_review / in_progress sessions first
    const ordered = [...sessions].sort((a, b) => (a.masteryScore || 0) - (b.masteryScore || 0));
    ordered.forEach((s) => {
      const subj = s.subjectName || s.subject || 'General';
      const sd = s.stageData || {};
      (sd.formulas || []).forEach((f: any, idx: number) => {
        if (f?.title && f?.formula) {
          pool.push({
            id: `sf_${s.id}_${idx}`,
            kind: 'Formula',
            subject: subj,
            prompt: f.title,
            answer: `$${f.formula}$`,
            detail: f.unitsAndDimensions || s.topicName
          });
        }
      });
      (sd.reactions || []).forEach((r: any, idx: number) => {
        if (r?.reactionName && r?.chemicalEquation) {
          pool.push({
            id: `sr_${s.id}_${idx}`,
            kind: 'Reaction',
            subject: subj,
            prompt: r.reactionName,
            answer: r.chemicalEquation,
            detail: r.conditions || s.topicName
          });
        }
      });
      (sd.mnemonics || []).forEach((m: any, idx: number) => {
        if (m?.mnemonic || m?.title) {
          pool.push({
            id: `sm_${s.id}_${idx}`,
            kind: 'Mnemonic',
            subject: subj,
            prompt: m.title || `${s.topicName} Memory Hook`,
            answer: m.mnemonic || m.title,
            detail: m.explanation || ''
          });
        }
      });
    });

    if (pool.length < 3) {
      FORMULA_DATABASE.slice(0, 8).forEach((f) => {
        pool.push({
          id: `db_f_${f.id}`,
          kind: 'Formula',
          subject: f.subject,
          prompt: f.title,
          answer: `$${f.formula}$`,
          detail: f.unitsAndDimensions
        });
      });
      REACTION_DATABASE.slice(0, 6).forEach((r) => {
        pool.push({
          id: `db_r_${r.id}`,
          kind: 'Reaction',
          subject: 'Chemistry',
          prompt: r.reactionName,
          answer: r.chemicalEquation,
          detail: r.conditions
        });
      });
    }

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  };

  useEffect(() => {
    setRecallDeck(buildRecallDeck(masterySessions));
    setRecallIndex(0);
    setRecallRevealed(false);
  }, [masterySessions.length]);

  const handleShuffleRecall = () => {
    setRecallDeck(buildRecallDeck(masterySessions));
    setRecallIndex(0);
    setRecallRevealed(false);
  };

  const handleNextRecall = () => {
    if (recallDeck.length === 0) return;
    setRecallIndex((prev) => (prev + 1) % recallDeck.length);
    setRecallRevealed(false);
  };

  const handlePrevRecall = () => {
    if (recallDeck.length === 0) return;
    setRecallIndex((prev) => (prev - 1 + recallDeck.length) % recallDeck.length);
    setRecallRevealed(false);
  };

  useEffect(() => {
    setTempName(userName);
    setTempDate(examDate);
  }, [userName, examDate]);

  useEffect(() => {
    if (dailyTargets.length === 0) {
      const freshPlan = generateAiPlanFromActualData(topics, savedMistakes, examHistory);
      setDailyTargets(freshPlan);
    }
  }, [topics.length, savedMistakes.length]);

  const handleSaveQuickProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (setUserName) setUserName(tempName.trim() || 'NMDCAT Aspirant');
    if (setExamDate) setExamDate(tempDate);
    setIsEditingQuickProfile(false);
  };

  const handleRefreshTasks = () => {
    const freshPlan = generateAiPlanFromActualData(topics, savedMistakes, examHistory);
    setDailyTargets(freshPlan);
  };

  const toggleStudyTask = (taskId: string) => {
    setDailyTargets(prev =>
      prev.map(t => (t.id === taskId ? { ...t, completed: !t.completed, autoCovered: false } : t))
    );
  };

  const rawFirst = userName.trim().split(/\s+/)[0] || userName;
  const firstName = rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1);
  const accuracyResult = calculateOverallAccuracy(examHistory);
  const subjectAnalytics = calculateSubjectAnalytics(examHistory);
  const unresolvedMistakes = savedMistakes.filter(m => !m.isResolved);
  const dueMistakes = getDueMistakes(savedMistakes);
  const visibleTasks = dailyTargets.slice(0, 3);
  const lastAttempt = examHistory[0];

  const subjects: { name: SubjectType; pct: number; solved: number }[] = (
    ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning'] as SubjectType[]
  ).map(name => ({
    name,
    pct: subjectAnalytics[name]?.accuracy || 0,
    solved: subjectAnalytics[name]?.solved || 0
  }));

  // Derive top weak topics from unresolved mistakes
  const weakTopicCounts = new Map<string, { subject: string; topic: string; count: number }>();
  unresolvedMistakes.forEach(m => {
    const subj = m.question?.subject || 'General';
    const topic = m.question?.topic || m.question?.chapter || 'General Concept';
    const key = `${subj}::${topic}`;
    const prev = weakTopicCounts.get(key);
    weakTopicCounts.set(key, { subject: subj, topic, count: (prev?.count || 0) + 1 });
  });
  const topWeakTopics = Array.from(weakTopicCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  // Error-type breakdown across unresolved mistakes
  const errorTagCounts = {
    'Concept Gap': 0,
    'Silly Error': 0,
    'Formula/Unit': 0,
    'Calc Error': 0
  };
  unresolvedMistakes.forEach((m) => {
    const p = m.errorPattern;
    if (p === 'Concept Gap' || p === 'Conceptual Gap') errorTagCounts['Concept Gap'] += 1;
    else if (p === 'Formula/Unit') errorTagCounts['Formula/Unit'] += 1;
    else if (p === 'Calc Error' || p === 'Calculation Mistake') errorTagCounts['Calc Error'] += 1;
    else if (p === 'Silly Error' || p === 'Misread Question' || p === 'Time Rush') errorTagCounts['Silly Error'] += 1;
    else errorTagCounts['Concept Gap'] += 1;
  });
  const activeRecallCard = recallDeck[recallIndex] || null;

  // Weekly Study Snapshot (Last 7 Days)
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklyMcqsSolved = examHistory
    .filter((a) => new Date(a.date || 0).getTime() >= sevenDaysAgoMs)
    .reduce((sum, a) => sum + (a.totalQuestions || 0), 0);
  const weeklySessionMins = masterySessions
    .filter((s) => new Date(s.updatedAt || 0).getTime() >= sevenDaysAgoMs)
    .reduce((sum, s) => sum + (s.timeSpentMinutes || 0), 0);
  const totalWeeklyMinutes = Math.max(weeklyStudyMinutes, weeklySessionMins);
  const weeklyPagesRead = textbookBookmarks.reduce((sum, b) => sum + (b.currentPage || 0), 0);
  const weeklyWeakTopicCounts = new Map<string, { label: string; count: number }>();
  unresolvedMistakes
    .filter((m) => new Date(m.dateAdded || 0).getTime() >= sevenDaysAgoMs)
    .forEach((m) => {
      const label = m.question?.topic || m.question?.chapter || m.question?.subject || 'General';
      const prev = weeklyWeakTopicCounts.get(label);
      weeklyWeakTopicCounts.set(label, { label, count: (prev?.count || 0) + 1 });
    });
  const weeklyTopWeak =
    Array.from(weeklyWeakTopicCounts.values()).sort((a, b) => b.count - a.count)[0]?.label ||
    topWeakTopics[0]?.topic ||
    'None yet';

  const getMasteryColor = (pct: number, solved: number) => {
    if (solved === 0) return 'bg-slate-300 dark:bg-slate-600';
    if (pct >= 80) return 'bg-[#059669] dark:bg-[#10B981]';
    if (pct >= 55) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const getMasteryTextClass = (pct: number, solved: number) => {
    if (solved === 0) return 'text-slate-400 dark:text-slate-500';
    if (pct >= 80) return 'text-[#059669] dark:text-[#10B981]';
    if (pct >= 55) return 'text-amber-600 dark:text-amber-300';
    return 'text-rose-600 dark:text-rose-400';
  };

  const renderSubjectArtwork = (name: SubjectType) => {
    switch (name) {
      case 'Biology':
        return (
          <svg viewBox="0 0 120 120" className="w-32 h-32 opacity-[0.16] pointer-events-none select-none" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M35 12 C75 30, 45 55, 85 75 C45 92, 75 108, 35 114" strokeLinecap="round" />
            <path d="M85 12 C45 30, 75 55, 35 75 C75 92, 45 108, 85 114" strokeLinecap="round" />
            <line x1="48" y1="26" x2="72" y2="26" strokeLinecap="round" />
            <line x1="46" y1="44" x2="74" y2="44" strokeLinecap="round" />
            <line x1="48" y1="62" x2="72" y2="62" strokeLinecap="round" />
            <line x1="46" y1="82" x2="74" y2="82" strokeLinecap="round" />
            <line x1="50" y1="100" x2="70" y2="100" strokeLinecap="round" />
          </svg>
        );
      case 'Chemistry':
        return (
          <svg viewBox="0 0 120 120" className="w-28 h-28 opacity-[0.17] pointer-events-none select-none" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polygon points="60,18 94,38 94,78 60,98 26,78 26,38" />
            <circle cx="60" cy="58" r="21" strokeDasharray="5 4" />
            <circle cx="60" cy="18" r="4" fill="currentColor" />
            <circle cx="94" cy="78" r="4" fill="currentColor" />
            <circle cx="26" cy="78" r="4" fill="currentColor" />
          </svg>
        );
      case 'Physics':
        return (
          <svg viewBox="0 0 120 120" className="w-28 h-28 opacity-[0.17] pointer-events-none select-none" fill="none" stroke="currentColor" strokeWidth="2">
            <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(28 60 60)" />
            <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(-28 60 60)" />
            <ellipse cx="60" cy="60" rx="44" ry="18" transform="rotate(90 60 60)" />
            <circle cx="60" cy="60" r="6" fill="currentColor" />
          </svg>
        );
      case 'English':
        return (
          <svg viewBox="0 0 120 120" className="w-28 h-28 opacity-[0.16] pointer-events-none select-none" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M96 18 C72 22, 46 46, 30 88 L22 104 L38 96 C78 80, 98 52, 96 18 Z" />
            <path d="M30 88 L88 26" strokeLinecap="round" />
            <path d="M46 98 H100" strokeLinecap="round" strokeDasharray="4 5" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 120 120" className="w-28 h-28 opacity-[0.16] pointer-events-none select-none" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="60,14 104,92 16,92" />
            <polygon points="60,36 86,82 34,82" />
            <line x1="60" y1="14" x2="60" y2="92" strokeDasharray="4 4" />
            <circle cx="60" cy="64" r="5" fill="currentColor" />
          </svg>
        );
    }
  };

  return (
    <div className="space-y-7">
      {/* Luxury Atelier Editorial Hero + Executive Glass OMR Card */}
      <div className="atelier-hero p-6 sm:p-8 lg:p-10">
        {/* Ambient Decorative Radial Spotlights & Subtle Architectural Lines */}
        <div className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-emerald-500/15 dark:bg-emerald-400/18 blur-3xl atelier-glow" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-amber-400/15 dark:bg-amber-300/12 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Editorial Fraunces Serif Headline + Live Metrics + Silk Pill CTAs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full studio-well text-xs font-semibold tabular-nums">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                <Clock className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#E2B35A]" strokeWidth={2} />
                <span className="text-[#0F1A17] dark:text-[#F2F6F4]">{daysRemaining} days</span>
                <span className="text-[#495954] dark:text-[#98AAA3]">until NMDCAT</span>
                <button
                  onClick={() => setIsEditingQuickProfile(true)}
                  className="ml-0.5 p-0.5 rounded-full text-[#7B8A84] hover:text-[#0F1A17] dark:hover:text-[#F2F6F4] cursor-pointer"
                  title="Edit name or exam date"
                >
                  <Edit3 className="w-3 h-3" strokeWidth={1.75} />
                </button>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C6933E]/12 border border-[#C6933E]/25 text-xs font-semibold text-[#8A611C] dark:text-[#E2B35A] tabular-nums">
                Target {targetScore}/{NMDCAT_CONFIG.TOTAL_MCQS} &middot; {accuracyResult.hasData ? `${accuracyResult.formattedAccuracy} accuracy` : 'Fresh start'}
              </span>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] text-[#14122B] dark:text-[#F5F7FF] leading-[1.06]">
                Welcome back,{' '}
                <span className="italic bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 dark:from-violet-300 dark:via-fuchsia-300 dark:to-cyan-300 bg-clip-text text-transparent">
                  {firstName}.
                </span>
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#495954] dark:text-[#98AAA3] max-w-xl leading-relaxed">
                Every white coat begins with deliberate mastery. Pick a chapter, sharpen your recall, and conquer the exam with calm precision.
              </p>
              {lastAttempt && (
                <p className="text-xs text-[#7B8A84] dark:text-[#98AAA3] tabular-nums pt-0.5 flex items-center gap-1.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C6933E]" />
                  Last session: <strong className="text-[#0F1A17] dark:text-[#F2F6F4]">{lastAttempt.title || lastAttempt.subject}</strong> &middot; {lastAttempt.score}/{lastAttempt.totalQuestions} ({Math.round((lastAttempt.score / Math.max(1, lastAttempt.totalQuestions)) * 100)}%)
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => setActiveTab('topic_mastery')}
                className="px-6 py-3 rounded-full clay-mint text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Target className="w-4 h-4" strokeWidth={2.1} />
                <span>Topic Mastery</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.1} />
              </button>
              <button
                onClick={() => setActiveTab('topic_mastery')}
                className="px-5 py-3 rounded-full clay-pill-marigold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Continue Session</span>
              </button>
              <button
                onClick={() => setActiveTab('simple_ai_quiz')}
                className="px-5 py-3 rounded-full studio-btn-secondary text-sm font-semibold cursor-pointer"
              >
                Quick Quiz
              </button>
            </div>
          </div>

          {/* Right: Executive Glass OMR Response Card */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-sm omr-card p-5 sm:p-6 lg:rotate-[1.5deg] hover:rotate-0 transition-transform duration-300 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F766E] dark:text-[#E2B35A]">
                    PMDC OMR Sheet
                  </p>
                  <p className="font-display text-sm font-semibold text-[#0F1A17] dark:text-[#F2F6F4]">
                    Interactive Bubble Check
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#0F766E] to-[#059669] text-white text-[11px] font-bold font-mono tabular-nums shadow-sm">
                  {Object.keys(omrBubbles).length}/6
                </span>
              </div>

              <div className="space-y-2.5">
                {[0, 1, 2, 3, 4, 5].map((rowIdx) => {
                  const selectedOpt = omrBubbles[rowIdx];
                  const isCoralRow = rowIdx === 1 || rowIdx === 4;
                  return (
                    <div key={rowIdx} className="flex items-center justify-between gap-2">
                      <span className="w-6 text-xs font-mono font-semibold tabular-nums text-[#7B8A84] dark:text-[#647770]">
                        0{rowIdx + 1}
                      </span>
                      <div className="flex items-center gap-2.5 flex-1 justify-end">
                        {['A', 'B', 'C', 'D'].map((letter, optIdx) => {
                          const isFilled = selectedOpt === optIdx;
                          return (
                            <button
                              key={letter}
                              type="button"
                              onClick={() =>
                                setOmrBubbles((prev) => ({ ...prev, [rowIdx]: optIdx }))
                              }
                              className={`w-9 h-9 omr-bubble text-xs font-bold flex items-center justify-center cursor-pointer ${
                                isFilled
                                  ? isCoralRow
                                    ? 'omr-bubble-coral'
                                    : 'omr-bubble-jade'
                                  : ''
                              }`}
                              aria-label={`Question ${rowIdx + 1} Option ${letter}`}
                            >
                              {letter}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bespoke 5-Subject Jewel Silk Bento Grid with Custom Scientific SVG Artwork */}
      <div className="space-y-3.5">
        <div className="flex items-end justify-between">
          <div>
            <p className="studio-eyebrow">Pick Your Discipline</p>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F1A17] dark:text-[#F2F6F4] mt-0.5">
              5 NMDCAT Subjects
            </h3>
          </div>
          <button
            onClick={() => setActiveTab('topic_mastery')}
            className="text-xs font-semibold text-[#0F766E] dark:text-[#34D399] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Open full syllabus</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {([
            {
              name: 'Biology' as SubjectType,
              subtitle: 'Cell biology, genetics & human physiology',
              gradient: 'linear-gradient(135deg, #059669 0%, #10B981 48%, #06B6D4 100%)',
              orbColor: 'rgba(167, 243, 208, 0.45)',
              span: 'md:col-span-2 lg:col-span-2',
              weight: '45% Weight'
            },
            {
              name: 'Chemistry' as SubjectType,
              subtitle: 'Organic, physical & inorganic equilibria',
              gradient: 'linear-gradient(135deg, #F59E0B 0%, #F97316 55%, #EC4899 100%)',
              orbColor: 'rgba(254, 240, 138, 0.45)',
              span: 'lg:col-span-1',
              weight: '25% Weight'
            },
            {
              name: 'Physics' as SubjectType,
              subtitle: 'Laws, derivations & fast numericals',
              gradient: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 55%, #06B6D4 100%)',
              orbColor: 'rgba(103, 232, 249, 0.45)',
              span: 'lg:col-span-1',
              weight: '20% Weight'
            },
            {
              name: 'English' as SubjectType,
              subtitle: 'Grammar precision, syntax & vocabulary',
              gradient: 'linear-gradient(135deg, #E11D48 0%, #EC4899 55%, #F97316 100%)',
              orbColor: 'rgba(253, 164, 175, 0.45)',
              span: 'lg:col-span-2',
              weight: '5% Weight'
            },
            {
              name: 'Logical Reasoning' as SubjectType,
              subtitle: 'Deductive patterns, series & critical logic',
              gradient: 'linear-gradient(135deg, #7C3AED 0%, #9333EA 52%, #EC4899 100%)',
              orbColor: 'rgba(216, 180, 254, 0.48)',
              span: 'lg:col-span-2',
              weight: '5% Weight'
            }
          ]).map((tile) => {
            const stat = subjects.find((s) => s.name === tile.name);
            const pct = stat?.pct || 0;
            const solved = stat?.solved || 0;
            const radius = 19;
            const circumference = 2 * Math.PI * radius;
            const strokeOffset = circumference - ((solved > 0 ? Math.max(8, pct) : 8) / 100) * circumference;

            return (
              <button
                key={tile.name}
                type="button"
                onClick={() => {
                  dispatchAppAction('open_topic_mastery_subject', { subject: tile.name });
                  setActiveTab('topic_mastery');
                }}
                style={{ background: tile.gradient }}
                className={`${tile.span} jewel-card clay-block group p-5 sm:p-6 text-left flex flex-col justify-between gap-5 min-h-[158px] cursor-pointer text-white`}
              >
                {/* Luminous Corner Orb */}
                <div
                  className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full blur-2xl transition-transform duration-500 group-hover:scale-125"
                  style={{ backgroundColor: tile.orbColor }}
                />

                {/* Bespoke Translucent Vector Artwork */}
                <div className="pointer-events-none absolute right-2 bottom-1 text-white transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-3">
                  {renderSubjectArtwork(tile.name)}
                </div>

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-bold uppercase tracking-widest mb-2.5">
                      {tile.weight}
                    </span>
                    <h4 className="font-display text-2xl font-semibold tracking-tight leading-tight">
                      {tile.name}
                    </h4>
                    <p className="jewel-muted text-xs font-medium mt-1 max-w-[260px] leading-relaxed">
                      {tile.subtitle}
                    </p>
                  </div>

                  {/* SVG Radial Progress Ring */}
                  <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                      <circle
                        cx="24"
                        cy="24"
                        r={radius}
                        stroke="rgba(255,255,255,0.20)"
                        strokeWidth="3.2"
                        fill="none"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r={radius}
                        stroke="#F6E2B3"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeOffset}
                      />
                    </svg>
                    <span className="absolute text-[10.5px] font-mono font-bold tabular-nums">
                      {solved > 0 ? `${pct}%` : 'Go'}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/15 text-[11px] font-semibold tabular-nums">
                  <span className="jewel-muted">
                    {solved > 0 ? `${solved} MCQs mastered` : '1-click Topic Mastery'}
                  </span>
                  <span className="inline-flex items-center gap-1 transition-transform duration-200 group-hover:translate-x-1">
                    <span>Launch</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Organized Tools Bento Row: Focus Timer + Quick Actions + Weekly Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4">
          <PomodoroTimerBar firebaseUser={firebaseUser} variant="card" />
        </div>

        {/* Middle: Quick Actions */}
        <div className="lg:col-span-4 studio-card p-5 flex flex-col justify-between gap-4">
          <div>
            <p className="studio-eyebrow">Quick Actions</p>
            <h3 className="font-display text-lg font-semibold text-[#0F1A17] dark:text-[#F2F6F4] mt-0.5">
              Daily Study Shortcuts
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { label: 'Topic Mastery', icon: Target, featured: true, onClick: () => setActiveTab('topic_mastery') },
              { label: 'Log Page', icon: BookMarked, featured: false, onClick: () => setActiveTab('book_tracker') },
              { label: 'Snap Doubt', icon: Camera, featured: false, onClick: () => dispatchAppAction('open_snap_doubt') },
              { label: 'Saved MCQs', icon: FolderOpen, featured: false, onClick: () => dispatchAppAction('open_saved_mcqs') },
              { label: 'Mistakes', icon: AlertTriangle, featured: false, onClick: () => setActiveTab('mistake_book') },
              { label: 'Constants', icon: Atom, featured: false, onClick: () => dispatchAppAction('open_constants') }
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={act.onClick}
                  className={`p-2.5 rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 min-h-[68px] transition-all active:scale-[0.97] cursor-pointer ${
                    act.featured
                      ? 'clay-mint font-bold'
                      : 'studio-well hover:border-[#0F766E]/35 dark:hover:border-[#34D399]/35'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${act.featured ? 'text-white' : 'text-[#0F766E] dark:text-[#E2B35A]'}`}
                    strokeWidth={1.85}
                  />
                  <span className={`text-[11px] leading-tight ${act.featured ? 'font-bold text-white' : 'font-semibold text-[#0F1A17] dark:text-[#F2F6F4]'}`}>
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Weekly Snapshot 2x2 Stat Grid */}
        <div className="lg:col-span-4 studio-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="studio-eyebrow">Weekly Snapshot</p>
              <h3 className="font-display text-lg font-semibold text-[#0F1A17] dark:text-[#F2F6F4] mt-0.5">
                Last 7 Days
              </h3>
            </div>
            <CalendarDays className="w-4 h-4 text-[#0F766E] dark:text-[#E2B35A]" strokeWidth={1.75} />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3.5 rounded-2xl studio-well flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#76729A] dark:text-[#98A6D4]">Pages Read</p>
                <p className="font-display text-xl font-bold text-[#14122B] dark:text-[#F5F7FF] mt-0.5 tabular-nums">{weeklyPagesRead}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="p-3.5 rounded-2xl studio-well flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#76729A] dark:text-[#98A6D4]">Study Time</p>
                <p className="font-display text-xl font-bold text-[#14122B] dark:text-[#F5F7FF] mt-0.5 tabular-nums">
                  {totalWeeklyMinutes >= 60
                    ? `${Math.floor(totalWeeklyMinutes / 60)}h ${totalWeeklyMinutes % 60}m`
                    : `${totalWeeklyMinutes}m`}
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="p-3.5 rounded-2xl studio-well flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-[#76729A] dark:text-[#98A6D4]">MCQs Solved</p>
                <p className="font-display text-xl font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 bg-clip-text text-transparent mt-0.5 tabular-nums">{weeklyMcqsSolved}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="p-3.5 rounded-2xl studio-well flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#76729A] dark:text-[#98A6D4]">Top Weak</p>
                <p className="text-xs font-bold text-rose-500 dark:text-rose-400 mt-1.5 truncate" title={weeklyTopWeak}>
                  {weeklyTopWeak}
                </p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Profile / Date Editor Modal */}
      {isEditingQuickProfile && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveQuickProfile}
            className="w-full max-w-md studio-card rounded-xl shadow-lg p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Update Study Goal</h3>
              <button
                type="button"
                onClick={() => setIsEditingQuickProfile(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">Your Name</label>
                <input
                  type="text"
                  value={tempName}
                  onChange={e => setTempName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#059669] dark:focus:border-[#10B981]"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-500 dark:text-slate-400 mb-1">Target Exam Date</label>
                <input
                  type="date"
                  value={tempDate}
                  onChange={e => setTempDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-[#059669] dark:focus:border-[#10B981]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingQuickProfile(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg studio-btn-primary text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Physical Textbook Page-Number Bookmark & Daily Reading Target */}
      <PhysicalBookTracker
        firebaseUser={firebaseUser}
        daysRemaining={daysRemaining}
        compact
        onOpenFullTracker={() => setActiveTab('book_tracker')}
      />

      {/* Anki-Style Spaced Repetition Queue Card */}
      <div className="studio-card rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#059669] dark:text-[#10B981]">
              Spaced Repetition (1d &rarr; 3d &rarr; 7d &rarr; 14d)
            </span>
            {dueMistakes.length > 0 && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                {dueMistakes.length} due
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {dueMistakes.length > 0
              ? `Due for Review Today: ${dueMistakes.length} ${dueMistakes.length === 1 ? 'mistake' : 'mistakes'}`
              : 'All caught up on spaced repetition today'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {dueMistakes.length > 0
              ? 'Review overdue mistakes now to push them to the next interval.'
              : 'Every logged mistake is scheduled ahead. Great retention momentum!'}
          </p>
        </div>

        <button
          onClick={() => setActiveTab('mistake_book')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
            dueMistakes.length > 0
              ? 'studio-btn-primary'
              : 'studio-btn-secondary text-slate-900 dark:text-white'
          }`}
        >
          <span>{dueMistakes.length > 0 ? 'Review Due Now' : 'Open Mistake Book'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick 60-Second Daily Recall Card (Swipeable / Clickable Active Recall) */}
      {activeRecallCard && (
        <div
          onTouchStart={(e) => setTouchStartX(e.changedTouches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
            setTouchStartX(null);
            if (Math.abs(delta) > 40) {
              if (delta < 0) handleNextRecall();
              else handlePrevRecall();
            }
          }}
          className="studio-card rounded-xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
                60-Second Daily Recall ({recallIndex + 1}/{recallDeck.length})
              </h3>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#059669]/10 dark:bg-[#10B981]/12 text-[#059669] dark:text-[#10B981]">
                {activeRecallCard.subject} &bull; {activeRecallCard.kind}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevRecall}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Previous recall card"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextRecall}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                aria-label="Next recall card"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleShuffleRecall}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title="Shuffle 3 new recall cards"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRecallRevealed((prev) => !prev)}
            className="w-full text-left p-4 rounded-xl studio-well border border-slate-200/70 dark:border-white/10 hover:border-black/[0.14] dark:hover:border-white/[0.14] transition-colors cursor-pointer space-y-2"
          >
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {activeRecallCard.prompt}
            </p>
            {recallRevealed ? (
              <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                <div className="text-sm font-mono font-semibold text-[#059669] dark:text-[#10B981]">
                  <FormattedMathContent content={activeRecallCard.answer} />
                </div>
                {activeRecallCard.detail && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{activeRecallCard.detail}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#059669] dark:text-[#10B981] font-medium inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                <span>Tap to reveal answer &bull; Swipe for next</span>
              </p>
            )}
          </button>
        </div>
      )}

      {/* Main 2-Column Academic Grid: Today's 3 Tasks + Weak Topics Shortcut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Tasks (Max 3) */}
        <div className="lg:col-span-7 studio-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="tracking-[-0.025em] text-base font-semibold text-slate-900 dark:text-white">Today&apos;s Focus</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Keep it manageable — 3 high-impact tasks</p>
            </div>
            <button
              onClick={handleRefreshTasks}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Refresh daily plan"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {visibleTasks.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">No tasks scheduled for today yet.</p>
              <button
                onClick={handleRefreshTasks}
                className="px-4 py-2 rounded-lg studio-btn-primary text-xs font-medium cursor-pointer"
              >
                Generate 3 Daily Tasks
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleTasks.map(task => (
                <button
                  key={task.id}
                  onClick={() => toggleStudyTask(task.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                    task.completed
                      ? 'studio-well border-slate-200/70 dark:border-white/10/60'
                      : 'bg-white dark:bg-slate-800 border-slate-200/70 dark:border-white/10 hover:border-black/[0.14] dark:hover:border-white/[0.14]'
                  }`}
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#10B981] mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${task.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                      {task.title}
                    </p>
                    {task.subject && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">{task.subject}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Compact Weak Topics & Mistake Book Shortcut */}
        <div className="lg:col-span-5 studio-card rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <h3 className="tracking-[-0.025em] text-base font-semibold text-slate-900 dark:text-white">Weak Topics</h3>
              </div>
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
                {unresolvedMistakes.length} open
              </span>
            </div>

            {unresolvedMistakes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {([
                  { label: 'Concept Gap', count: errorTagCounts['Concept Gap'], cls: 'bg-[#059669]/10 dark:bg-[#10B981]/12 text-[#059669] dark:text-[#10B981]' },
                  { label: 'Silly Error', count: errorTagCounts['Silly Error'], cls: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300' },
                  { label: 'Formula/Unit', count: errorTagCounts['Formula/Unit'], cls: 'bg-emerald-50 dark:bg-[#059669] dark:bg-[#10B981]/15 text-[#059669] dark:text-[#10B981]' },
                  { label: 'Calc Error', count: errorTagCounts['Calc Error'], cls: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300' }
                ] as const).map((pill) => (
                  <span
                    key={pill.label}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${pill.cls}`}
                  >
                    {pill.label}: {pill.count}
                  </span>
                ))}
              </div>
            )}

            {topWeakTopics.length === 0 ? (
              <div className="py-6 text-center space-y-2.5">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No unresolved mistakes logged yet. Your review queue is clear.
                </p>
                <button
                  onClick={() => setActiveTab('simple_ai_quiz')}
                  className="px-3.5 py-2 rounded-lg studio-btn-secondary text-slate-900 dark:text-white text-xs font-medium cursor-pointer"
                >
                  Start a Practice Quiz
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {topWeakTopics.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.topic}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.subject}</p>
                    </div>
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                      {item.count} missed
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setActiveTab('review')}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-200/70 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Open Mistake Book</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Subject Mastery Strip (Thin Progress Bars + Semantic States) */}
      <div className="studio-card rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="tracking-[-0.025em] text-base font-semibold text-slate-900 dark:text-white">Subject Mastery</h3>
          <button
            onClick={() => setActiveTab('progress')}
            className="text-xs font-medium text-[#059669] dark:text-[#10B981] hover:underline cursor-pointer"
          >
            View analytics
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {subjects.map(sub => (
            <button
              key={sub.name}
              onClick={() => setActiveTab('topic_mastery')}
              className="text-left p-3.5 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 hover:border-black/[0.14] dark:hover:border-white/[0.14] transition-colors space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">{sub.name}</span>
                <span className={`text-xs font-semibold ${getMasteryTextClass(sub.pct, sub.solved)}`}>
                  {sub.solved > 0 ? `${sub.pct}%` : '—'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getMasteryColor(sub.pct, sub.solved)}`}
                  style={{ width: `${sub.solved > 0 ? Math.max(4, sub.pct) : 0}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {sub.solved > 0 ? `${sub.solved} questions solved` : 'Not practiced yet'}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Quiet Quick Jump Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => setActiveTab('topic_mastery')}
          className="p-4 rounded-xl studio-card hover:border-black/[0.14] dark:hover:border-white/[0.14] shadow-sm text-left flex items-center gap-3 transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-[#059669]/10 dark:bg-[#10B981]/12 text-[#059669] dark:text-[#10B981] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Study a Topic</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Notes, formulas, mind map &amp; drills</p>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('simple_ai_quiz')}
          className="p-4 rounded-xl studio-card hover:border-black/[0.14] dark:hover:border-white/[0.14] shadow-sm text-left flex items-center gap-3 transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-[#059669]/10 dark:bg-[#10B981]/12 text-[#059669] dark:text-[#10B981] flex items-center justify-center shrink-0">
            <FileQuestion className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Quiz &amp; MCQ Bank</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">AI generator, saved bank &amp; mocks</p>
          </div>
        </button>

        <button
          onClick={() => setActiveTab('ai')}
          className="p-4 rounded-xl studio-card hover:border-black/[0.14] dark:hover:border-white/[0.14] shadow-sm text-left flex items-center gap-3 transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-lg bg-[#059669]/10 dark:bg-[#10B981]/12 text-[#059669] dark:text-[#10B981] flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">AI Tutor &amp; PRISM</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Doubt resolution &amp; source synthesis</p>
          </div>
        </button>
      </div>
    </div>
  );
};
