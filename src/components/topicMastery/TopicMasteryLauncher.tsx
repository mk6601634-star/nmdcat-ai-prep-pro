import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  ArrowRight,
  Clock,
  History,
  Search,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { SyllabusTopic, SubjectType } from '../../types';
import { TopicMasteryContext, TopicMasterySession } from '../../types/topicMastery';
import { PMDC_SYLLABUS_TOPICS } from '../../data/nmdcatData';
import { calculateTopicMasteryScore } from '../../utils/topicMasteryUtils';

interface TopicMasteryLauncherProps {
  topics?: SyllabusTopic[];
  onStartMastery: (context: TopicMasteryContext) => void;
  inProgressSessions?: TopicMasterySession[];
  onResumeSession?: (session: TopicMasterySession) => void;
  onOpenHistory?: () => void;
}

const SUBJECTS: SubjectType[] = ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning'];

export const TopicMasteryLauncher: React.FC<TopicMasteryLauncherProps> = ({
  topics = PMDC_SYLLABUS_TOPICS,
  onStartMastery,
  inProgressSessions = [],
  onResumeSession,
  onOpenHistory
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectType>('Biology');
  const [selectedChapter, setSelectedChapter] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mode, setMode] = useState<'syllabus' | 'custom'>('syllabus');
  const [customTopicName, setCustomTopicName] = useState<string>('');
  const [customChapterName, setCustomChapterName] = useState<string>('');

  const subjectTopics = useMemo(() => {
    const raw = Array.isArray(topics) && topics.length > 0 ? topics : PMDC_SYLLABUS_TOPICS;
    return raw.filter(t => t && t.subject && t.subject.toLowerCase() === selectedSubject.toLowerCase());
  }, [topics, selectedSubject]);

  const chapters = useMemo(() => {
    const set = new Set<string>();
    subjectTopics.forEach(t => {
      if (t && t.unit) set.add(t.unit);
    });
    return Array.from(set);
  }, [subjectTopics]);

  const activeChapter = (selectedChapter && chapters.includes(selectedChapter))
    ? selectedChapter
    : (chapters[0] || '');

  const filteredTopics = useMemo(() => {
    return subjectTopics.filter(t => {
      if (!t) return false;
      const matchChapter = !activeChapter || t.unit === activeChapter;
      const q = (searchQuery || '').toLowerCase().trim();
      const matchSearch =
        !q ||
        (t.topic && t.topic.toLowerCase().includes(q)) ||
        (t.unit && t.unit.toLowerCase().includes(q));
      return matchChapter && matchSearch;
    });
  }, [subjectTopics, activeChapter, searchQuery]);

  // Deduplicated Resume In-Progress strip (by subject + normalized topic)
  const activeUnfinishedSessions = useMemo(() => {
    if (!Array.isArray(inProgressSessions)) return [];
    const seenKeys = new Set<string>();
    const deduped: TopicMasterySession[] = [];

    for (const s of inProgressSessions) {
      if (!s || (s.status !== 'in_progress' && (s.status as any) !== 'not_started')) continue;
      const subjectKey = ((s as any).subjectName || (s as any).subjectId || s.subject || '').trim().toLowerCase();
      const topicKey = ((s as any).topicName || s.topicId || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const key = `${subjectKey}::${topicKey}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      deduped.push(s);
      if (deduped.length >= 3) break;
    }

    return deduped;
  }, [inProgressSessions]);

  // Map latest session score/status by topicId for progress bars
  const sessionByTopic = useMemo(() => {
    const map = new Map<string, TopicMasterySession>();
    inProgressSessions.forEach(s => {
      if (!s) return;
      const key = (s.topicId || (s as any).topicName || '').toLowerCase();
      if (key && !map.has(key)) map.set(key, s);
    });
    return map;
  }, [inProgressSessions]);

  const handleLaunchTopic = (topicObj: SyllabusTopic) => {
    const context: TopicMasteryContext = {
      subjectId: selectedSubject.toLowerCase() as any,
      subjectName: selectedSubject,
      chapterId: (topicObj.unit || 'chapter-1').toLowerCase().replace(/\s+/g, '-'),
      chapterName: topicObj.unit || 'General Chapter',
      topicId: topicObj.id,
      topicName: topicObj.topic,
      sessionId: `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };
    onStartMastery(context);
  };

  const handleLaunchCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopicName.trim()) return;
    const cleanName = customTopicName.trim();
    const context: TopicMasteryContext = {
      subjectId: selectedSubject.toLowerCase() as any,
      subjectName: selectedSubject,
      chapterId: (customChapterName.trim() || activeChapter || 'general').toLowerCase().replace(/\s+/g, '-'),
      chapterName: customChapterName.trim() || activeChapter || 'General Unit',
      topicId: `custom_${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      topicName: cleanName,
      sessionId: `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };
    onStartMastery(context);
  };

  return (
    <div className="space-y-6">
      {/* Compact Resume In-Progress Strip */}
      {activeUnfinishedSessions.length > 0 && onResumeSession && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Resume In-Progress</span>
            </div>
            {onOpenHistory && (
              <button
                onClick={onOpenHistory}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>All history ({inProgressSessions.length})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeUnfinishedSessions.map(session => {
              const score = calculateTopicMasteryScore(session);
              const sAny = session as any;
              return (
                <button
                  key={sAny.sessionId || session.id}
                  onClick={() => onResumeSession(session)}
                  className="text-left p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {sAny.subjectName || session.subject}
                    </span>
                    <span className={`text-[11px] font-semibold ${score >= 80 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {score}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {sAny.topicName || session.topicId}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${score >= 80 ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                      style={{ width: `${Math.max(6, score)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subject Pills + Mode Toggle + History */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {SUBJECTS.map(sub => {
            const isSelected = selectedSubject === sub;
            return (
              <button
                key={sub}
                onClick={() => {
                  setSelectedSubject(sub);
                  setSelectedChapter('');
                  setSelectedTopicId('');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setMode('syllabus')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'syllabus'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Syllabus
            </button>
            <button
              onClick={() => setMode('custom')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'custom'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Custom Topic
            </button>
          </div>

          {onOpenHistory && activeUnfinishedSessions.length === 0 && (
            <button
              onClick={onOpenHistory}
              className="px-3 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>History</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode A: Custom Topic Creator */}
      {mode === 'custom' ? (
        <form
          onSubmit={handleLaunchCustom}
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-6 space-y-5 max-w-2xl"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Start Any Custom {selectedSubject} Topic
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Enter any concept to generate smart notes, formulas, a mind map, practice MCQs, flashcards, and a final mastery test.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8 space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Topic Name
              </label>
              <input
                type="text"
                value={customTopicName}
                onChange={e => setCustomTopicName(e.target.value)}
                placeholder="e.g. Action Potential, SN1 vs SN2, Doppler Effect..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="sm:col-span-4 space-y-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                Chapter (Optional)
              </label>
              <input
                type="text"
                value={customChapterName}
                onChange={e => setCustomChapterName(e.target.value)}
                placeholder={activeChapter || 'General Unit'}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!customTopicName.trim()}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Mastery Session</span>
            </button>
          </div>
        </form>
      ) : (
        /* Mode B: Clean Subject -> Chapter -> Topic Browser */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Chapters Column */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chapters ({chapters.length})
              </h3>
            </div>

            <div className="space-y-1 max-h-[460px] overflow-y-auto custom-scrollbar pr-1">
              {chapters.map((chapter, idx) => {
                const isSelected = activeChapter === chapter;
                const count = subjectTopics.filter(t => t.unit === chapter).length;
                return (
                  <button
                    key={chapter}
                    onClick={() => {
                      setSelectedChapter(chapter);
                      setSelectedTopicId('');
                    }}
                    className={`w-full px-3 py-2.5 rounded-lg text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                    }`}
                  >
                    <span className="text-xs truncate">
                      {idx + 1}. {chapter}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topics Column */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeChapter || `${selectedSubject} Topics`}
              </h3>
              <div className="relative sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter topics..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {filteredTopics.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No syllabus topics match &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  onClick={() => {
                    setCustomTopicName(searchQuery);
                    setMode('custom');
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium cursor-pointer"
                >
                  Study &ldquo;{searchQuery || 'Custom Topic'}&rdquo; Anyway
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
                {filteredTopics.map(topic => {
                  const session = sessionByTopic.get((topic.id || '').toLowerCase()) || sessionByTopic.get((topic.topic || '').toLowerCase());
                  const score = session ? calculateTopicMasteryScore(session) : 0;
                  const isMastered = session?.status === 'completed' || score >= 80 || topic.status === 'revised';
                  const isInProgress = !isMastered && !!session;

                  return (
                    <div
                      key={topic.id}
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        handleLaunchTopic(topic);
                      }}
                      className={`p-3.5 rounded-lg border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                        selectedTopicId === topic.id
                          ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-500/10'
                          : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-500/60 bg-slate-50/50 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {topic.topic}
                          </span>
                          {isMastered ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> Mastered
                            </span>
                          ) : isInProgress ? (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                              In Progress
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              Not Started
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-32 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isMastered ? 'bg-emerald-500' : isInProgress ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                              style={{ width: `${isMastered ? Math.max(80, score) : score}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {session ? `${score}% accuracy` : `${topic.weightagePercentage || 5}% weight`}
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                        <span>{isInProgress ? 'Resume' : 'Open'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
