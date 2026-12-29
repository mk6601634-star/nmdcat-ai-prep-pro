import React from 'react';
import UiCard from './UiCard';
import { MistakeVault } from './MistakeVault';
import { AdaptiveLearningEngine } from './AdaptiveLearningEngine';
import { SmartRevisionScheduler } from './SmartRevisionScheduler';
import { SavedMistake, MCQQuestion, DailyTarget, SyllabusTopic } from '../types';
import { autoClearPlannerTasks } from '../utils/aiPlanner';
import {
  AlertTriangle,
  Target,
  Bookmark,
  RotateCcw,
  ListFilter,
  CheckCircle2,
  BookOpen
} from 'lucide-react';

export interface ReviewWorkspaceProps {
  activeSubTab: string;
  onNavigateToTab: (tabId: string) => void;
  savedMistakes: SavedMistake[];
  setSavedMistakes: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  questionBank: MCQQuestion[];
  setDailyTargets?: React.Dispatch<React.SetStateAction<DailyTarget[]>>;
  topics?: SyllabusTopic[];
}

export const ReviewWorkspace: React.FC<ReviewWorkspaceProps> = ({
  activeSubTab,
  onNavigateToTab,
  savedMistakes,
  setSavedMistakes,
  questionBank,
  setDailyTargets,
  topics = []
}) => {
  const effectiveSubTab =
    activeSubTab === 'weak_topics' || activeSubTab === 'adaptive'
      ? 'weak_topics'
      : activeSubTab === 'bookmarks'
      ? 'bookmarks'
      : activeSubTab === 'srs_review' || activeSubTab === 'srs'
      ? 'srs_review'
      : activeSubTab === 'incorrect_qs'
      ? 'incorrect_qs'
      : activeSubTab === 'revision_queue'
      ? 'revision_queue'
      : 'mistake_book';

  const unresolvedCount = savedMistakes.filter(m => !m.isResolved).length;

  return (
    <div className="space-y-5">
      {/* Vibrant Rose-Fuchsia Glass Banner */}
      <div className="aurora-banner relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-600 p-6 shadow-[0_20px_50px_-14px_rgba(244,63,94,0.48)] border border-white/30">
        <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-white/25 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[10.5px] font-extrabold uppercase tracking-widest">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Mistake Vault &amp; Spaced Repetition</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">Mistake Book &amp; Weak Areas</h2>
            <p className="jewel-muted text-xs sm:text-sm mt-0.5">
              Turn every wrong MCQ into permanent mastery with error tags, SRS scheduling, and 1-click AI Tutor explanations.
            </p>
          </div>
          <span className="px-4 py-2 rounded-full bg-white/20 backdrop-blur-md border border-white/35 text-xs font-bold tabular-nums shrink-0">
            {savedMistakes.length} total &bull; {unresolvedCount} unresolved
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar p-1.5 rounded-2xl studio-well">
          {[
            { id: 'mistake_book', label: 'Mistake Book', icon: AlertTriangle, count: unresolvedCount },
            { id: 'weak_topics', label: 'Weak Topics', icon: Target },
            { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
            { id: 'srs_review', label: 'SRS Review', icon: RotateCcw }
          ].map(sub => {
            const Icon = sub.icon;
            const isActive = effectiveSubTab === sub.id;

            return (
              <button
                key={sub.id}
                onClick={() => onNavigateToTab(sub.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'clay-coral shadow-md'
                    : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{sub.label}</span>
                {typeof sub.count === 'number' && sub.count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/25 text-white' : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'}`}>
                    {sub.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-view Content Rendering */}
      {effectiveSubTab === 'mistake_book' && (
        <MistakeVault
          savedMistakes={savedMistakes}
          setSavedMistakes={(updater) => {
            setSavedMistakes(updater);
            if (setDailyTargets) {
              setDailyTargets(prev => autoClearPlannerTasks(prev, { type: 'mistake' }));
            }
          }}
          setActiveTab={onNavigateToTab}
        />
      )}

      {effectiveSubTab === 'weak_topics' && (
        <AdaptiveLearningEngine
          savedMistakes={savedMistakes}
          topics={topics}
          onStartRevisionQuiz={() => onNavigateToTab('quick_practice')}
        />
      )}

      {effectiveSubTab === 'srs_review' && (
        <SmartRevisionScheduler
          topics={topics}
          savedMistakes={savedMistakes}
          onStartDrill={() => onNavigateToTab('quick_practice')}
        />
      )}

      {effectiveSubTab === 'bookmarks' && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl studio-card space-y-2">
            <div className="flex items-center gap-2 text-[#141416] dark:text-[#22C997] font-bold text-xs uppercase tracking-wider">
              <Bookmark className="w-4 h-4" />
              <span>Bookmarked Questions & Favorites</span>
            </div>
            <h2 className="text-xl font-bold text-slate-100">Saved High-Yield Questions for Revision</h2>
            <p className="text-xs text-slate-300">Quickly revisit questions you flagged during practice drills or mock exams.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {questionBank.slice(0, 4).map((q, idx) => (
              <div key={q.id || idx} className="p-4 rounded-xl studio-card border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#141416] dark:text-[#22C997]">{q.subject} &bull; {q.chapter}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">{q.difficulty}</span>
                </div>
                <p className="text-xs font-semibold text-slate-200 line-clamp-2">{q.question}</p>
                <button
                  onClick={() => onNavigateToTab('quick_practice')}
                  className="text-xs text-[#141416] dark:text-[#22C997] font-bold hover:underline"
                >
                  Solve Question Again &rarr;
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {(effectiveSubTab === 'incorrect_qs' || effectiveSubTab === 'revision_queue') && (
        <MistakeVault
          savedMistakes={savedMistakes}
          setSavedMistakes={setSavedMistakes}
          setActiveTab={onNavigateToTab}
        />
      )}
    </div>
  );
};
