import React, { useState } from 'react';
import {
  History,
  RotateCcw,
  Eye,
  Play,
  Trash2,
  Trophy,
  CheckCircle2,
  Search,
  Zap,
  BookOpen,
  Clock
} from 'lucide-react';
import { TopicMasterySession, TopicMasteryStatus } from '../../types/topicMastery';

interface TopicMasteryHistoryProps {
  sessions: TopicMasterySession[];
  onResumeSession: (session: TopicMasterySession) => void;
  onReviewSession: (session: TopicMasterySession) => void;
  onPracticeAgain: (session: TopicMasterySession) => void;
  onDeleteSession: (sessionId: string) => void;
  onStartNewTopic: () => void;
}

export const TopicMasteryHistory: React.FC<TopicMasteryHistoryProps> = ({
  sessions,
  onResumeSession,
  onReviewSession,
  onPracticeAgain,
  onDeleteSession,
  onStartNewTopic
}) => {
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filtered = (sessions || []).filter(s => {
    if (!s) return false;
    const sub = s.subjectName || s.subject || '';
    const top = s.topicName || s.topic || '';
    const chap = s.chapterName || s.chapter || '';

    if (subjectFilter !== 'ALL' && sub !== subjectFilter) return false;
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'IN_PROGRESS' && s.status !== 'in_progress') return false;
      if (statusFilter === 'COMPLETED' && s.status !== 'completed') return false;
      if (statusFilter === 'MASTERED' && s.masteryStatus !== 'Mastered' && (s.masteryScore || 0) < 80) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        top.toLowerCase().includes(q) ||
        chap.toLowerCase().includes(q) ||
        sub.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getStatusBadge = (status: TopicMasteryStatus) => {
    switch (status) {
      case 'Mastered':
        return (
          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-[#141416] dark:text-[#22C997]">
            Mastered
          </span>
        );
      case 'Strong':
        return (
          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-[#141416] dark:text-[#22C997]">
            Strong
          </span>
        );
      case 'Needs Review':
        return (
          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-[#FF5A6E]">
            Needs Review
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-[#141416] dark:text-[#FFB703]">
            In Progress
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Filters */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <History className="w-5 h-5 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]" />
              <span>Session History</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Resume in-progress topics, review completed scores, or start a fresh attempt.
            </p>
          </div>

          <button
            onClick={onStartNewTopic}
            className="px-4 py-2 rounded-lg clay-pill-marigold font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Master a New Topic</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic or chapter..."
              className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-[#BCA7FF]"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#BCA7FF]"
          >
            <option value="ALL">All Subjects</option>
            <option value="Biology">Biology</option>
            <option value="Chemistry">Chemistry</option>
            <option value="Physics">Physics</option>
            <option value="English">English</option>
            <option value="Logical Reasoning">Logical Reasoning</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#BCA7FF]"
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="MASTERED">Mastered (&ge; 80%)</option>
          </select>
        </div>
      </div>

      {/* Session List */}
      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((s) => {
            const sessionId = s.sessionId || s.id;
            const subjectLabel = s.subjectName || s.subject;
            const chapterLabel = s.chapterName || s.chapter;
            const topicLabel = s.topicName || s.topic;
            const isCompleted = s.status === 'completed';
            const dateFormatted = new Date(s.completedAt || s.updatedAt || s.createdAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            });

            return (
              <div
                key={sessionId}
                className="p-5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      {subjectLabel}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        s.studyMode === 'full_chapter'
                          ? 'bg-[#FFB703] text-[#141416]'
                          : 'bg-[#22C997]/20 text-[#141416] dark:text-[#22C997]'
                      }`}
                    >
                      {s.studyMode === 'full_chapter'
                        ? `Full Chapter • ${s.classLevel || '12th'} KP`
                        : 'Topic'}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {chapterLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {getStatusBadge(s.masteryStatus)}
                    <span className="text-[11px] text-slate-400">{dateFormatted}</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{topicLabel}</h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      Score: <strong className="text-slate-900 dark:text-slate-100">{s.masteryScore || 0}%</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      Steps: <strong className="text-slate-900 dark:text-slate-100">{s.completedStages?.length || 0}/6</strong>
                    </span>
                    {(s.timeSpentMinutes || s.timeSpent || 0) > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {s.timeSpentMinutes || s.timeSpent} min
                      </span>
                    )}
                    {s.weakAreas && s.weakAreas.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-[#FF5A6E] font-medium">
                        <Zap className="w-3.5 h-3.5" />
                        {s.weakAreas.length} weak area(s)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-700/80">
                  <div className="flex items-center gap-2">
                    {!isCompleted ? (
                      <button
                        onClick={() => onResumeSession(s)}
                        className="px-3.5 py-2 rounded-lg clay-pill-marigold font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Resume</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => onReviewSession(s)}
                        className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100 font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Review Session</span>
                      </button>
                    )}

                    <button
                      onClick={() => onPracticeAgain(s)}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200 font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Practice Again</span>
                    </button>
                  </div>

                  <button
                    onClick={() => onDeleteSession(sessionId)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-[#FF5A6E] hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Delete Session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center space-y-3 max-w-md mx-auto shadow-sm">
          <History className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">No Topic Mastery Sessions Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {searchQuery || subjectFilter !== 'ALL' || statusFilter !== 'ALL'
              ? 'No sessions match your active filters.'
              : 'Pick a topic to start your first 6-step mastery session.'}
          </p>
          <button
            onClick={onStartNewTopic}
            className="px-4 py-2 rounded-lg clay-pill-marigold font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Start Your First Topic</span>
          </button>
        </div>
      )}
    </div>
  );
};
