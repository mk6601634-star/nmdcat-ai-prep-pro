import React, { useState, useEffect } from 'react';
import { SequentialPracticeMode } from './SequentialPracticeMode';
import { StudyPlanner } from './StudyPlanner';
import { AiTutor } from './AiTutor';
import { PhysicalBookTracker } from './PhysicalBookTracker';
import type { User } from '../lib/firebase';
import {
  subscribeToUserTextbookBookmarks,
  subscribeToUserTopicMasterySessions
} from '../lib/firestoreService';
import { TopicMasterySession } from '../types/topicMastery';
import { MCQQuestion, SyllabusTopic, DailyTarget, SavedMistake, ExamAttempt, TextbookBookmark } from '../types';
import { autoClearPlannerTasks } from '../utils/aiPlanner';
import {
  Compass,
  GitCommit,
  Calendar,
  Bot,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  ArrowRight,
  Flame,
  Award
} from 'lucide-react';
import UiCard from './UiCard';

export interface LearnWorkspaceProps {
  activeSubTab: string;
  onNavigateToTab: (tabId: string) => void;
  questionBank: MCQQuestion[];
  topics: SyllabusTopic[];
  dailyTargets: DailyTarget[];
  setDailyTargets: React.Dispatch<React.SetStateAction<DailyTarget[]>>;
  daysRemaining: number;
  savedMistakes?: SavedMistake[];
  examHistory?: ExamAttempt[];
  firebaseUser?: User | null;
}

