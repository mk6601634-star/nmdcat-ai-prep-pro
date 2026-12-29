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

  return (
    <div className="space-y-6">
      {/* Interactive Tactile Editorial Hero + Tilted 3D OMR Bubble-Sheet Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-1">
        {/* Left: Bold Editorial Headline + Live Stats + Marigold Tactile CTA */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full studio-card text-xs font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#FF5A6E]" strokeWidth={2} />
              <span className="text-[#141416] dark:text-[#F5F2EB]">{daysRemaining} days</span>
              <span className="text-[#5A5854] dark:text-[#9A968E]">until NMDCAT</span>
              <button
                onClick={() => setIsEditingQuickProfile(true)}
                className="ml-0.5 p-0.5 rounded-full text-[#5A5854] dark:text-[#9A968E] hover:text-[#141416] dark:hover:text-[#F5F2EB] cursor-pointer"
                title="Edit name or exam date"
              >
                <Edit3 className="w-3 h-3" strokeWidth={1.75} />
              </button>
            </span>
            <span className="text-xs font-semibold text-[#5A5854] dark:text-[#9A968E] tabular-nums">
              Target {targetScore}/{NMDCAT_CONFIG.TOTAL_MCQS} &middot; {accuracyResult.hasData ? `${accuracyResult.formattedAccuracy} accuracy` : 'Fresh start'}
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-[#141416] dark:text-[#F5F2EB] leading-[1.06]">
              Welcome back, {firstName}.
            </h2>
            <p className="text-base sm:text-lg font-medium text-[#5A5854] dark:text-[#9A968E]">
              White coat starts with one bubble.
            </p>
            {lastAttempt && (
              <p className="text-xs sm:text-sm text-[#5A5854] dark:text-[#9A968E] tabular-nums pt-0.5">
                Last session: <strong className="text-[#141416] dark:text-[#F5F2EB]">{lastAttempt.title || lastAttempt.subject}</strong> &middot; {lastAttempt.score}/{lastAttempt.totalQuestions} ({Math.round((lastAttempt.score / Math.max(1, lastAttempt.totalQuestions)) * 100)}%)
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => setActiveTab('topic_mastery')}
              className="px-6 py-3 rounded-full clay-mint text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <Target className="w-4 h-4" strokeWidth={2.25} />
              <span>Topic Mastery</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2.25} />
            </button>
            <button
              onClick={() => setActiveTab('topic_mastery')}
              className="px-5 py-3 rounded-full clay-pill-marigold text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Continue Last Session</span>
            </button>
            <button
              onClick={() => setActiveTab('simple_ai_quiz')}
              className="px-5 py-3 rounded-full studio-btn-secondary text-sm font-semibold cursor-pointer"
            >
              Quick Quiz
            </button>
          </div>
        </div>

        {/* Right: Interactive 3D OMR Bubble-Sheet Card (Slightly Tilted) */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="w-full max-w-sm omr-card p-5 sm:p-6 rotate-[2deg] hover:rotate-0 transition-transform duration-300 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5A5854] dark:text-[#9A968E]">
                  PMDC OMR Response Sheet
                </p>
                <p className="font-display text-sm font-bold text-[#141416] dark:text-[#F5F2EB]">
                  Tap any bubble to shade
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#22C997] text-[#141416] text-[11px] font-extrabold tabular-nums">
                {Object.keys(omrBubbles).length}/6
              </span>
            </div>

            <div className="space-y-2.5">
              {[0, 1, 2, 3, 4, 5].map((rowIdx) => {
                const selectedOpt = omrBubbles[rowIdx];
                const isCoralRow = rowIdx === 1 || rowIdx === 4;
                return (
                  <div key={rowIdx} className="flex items-center justify-between gap-2">
                    <span className="w-6 text-xs font-bold tabular-nums text-[#5A5854] dark:text-[#9A968E]">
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
                            className={`w-9 h-9 omr-bubble text-xs font-extrabold flex items-center justify-center cursor-pointer ${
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

      {/* Iconic 5-Subject "Pick Your Battle" 3D Clay Bento Grid */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="studio-eyebrow">Pick Your Battle</p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#141416] dark:text-[#F5F2EB]">
              5 NMDCAT Subjects
            </h3>
          </div>
          <button
            onClick={() => setActiveTab('topic_mastery')}
            className="text-xs font-bold text-[#141416] dark:text-[#F5F2EB] hover:underline cursor-pointer"
          >
            Browse full syllabus &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {([
            {
              name: 'Biology' as SubjectType,
              subtitle: 'Cells, genetics, human physiology',
              bg: '#22C997',
              span: 'md:col-span-2 lg:col-span-2',
              weight: '45% Weight'
            },
            {
              name: 'Chemistry' as SubjectType,
              subtitle: 'Organic, physical, inorganic',
              bg: '#FFB703',
              span: 'lg:col-span-1',
              weight: '25% Weight'
            },
            {
              name: 'Physics' as SubjectType,
              subtitle: 'Concepts and numericals',
              bg: '#FF5A6E',
              span: 'lg:col-span-1',
              weight: '20% Weight'
            },
            {
              name: 'English' as SubjectType,
              subtitle: 'Grammar and vocabulary',
              bg: '#FFF8E7',
              span: 'lg:col-span-2',
              weight: '5% Weight'
            },
            {
              name: 'Logical Reasoning' as SubjectType,
              subtitle: 'Patterns and logic',
              bg: '#BCA7FF',
              span: 'lg:col-span-2',
              weight: '5% Weight'
            }
          ]).map((tile) => {
            const stat = subjects.find((s) => s.name === tile.name);
            const pct = stat?.pct || 0;
            const solved = stat?.solved || 0;
            return (
              <button
                key={tile.name}
                type="button"
                onClick={() => {
                  dispatchAppAction('open_topic_mastery_subject', { subject: tile.name });
                  setActiveTab('topic_mastery');
                }}
                style={{ backgroundColor: tile.bg }}
                className={`${tile.span} clay-block p-5 sm:p-6 text-left flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer text-[#141416]`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-black/10 text-[#141416] text-[10px] font-bold uppercase tracking-wider mb-2">
                      {tile.weight}
                    </span>
                    <h4 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#141416] leading-tight">
                      {tile.name}
                    </h4>
                    <p className="text-xs font-medium text-[#141416]/75 mt-1">
                      {tile.subtitle}
                    </p>
                  </div>
                  <span className="font-display text-2xl font-extrabold tabular-nums text-[#141416]">
                    {solved > 0 ? `${pct}%` : 'Start'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-black/12 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#141416] transition-all"
                      style={{ width: `${solved > 0 ? Math.max(8, pct) : 8}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#141416]/80 tabular-nums">
                    <span>{solved > 0 ? `${solved} MCQs solved` : '1-click Topic Mastery'}</span>
                    <span>Launch &rarr;</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Organized Tools Bento Row: Compact Focus Timer + Quick Actions + Weekly Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4">
          <PomodoroTimerBar firebaseUser={firebaseUser} variant="card" />
        </div>

        {/* Middle: Quick Actions */}
        <div className="lg:col-span-4 studio-card p-5 flex flex-col justify-between gap-4">
          <div>
            <p className="studio-eyebrow">Quick Actions</p>
            <h3 className="font-display text-base font-bold text-[#141416] dark:text-[#F5F2EB] mt-0.5">
              Daily Study Shortcuts
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                  className={`p-2.5 rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 min-h-[68px] transition-transform active:scale-[0.98] cursor-pointer ${
                    act.featured
                      ? 'clay-mint font-extrabold'
                      : 'studio-well hover:border-black/20 dark:hover:border-white/20'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${act.featured ? 'text-[#141416]' : 'text-[#141416] dark:text-[#FFB703]'}`}
                    strokeWidth={1.85}
                  />
                  <span className={`text-[11px] leading-tight ${act.featured ? 'font-extrabold text-[#141416]' : 'font-semibold text-[#141416] dark:text-[#F5F2EB]'}`}>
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
              <h3 className="font-display text-base font-bold text-[#141416] dark:text-[#F5F2EB] mt-0.5">
                Last 7 Days
              </h3>
            </div>
            <CalendarDays className="w-4 h-4 text-[#5A5854] dark:text-[#9A968E]" strokeWidth={1.75} />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl studio-well">
              <p className="text-[11px] font-medium text-[#5A5854] dark:text-[#9A968E]">Pages Read</p>
              <p className="font-display text-lg font-extrabold text-[#141416] dark:text-[#F5F2EB] mt-0.5 tabular-nums">{weeklyPagesRead}</p>
            </div>
            <div className="p-3 rounded-2xl studio-well">
              <p className="text-[11px] font-medium text-[#5A5854] dark:text-[#9A968E]">Study Time</p>
              <p className="font-display text-lg font-extrabold text-[#141416] dark:text-[#F5F2EB] mt-0.5 tabular-nums">
                {totalWeeklyMinutes >= 60
                  ? `${Math.floor(totalWeeklyMinutes / 60)}h ${totalWeeklyMinutes % 60}m`
                  : `${totalWeeklyMinutes}m`}
              </p>
            </div>
            <div className="p-3 rounded-2xl studio-well">
              <p className="text-[11px] font-medium text-[#5A5854] dark:text-[#9A968E]">MCQs Solved</p>
              <p className="font-display text-lg font-extrabold text-[#22C997] mt-0.5 tabular-nums">{weeklyMcqsSolved}</p>
            </div>
            <div className="p-3 rounded-2xl studio-well">
              <p className="text-[11px] font-medium text-[#5A5854] dark:text-[#9A968E]">Top Weak</p>
              <p className="text-xs font-bold text-[#FF5A6E] mt-1.5 truncate" title={weeklyTopWeak}>
                {weeklyTopWeak}
              </p>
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
