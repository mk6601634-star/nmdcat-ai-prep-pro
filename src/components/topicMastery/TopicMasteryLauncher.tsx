import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  ArrowRight,
  Clock,
  History,
  Search,
  Sparkles,
  CheckCircle2,
  Layers
} from 'lucide-react';
import { SyllabusTopic, SubjectType } from '../../types';
import { TopicMasteryContext, TopicMasterySession } from '../../types/topicMastery';
import { PMDC_SYLLABUS_TOPICS } from '../../data/nmdcatData';
import { calculateTopicMasteryScore } from '../../utils/topicMasteryUtils';
import {
  StudyScopeSelector,
  StudyScopeValue,
  isStudyScopeValid
} from '../shared/StudyScopeSelector';

interface TopicMasteryLauncherProps {
  topics?: SyllabusTopic[];
  onStartMastery: (context: TopicMasteryContext) => void;
  inProgressSessions?: TopicMasterySession[];
  onResumeSession?: (session: TopicMasterySession) => void;
  onOpenHistory?: () => void;
  preselectedSubject?: SubjectType | null;
}

const SUBJECTS: SubjectType[] = ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning'];

export const TopicMasteryLauncher: React.FC<TopicMasteryLauncherProps> = ({
  topics = PMDC_SYLLABUS_TOPICS,
  onStartMastery,
  inProgressSessions = [],
  onResumeSession,
  onOpenHistory,
  preselectedSubject
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectType>(preselectedSubject || 'Biology');
  const [selectedChapter, setSelectedChapter] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mode, setMode] = useState<'scope' | 'syllabus'>('scope');
  const [scope, setScope] = useState<StudyScopeValue>({
    studyMode: 'single_topic',
    subject: preselectedSubject || 'Biology',
    classLevel: '12th',
    chapterName: '',
    topicName: ''
  });

  useEffect(() => {
    if (preselectedSubject) {
      setSelectedSubject(preselectedSubject);
      setSelectedChapter('');
      setSelectedTopicId('');
      setScope(prev => ({ ...prev, subject: preselectedSubject }));
    }
  }, [preselectedSubject]);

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
      studyMode: 'single_topic',
      sessionId: `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };
    onStartMastery(context);
  };

  const handleLaunchScope = () => {
    if (!isStudyScopeValid(scope)) return;
    const cleanChapter = scope.chapterName.trim();
    const cleanTopic = scope.studyMode === 'full_chapter' ? cleanChapter : scope.topicName.trim();
    const context: TopicMasteryContext = {
      subjectId: scope.subject.toLowerCase() as any,
      subjectName: scope.subject,
      chapterId: cleanChapter.toLowerCase().replace(/\s+/g, '-'),
      chapterName: cleanChapter,
      topicId:
        scope.studyMode === 'full_chapter'
          ? `kp_chapter_${scope.classLevel}_${cleanChapter.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
          : `custom_${cleanTopic.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      topicName:
        scope.studyMode === 'full_chapter'
          ? `${cleanChapter} (Full Chapter — ${scope.classLevel} KP)`
          : cleanTopic,
      studyMode: scope.studyMode,
      classLevel: scope.studyMode === 'full_chapter' ? scope.classLevel : undefined,
      sessionId: `tms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };
    onStartMastery(context);
  };

  return (
    <div className="space-y-6">
      {/* Vibrant Colorful Glassmorphism Banner for Topic Mastery */}
      <div className="aurora-banner relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 p-6 sm:p-7 shadow-[0_20px_50px_-14px_rgba(6,182,212,0.48)] border border-white/30">
        <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-white/25 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[10.5px] font-extrabold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              <span>6-Step Guided Mastery Engine</span>
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Topic Mastery Studio
            </h2>
            <p className="jewel-muted text-xs sm:text-sm max-w-xl">
              Master any specific subtopic or complete KP Textbook Board chapter with Notes, Formulas, Mind Maps, Flashcards, AI Tutor, and Final Test.
            </p>
          </div>
          {onOpenHistory && (
            <button
              onClick={onOpenHistory}
              className="px-4 py-2.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/35 text-xs font-bold inline-flex items-center gap-2 transition-all shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4" />
              <span>Session History ({inProgressSessions.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Resume In-Progress Strip */}
      {activeUnfinishedSessions.length > 0 && onResumeSession && (
        <div className="studio-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#22C997] dark:text-[#22C997]" strokeWidth={1.5} />
              <span className="studio-eyebrow">Resume In-Progress</span>
            </div>
            {onOpenHistory && (
              <button
                onClick={onOpenHistory}
                className="text-xs font-medium text-[#22C997] dark:text-[#22C997] hover:underline inline-flex items-center gap-1 cursor-pointer"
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
                  className="text-left p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/65 border border-slate-200/70 dark:border-white/10 hover:border-black/[0.14] dark:hover:border-white/[0.14] dark:hover:border-[#22C997] dark:border-[#22C997] transition-colors space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                        {sAny.subjectName || session.subject}
                      </span>
                      {session.studyMode === 'full_chapter' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFB703]/25 text-[#141416] dark:text-[#FFB703] shrink-0">
                          {session.classLevel || '12th'} KP
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] font-semibold ${score >= 80 ? 'text-[#22C997] dark:text-[#22C997]' : 'text-amber-600 dark:text-[#141416] dark:text-[#FFB703]'}`}>
                      {score}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {sAny.topicName || session.topicId}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${score >= 80 ? 'bg-[#22C997] dark:bg-[#22C997]' : 'bg-[#22C997] dark:bg-[#22C997]'}`}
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
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
          {SUBJECTS.map(sub => {
            const isSelected = selectedSubject === sub;
            const jewelGradient =
              sub === 'Biology'
                ? 'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)'
                : sub === 'Chemistry'
                ? 'linear-gradient(135deg, #F59E0B 0%, #EC4899 100%)'
                : sub === 'Physics'
                ? 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)'
                : sub === 'English'
                ? 'linear-gradient(135deg, #F43F5E 0%, #F97316 100%)'
                : 'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)';
            return (
              <button
                key={sub}
                onClick={() => {
                  setSelectedSubject(sub);
                  setSelectedChapter('');
                  setSelectedTopicId('');
                  setScope(prev => ({ ...prev, subject: sub }));
                }}
                style={isSelected ? { background: jewelGradient } : undefined}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-[0.98] shrink-0 cursor-pointer ${
                  isSelected
                    ? 'text-white border border-white/25 shadow-md -translate-y-0.5'
                    : 'studio-btn-secondary text-[#495954] dark:text-[#98AAA3]'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex p-1 rounded-xl studio-well">
            <button
              onClick={() => setMode('scope')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                mode === 'scope'
                  ? 'clay-mint shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Topic / Full Chapter</span>
            </button>
            <button
              onClick={() => setMode('syllabus')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                mode === 'syllabus'
                  ? 'clay-mint shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>PMDC Syllabus</span>
            </button>
          </div>

          {onOpenHistory && activeUnfinishedSessions.length === 0 && (
            <button
              onClick={onOpenHistory}
              className="px-3 py-2 rounded-lg studio-card text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>History</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode A: Shared 2-Mode Study Scope Selector (Specific Topic OR Full KP Board Chapter) */}
      {mode === 'scope' ? (
        <div className="studio-card rounded-2xl p-5 sm:p-6 space-y-5 max-w-3xl">
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#141416] dark:text-[#F5F2EB]">
              Start Topic Mastery
            </h3>
            <p className="text-xs text-[#5A5854] dark:text-[#9A968E] mt-1">
              Master a specific subtopic or run the complete KP Textbook Board (BISE Swat) chapter sequence through our 6-step progression.
            </p>
          </div>

          <StudyScopeSelector
            value={scope}
            onChange={(next) => {
              setScope(next);
              if (next.subject !== selectedSubject) {
                setSelectedSubject(next.subject);
                setSelectedChapter('');
              }
            }}
            accent="mint"
            submitLabel={
              scope.studyMode === 'full_chapter'
                ? `Start Full ${scope.classLevel} KP Chapter`
                : 'Start 6-Step Topic Mastery'
            }
            onSubmit={handleLaunchScope}
          />
        </div>
      ) : (
        /* Mode B: Clean Subject -> Chapter -> Topic Browser */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Chapters Column */}
          <div className="lg:col-span-4 studio-card rounded-xl p-4 space-y-2.5">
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
                        ? 'bg-[#22C997]/10 dark:bg-[#22C997]/12 text-[#22C997] dark:text-[#22C997] font-semibold'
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
          <div className="lg:col-span-8 studio-card rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {activeChapter || `${selectedSubject} Topics`}
              </h3>
              <div className="relative sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter topics..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg studio-well border border-slate-200/70 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#22C997] dark:focus:border-[#22C997]"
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
                    setScope(prev => ({
                      ...prev,
                      studyMode: 'single_topic',
                      subject: selectedSubject,
                      chapterName: activeChapter || prev.chapterName,
                      topicName: searchQuery
                    }));
                    setMode('scope');
                  }}
                  className="px-4 py-2 rounded-lg studio-btn-primary text-xs font-medium cursor-pointer"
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
                          ? 'border-[#22C997] dark:border-[#22C997] bg-[#22C997]/10 dark:bg-[#22C997]/12'
                          : 'border-slate-200/70 dark:border-white/10 hover:border-black/[0.14] dark:hover:border-white/[0.14]/60 bg-slate-50/50 dark:bg-slate-950/55'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {topic.topic}
                          </span>
                          {isMastered ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-[#22C997] dark:bg-[#22C997]/15 text-[#22C997] dark:text-[#22C997]">
                              <CheckCircle2 className="w-3 h-3" /> Mastered
                            </span>
                          ) : isInProgress ? (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-[#141416] dark:text-[#FFB703]">
                              In Progress
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              Not Started
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-32 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isMastered ? 'bg-[#22C997] dark:bg-[#22C997]' : isInProgress ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                              style={{ width: `${isMastered ? Math.max(80, score) : score}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {session ? `${score}% accuracy` : `${topic.weightagePercentage || 5}% weight`}
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#22C997] dark:text-[#22C997] shrink-0">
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
