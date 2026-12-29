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
      <div className="flex items-center gap-2 pb-2 border-b border-[#705F4C]/14 dark:border-[#F5EBDC]/10 overflow-x-auto no-scrollbar">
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
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                isActive
                  ? 'btn-sage shadow-sm'
                  : 'glass-pill text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4]'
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
          <div className="p-6 rounded-2xl glass-card space-y-3">
            <div className="flex items-center gap-2 text-[#2D5A4C] dark:text-[#6BA38E] font-bold text-xs uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>PMDC Official Learning Paths &amp; Syllabus Tree</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#231F1A] dark:text-[#F4EDE4]">Structured Chapter-by-Chapter Learning Roadmaps</h2>
            <p className="text-xs text-[#6B6054] dark:text-[#A89C8E] max-w-3xl leading-relaxed">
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
                    ? 'bg-[#3D7A5A] dark:bg-[#6BA38E]/20 text-emerald-300 border-emerald-500/40'
                    : 'glass-pill text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4]'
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
                      ? 'border-emerald-300 dark:border-emerald-500/50'
                      : 'border-[#705F4C]/16 dark:border-[#F5EBDC]/10 hover:border-[#2D5A4C]/40 dark:hover:border-[#6BA38E]/40/40'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D5A4C] dark:text-[#6BA38E] bg-[#2D5A4C]/10 dark:bg-[#6BA38E]/15 px-2 py-0.5 rounded">
                        {t.subject} &bull; Unit {idx + 1}
                      </span>
                      {isMastered ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-[#3D7A5A] dark:bg-[#6BA38E]/20 text-[#2D5A4C] dark:text-[#6BA38E] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Mastered
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EFE8DC]/80 dark:bg-[#1E1A16]/80 text-[#6B6054] dark:text-[#A89C8E]">
                          {passedCount}/4 Gates
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#231F1A] dark:text-[#F4EDE4]">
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
                              ? 'bg-emerald-50 dark:bg-[#3D7A5A] dark:bg-[#6BA38E]/15 text-[#2D5A4C] dark:text-[#6BA38E] border-emerald-200 dark:border-emerald-500/30'
                              : 'bg-slate-50 dark:bg-[#231F1A]/45 dark:bg-black/65 text-[#6B6054] dark:text-[#A89C8E] border-[#705F4C]/16 dark:border-[#F5EBDC]/10'
                          } ${gate.toggleable || gate.label === 'Pages Read' ? 'cursor-pointer hover:border-[#2D5A4C]/45 dark:hover:border-[#6BA38E]/45' : 'cursor-default'}`}
                          title={gate.toggleable ? 'Click to mark doubts cleared' : gate.label}
                        >
                          <CheckCircle2 className={`w-3 h-3 shrink-0 ${gate.ok ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`} />
                          <span className="truncate">{gate.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between">
                    <span className="text-[11px] text-[#6B6054] dark:text-[#A89C8E]">
                      {t.weightagePercentage}% PMDC Weight
                    </span>
                    <button
                      onClick={() => onNavigateToTab('topic_mastery')}
                      className="flex items-center gap-1 text-xs font-semibold text-[#2D5A4C] dark:text-[#6BA38E] hover:underline cursor-pointer"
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