export const LearnWorkspace: React.FC<LearnWorkspaceProps> = ({
  activeSubTab,
  onNavigateToTab,
  questionBank,
  topics,
  dailyTargets,
  setDailyTargets,
  daysRemaining,
  savedMistakes = [],
  examHistory = [],
  firebaseUser
}) => {
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('All');
  const [bookmarks, setBookmarks] = useState<TextbookBookmark[]>([]);
  const [masterySessions, setMasterySessions] = useState<TopicMasterySession[]>([]);
  const [clearedDoubtIds, setClearedDoubtIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('nmdcat_chapter_doubts_cleared');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const unsubBooks = subscribeToUserTextbookBookmarks(firebaseUser?.uid, (items) => {
      setBookmarks(items || []);
    });
    const unsubSessions = firebaseUser?.uid
      ? subscribeToUserTopicMasterySessions(firebaseUser.uid, (items) => {
          setMasterySessions(items || []);
        })
      : () => {};
    return () => {
      unsubBooks();
      unsubSessions();
    };
  }, [firebaseUser?.uid]);

  const toggleDoubtCleared = (topicId: string) => {
    setClearedDoubtIds((prev) => {
      const next = { ...prev, [topicId]: !prev[topicId] };
      try {
        localStorage.setItem('nmdcat_chapter_doubts_cleared', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const effectiveSubTab =
    activeSubTab === 'book_tracker'
      ? 'book_tracker'
      : activeSubTab === 'study_plan'
      ? 'study_plan'
      : activeSubTab === 'learning_paths'
      ? 'learning_paths'
      : activeSubTab === 'ai_tutor' || activeSubTab === 'aitutor'
      ? 'ai_tutor'
      : 'sequential_practice';

  const filteredTopics = selectedSubjectFilter === 'All'
    ? topics
    : topics.filter(t => t.subject === selectedSubjectFilter);

  return (
    <div className="space-y-5">
      {/* Vibrant Teal-Blue Glass Banner */}
      <div className="aurora-banner relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 p-6 shadow-[0_20px_50px_-14px_rgba(37,99,235,0.48)] border border-white/30">
        <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-white/25 blur-3xl" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[10.5px] font-extrabold uppercase tracking-widest">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Syllabus &amp; Physical Textbook Companion</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">Study Plan &amp; Book Tracker</h2>
          <p className="jewel-muted text-xs sm:text-sm mt-0.5">
            Track hard-copy textbook pages, follow sequential chapter practice, and unlock 4-step chapter mastery gates.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 p-1.5 rounded-2xl studio-well overflow-x-auto no-scrollbar">
        {[
          { id: 'book_tracker', label: 'Physical Book Tracker', icon: BookOpen },
          { id: 'sequential_practice', label: 'Sequential Practice', icon: GitCommit },
          { id: 'study_plan', label: 'Study Plan', icon: Calendar },
          { id: 'learning_paths', label: 'Learning Paths', icon: Compass }
        ].map(sub => {
          const Icon = sub.icon;
          const isActive = effectiveSubTab === sub.id;

          return (
            <button
              key={sub.id}
              onClick={() => onNavigateToTab(sub.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isActive
                  ? 'clay-lavender shadow-md'
                  : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* View Content Switching */}
      {effectiveSubTab === 'book_tracker' && (
        <PhysicalBookTracker
          firebaseUser={firebaseUser}
          daysRemaining={daysRemaining}
        />
      )}

      {effectiveSubTab === 'sequential_practice' && (
        <SequentialPracticeMode
          questionBank={questionBank}
          onNavigateToTab={onNavigateToTab}
          onCompleteObjective={(objId) => {
            setDailyTargets(prev => autoClearPlannerTasks(prev, { type: 'objective', objectiveId: objId }));
          }}
        />
      )}

      {effectiveSubTab === 'study_plan' && (
        <StudyPlanner
          dailyTargets={dailyTargets}
          setDailyTargets={setDailyTargets}
          daysRemaining={daysRemaining}
          topics={topics}
          savedMistakes={savedMistakes}
          examHistory={examHistory}
        />
      )}

      {effectiveSubTab === 'ai_tutor' && (
        <AiTutor
          savedMistakes={savedMistakes}
          topics={topics}
          examHistory={examHistory}
        />
      )}

      {effectiveSubTab === 'learning_paths' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl studio-card space-y-3">
            <div className="flex items-center gap-2 text-[#22C997] dark:text-[#22C997] font-bold text-xs uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>PMDC Official Learning Paths &amp; Syllabus Tree</span>
            </div>
            <h2 className="tracking-[-0.025em] text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white">Structured Chapter-by-Chapter Learning Roadmaps</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
              Master every topic in sequence. Follow PMDC weightage guidelines from Biology Cell Structure to Physics Electromagnetism.
            </p>
          </div>

          {/* Subject Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {['All', 'Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning'].map(sub => (
              <button
                key={sub}
                onClick={() => setSelectedSubjectFilter(sub)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  selectedSubjectFilter === sub
                    ? 'bg-[#22C997] dark:bg-[#22C997]/20 text-[#141416] dark:text-[#22C997] border-[#22C997]/40'
                    : 'studio-btn-secondary text-slate-500 dark:text-slate-400 hover:text-[#141416] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>

          {/* Topic Tree Grid with 4-Item Chapter Mastery Gate */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTopics.map((t, idx) => {
              const normTopic = t.topic.toLowerCase();
              const matchingBook = bookmarks.find(
                (b) =>
                  b.subject === t.subject &&
                  (b.chapter.toLowerCase().includes(normTopic) || normTopic.includes(b.chapter.toLowerCase()))
              );
              const matchingSession = masterySessions.find(
                (s) =>
                  (s.subjectName || s.subject) === t.subject &&
                  ((s.topicName || s.topic || '').toLowerCase().includes(normTopic) ||
                    normTopic.includes((s.topicName || s.topic || '').toLowerCase()))
              );
              const matchingAttempts = examHistory.filter(
                (a) =>
                  a.subject === t.subject &&
                  (a.title || '').toLowerCase().includes(normTopic)
              );
              const chapterMistakes = savedMistakes.filter(
                (m) =>
                  m.question?.subject === t.subject &&
                  ((m.question?.topic || '').toLowerCase().includes(normTopic) ||
                    (m.question?.chapter || '').toLowerCase().includes(normTopic))
              );

              const pagesRead = Boolean(matchingBook && matchingBook.totalPages > 0 && matchingBook.currentPage >= matchingBook.totalPages);
              const doubtsCleared = Boolean(
                clearedDoubtIds[t.id] ||
                  matchingSession?.completedStages?.includes('flashcards_tutor') ||
                  matchingSession?.completedStages?.includes('notes')
              );
              const bestScore = Math.max(
                matchingSession?.finalTestResult?.percentage ?? matchingSession?.masteryScore ?? 0,
                ...matchingAttempts.map((a) =>
                  a.totalQuestions > 0 ? Math.round((a.score / a.totalQuestions) * 100) : 0
                )
              );
              const finalTestPassed = bestScore >= 80;
              const unresolvedChapterMistakes = chapterMistakes.filter((m) => !m.isResolved).length;
              const mistakesResolved = unresolvedChapterMistakes === 0 && (finalTestPassed || chapterMistakes.length > 0);

              const gates = [
                { label: 'Pages Read', ok: pagesRead },
                { label: 'Doubts Cleared', ok: doubtsCleared, toggleable: true },
                { label: 'Final Test ≥ 80%', ok: finalTestPassed },
                { label: 'Mistakes Resolved', ok: mistakesResolved }
              ];
              const passedCount = gates.filter((g) => g.ok).length;
              const isMastered = passedCount === 4;

              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-xl bg-white dark:bg-slate-800 border transition-all flex flex-col justify-between space-y-3 shadow-sm ${
                    isMastered
                      ? 'border-emerald-300 dark:border-[#22C997]/50'
                      : 'border-slate-200/70 dark:border-white/10 hover:border-black/[0.14] dark:hover:border-white/[0.14]/40'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#22C997] dark:text-[#22C997] bg-[#22C997]/10 dark:bg-[#22C997]/12 px-2 py-0.5 rounded">
                        {t.subject} &bull; Unit {idx + 1}
                      </span>
                      {isMastered ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-[#22C997] dark:bg-[#22C997]/20 text-[#22C997] dark:text-[#22C997] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Mastered
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded studio-well text-slate-500 dark:text-slate-400">
                          {passedCount}/4 Gates
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {t.topic}
                    </h3>

                    {/* 4-Item Chapter Mastery Gate Checklist */}
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      {gates.map((gate) => (
                        <button
                          key={gate.label}
                          type="button"
                          onClick={() => {
                            if (gate.toggleable) toggleDoubtCleared(t.id);
                            else if (gate.label === 'Pages Read') onNavigateToTab('book_tracker');
                          }}
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 border text-left transition-colors ${
                            gate.ok
                              ? 'bg-emerald-50 dark:bg-[#22C997] dark:bg-[#22C997]/15 text-[#22C997] dark:text-[#22C997] border-emerald-200 dark:border-[#22C997]/30'
                              : 'bg-slate-50 dark:bg-slate-950/65 text-slate-500 dark:text-slate-400 border-slate-200/70 dark:border-white/10'
                          } ${gate.toggleable || gate.label === 'Pages Read' ? 'cursor-pointer hover:border-black/[0.14] dark:hover:border-white/[0.14]' : 'cursor-default'}`}
                          title={gate.toggleable ? 'Click to mark doubts cleared' : gate.label}
                        >
                          <CheckCircle2 className={`w-3 h-3 shrink-0 ${gate.ok ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`} />
                          <span className="truncate">{gate.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.weightagePercentage}% PMDC Weight
                    </span>
                    <button
                      onClick={() => onNavigateToTab('topic_mastery')}
                      className="flex items-center gap-1 text-xs font-semibold text-[#22C997] dark:text-[#22C997] hover:underline cursor-pointer"
                    >
                      <span>Study</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
