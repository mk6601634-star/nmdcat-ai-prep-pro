import React, { useState } from 'react';
import { 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  Bookmark, 
  MessageSquare, 
  CheckSquare, 
  ListChecks,
  AlertCircle
} from 'lucide-react';
import { TopicMasteryContext, ChapterSequenceSection } from '../../../types/topicMastery';
import { SyllabusTopic } from '../../../types';
import { PMDC_SYLLABUS_TOPICS } from '../../../data/nmdcatData';
import { FormattedMathContent } from '../../FormattedMathContent';
import { aiFetch } from '../../../lib/aiRequest';
import { useAiRequestAction } from '../../../lib/useAiRequestAction';
import { AiActionStatus } from '../../AiActionStatus';
import { getNextStage } from '../../../utils/topicMasteryUtils';
import { SnapBookPageButton } from '../../SnapBookPageButton';
import { dispatchAppAction } from '../../../utils/appActions';

interface SmartNotesStageProps {
  context: TopicMasteryContext;
  onAskTutor: (prompt: string) => void;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onNavigateStage?: (stageId: any) => void;
  savedData?: string[];
  onSaveData?: (items: string[]) => void;
  savedChapterSequence?: ChapterSequenceSection[];
  onSaveChapterSequence?: (sections: ChapterSequenceSection[]) => void;
  onDeepDiveSection?: (sectionTitle: string) => void;
}

export const SmartNotesStage: React.FC<SmartNotesStageProps> = ({
  context,
  onAskTutor,
  isCompleted,
  onToggleComplete,
  onNavigateStage,
  savedData,
  onSaveData,
  savedChapterSequence,
  onSaveChapterSequence,
  onDeepDiveSection
}) => {
  const isFullChapter = context.studyMode === 'full_chapter';
  const [activeTab, setActiveTab] = useState<'high_yield' | 'textbook' | 'checklist'>('high_yield');
  const [customKeyPoints, setCustomKeyPoints] = useState<string[]>(savedData && savedData.length > 0 ? savedData : []);
  const [chapterSequence, setChapterSequence] = useState<ChapterSequenceSection[]>(
    savedChapterSequence && savedChapterSequence.length > 0 ? savedChapterSequence : []
  );
  const notesAction = useAiRequestAction();

  // Find syllabus topic metadata
  const syllabusEntry = !isFullChapter
    ? PMDC_SYLLABUS_TOPICS.find(t =>
        t.subject === context.subjectName &&
        (t.topic.toLowerCase().includes(context.topicName.toLowerCase()) || context.topicName.toLowerCase().includes(t.topic.toLowerCase()))
      )
    : undefined;

  React.useEffect(() => {
    if (savedChapterSequence && savedChapterSequence.length > 0) {
      setChapterSequence(savedChapterSequence);
    }
    if (savedData && savedData.length > 0) {
      setCustomKeyPoints(savedData);
      if (!isFullChapter || (savedChapterSequence && savedChapterSequence.length > 0)) {
        return;
      }
    }
    if (isFullChapter || !syllabusEntry) {
      loadCustomNotes();
    }
  }, [context.topicName, context.subjectName, context.studyMode, context.classLevel]);

  const loadCustomNotes = async () => {
    try {
      const data = await notesAction.runRequest(
        async (signal) =>
          await aiFetch<{
            keyPoints?: string[];
            points?: string[];
            summary?: string;
            chapterSequence?: ChapterSequenceSection[];
          }>('/api/multilevel-notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subject: context.subjectName,
              topicName: context.topicName,
              topic: context.topicName,
              chapter: context.chapterName,
              unit: context.chapterName,
              studyMode: context.studyMode || 'single_topic',
              classLevel: context.classLevel || '12th'
            })
          }, { signal }),
        {
          pending: isFullChapter
            ? `Building ${context.classLevel || '12th'} KP Board chapter sequence for ${context.chapterName}...`
            : `Preparing high-yield study sheet for ${context.topicName}...`,
          success: isFullChapter ? 'KP Board chapter roadmap ready.' : 'Smart notes ready.',
          cancelled: 'Cancelled notes request.',
          failure: 'Failed to generate study notes.'
        }
      );

      if (data?.chapterSequence && Array.isArray(data.chapterSequence) && data.chapterSequence.length > 0) {
        setChapterSequence(data.chapterSequence);
        onSaveChapterSequence?.(data.chapterSequence);
      }

      if (data && (data.keyPoints || data.points)) {
        const pts = data.keyPoints || data.points || [];
        setCustomKeyPoints(pts);
        if (pts.length > 0) onSaveData?.(pts);
      }
    } catch (err) {
      console.warn('Smart notes generation notice:', err);
    }
  };

  const savedBookDoubts = customKeyPoints.filter((p) => p.startsWith('[Book Doubt'));
  const nonDoubtCustomPoints = customKeyPoints.filter((p) => !p.startsWith('[Book Doubt'));

  const keyPoints = (syllabusEntry && syllabusEntry.keyPoints && syllabusEntry.keyPoints.length > 0)
    ? syllabusEntry.keyPoints
    : nonDoubtCustomPoints.length > 0
    ? nonDoubtCustomPoints
    : [
        `Core high-yield principle of ${context.topicName} according to PMDC guidelines.`,
        `Frequently tested in national entrance exams with high weightage.`,
        `Connects directly with prerequisite chapter concepts in ${context.chapterName}.`,
        `Key clinical and biochemical/physical mechanisms tested in competitive distractors.`
      ];

  const handleSaveBookDoubt = (formattedNote: string) => {
    const base = customKeyPoints.length > 0 ? customKeyPoints : keyPoints;
    const updated = [formattedNote, ...base];
    setCustomKeyPoints(updated);
    onSaveData?.(updated);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-slate-900/90 to-teal-950/70 border border-emerald-800/40 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/30 border border-[#22C997]/40 flex items-center justify-center text-[#141416] dark:text-[#22C997] shadow-inner">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                {isFullChapter ? 'KP Board Chapter Roadmap & Notes' : 'Smart Notes & Revision Sheet'}
              </h2>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${isFullChapter ? 'bg-[#FFB703] text-[#141416]' : 'bg-[#22C997] text-[#141416]'}`}>
                {isFullChapter ? `Full Chapter • ${context.classLevel || '12th'} KP` : 'Specific Topic'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFullChapter
                ? `Complete KP Textbook Board (BISE Swat) sequence for ${context.chapterName}`
                : <>Curated PMDC High-Yield Study Notes for <strong className="text-[#22C997]">{context.topicName}</strong></>}
            </p>
          </div>
        </div>

        {/* Tab Navigation + Snap a Confusing Page + Quiz This Topic */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              dispatchAppAction('quiz_topic', {
                subject: context.subjectName,
                topic: context.topicName
              })
            }
            className="px-3.5 py-2 rounded-xl clay-mint text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            title="Jump straight to AI Quiz Generator pre-filled with this topic"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Quiz This Topic</span>
          </button>
          <SnapBookPageButton
            subject={context.subjectName}
            topic={context.topicName}
            buttonLabel="Snap Book Page"
            onSaveToNotes={handleSaveBookDoubt}
          />
          <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('high_yield')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'high_yield' ? 'clay-mint shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            High-Yield
          </button>
          <button
            onClick={() => setActiveTab('textbook')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'textbook' ? 'clay-mint shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Textbook Core
          </button>
          <button
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'checklist' ? 'clay-mint shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Checklist
          </button>
          </div>
        </div>
      </div>

      <AiActionStatus action={notesAction} />

      {/* Full Chapter Mode: KP Textbook Board Numbered Sequence Roadmap */}
      {isFullChapter && chapterSequence.length > 0 && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-[#FFB703]/40 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFB703] text-[#141416]">
                {context.classLevel || '12th'} KP Textbook Board / BISE Swat Sequence
              </span>
              <h3 className="text-base font-extrabold text-white mt-1.5">
                {context.chapterName} — Complete Chapter Roadmap ({chapterSequence.length} Sections)
              </h3>
            </div>
            <button
              type="button"
              onClick={loadCustomNotes}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
            >
              Regenerate Roadmap
            </button>
          </div>

          <div className="space-y-3">
            {chapterSequence.map((sec, idx) => (
              <div
                key={`${sec.headingNumber}_${idx}`}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-[#22C997]/40 transition-colors space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-[#22C997] text-[#141416] text-xs font-black tabular-nums shrink-0">
                      {sec.headingNumber || `${idx + 1}`}
                    </span>
                    <h4 className="text-sm font-bold text-white truncate">{sec.title}</h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAskTutor(`Teach me section "${sec.headingNumber} ${sec.title}" from ${context.classLevel || '12th'} KP Board ${context.subjectName} chapter "${context.chapterName}" with clear examples and exam traps.`)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#BCA7FF] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>Ask Tutor</span>
                    </button>
                    {onDeepDiveSection && (
                      <button
                        type="button"
                        onClick={() => onDeepDiveSection(sec.title)}
                        className="px-3 py-1.5 rounded-lg clay-pill-marigold text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Deep-Dive This Section</span>
                      </button>
                    )}
                  </div>
                </div>

                {sec.summary && (
                  <div className="text-xs text-slate-300 leading-relaxed">
                    <FormattedMathContent content={sec.summary} />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 text-[11px]">
                  {sec.subtopics && sec.subtopics.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80">
                      <span className="font-bold text-[#22C997] block mb-1">Sub-topics</span>
                      <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                        {sec.subtopics.map((st, i) => <li key={i}>{st}</li>)}
                      </ul>
                    </div>
                  )}
                  {sec.keyFormulas && sec.keyFormulas.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80">
                      <span className="font-bold text-[#FFB703] block mb-1">Formulas & Equations</span>
                      <ul className="space-y-1 text-slate-200">
                        {sec.keyFormulas.map((fm, i) => (
                          <li key={i}><FormattedMathContent content={fm} /></li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {sec.derivations && sec.derivations.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80">
                      <span className="font-bold text-[#BCA7FF] block mb-1">Key Derivations / Mechanisms</span>
                      <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                        {sec.derivations.map((dv, i) => <li key={i}>{dv}</li>)}
                      </ul>
                    </div>
                  )}
                  {sec.examples && sec.examples.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80">
                      <span className="font-bold text-[#FF5A6E] block mb-1">Textbook Examples & Exam Traps</span>
                      <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                        {sec.examples.map((ex, i) => <li key={i}>{ex}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Book Doubts (Synced in stageData.notes) */}
      {savedBookDoubts.length > 0 && (
        <div className="p-5 rounded-2xl bg-[#BCA7FF]/12 border border-[#BCA7FF]/30 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#141416] dark:text-[#BCA7FF]" />
              <span>Saved Book Doubts ({savedBookDoubts.length})</span>
            </h4>
            <span className="text-[10px] text-[#141416] dark:text-[#BCA7FF]/80">Synced across devices</span>
          </div>
          <div className="space-y-2.5">
            {savedBookDoubts.map((doubt, idx) => {
              const match = doubt.match(/^\[(Book Doubt[^\]]*)\]\s*([\s\S]*)$/);
              const badge = match ? match[1] : 'Book Doubt';
              const body = match ? match[2] : doubt;
              return (
                <div key={idx} className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-[#BCA7FF]/25 text-[#141416] dark:text-[#BCA7FF]">
                    {badge}
                  </span>
                  <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    <FormattedMathContent content={body} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === 'high_yield' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {keyPoints.map((point, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-[#22C997]/40 transition-all space-y-2 shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#22C997]/25 text-[#141416] dark:text-[#22C997]">
                    High-Yield Rule #{idx + 1}
                  </span>
                  <button
                    onClick={() => onAskTutor(`Explain this key exam point about ${context.topicName}: "${point}"`)}
                    className="text-[11px] text-[#141416] dark:text-[#BCA7FF] hover:text-[#141416] dark:text-[#BCA7FF] font-bold flex items-center gap-1"
                    title="Ask Tutor to explain this point"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>Clarify</span>
                  </button>
                </div>
                <div className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  <FormattedMathContent content={point} />
                </div>
              </div>
            ))}
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#141416] dark:text-[#22C997]" />
              <span>Syllabus Weightage & Priority Rank</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-slate-400 block text-[10px]">Subject</span>
                <strong className="text-white font-bold">{context.subjectName}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-slate-400 block text-[10px]">Unit / Chapter</span>
                <strong className="text-white font-bold">{context.chapterName}</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-slate-400 block text-[10px]">Exam Weightage</span>
                <strong className="text-[#141416] dark:text-[#22C997] font-bold">{syllabusEntry?.weightagePercentage || 6}%</strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-slate-400 block text-[10px]">Past Paper Frequency</span>
                <strong className="text-[#141416] dark:text-[#BCA7FF] font-bold">Extremely High</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'textbook' && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#141416] dark:text-[#22C997]" />
            <span>PMDC & Provincial Textbook Standards</span>
          </h3>
          <p className="text-xs text-slate-400">
            Authoritative textbook concepts aligned with UHS, NUMS, SZABMU, KMU & Sindh MDCAT standards.
          </p>

          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-200 leading-relaxed space-y-3">
            <p>
              When preparing <strong>{context.topicName}</strong> for the NMDCAT, examiners place heavy emphasis on:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-300 pl-2">
              <li>Exact textbook definitions and terminological distinctions.</li>
              <li>Exceptions to generalized rules and boundary conditions.</li>
              <li>Mathematical formulas, variable dependencies, and graphic trends.</li>
              <li>Direct factual recall from Punjab, Sindh, KPK, and Federal Board textbooks.</li>
            </ul>
          </div>

          <button
            onClick={() => onAskTutor(`Give me a detailed textbook summary of ${context.topicName} comparing Punjab, Sindh, and Federal Board syllabus points.`)}
            className="w-full py-2.5 px-4 rounded-xl clay-pill-marigold font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Generate Full Multi-Board Comparison Note</span>
          </button>
        </div>
      )}

      {activeTab === 'checklist' && (
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#141416] dark:text-[#22C997]" />
            <span>Mastery Revision Checklist</span>
          </h3>
          <p className="text-xs text-slate-400">
            Verify you have mastered all essential dimensions of {context.topicName}:
          </p>

          <div className="space-y-2.5">
            {[
              `Understood the core definition and physical/biological principle of ${context.topicName}`,
              `Memorized all formulas, units, or chemical equations`,
              `Identified common NMDCAT examiner distractors and exceptions`,
              `Practiced at least 10 database MCQs with >80% accuracy`,
              `Reviewed flashcards with active recall`
            ].map((item, idx) => (
              <label
                key={idx}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/70 border border-slate-700/60 text-xs text-slate-200 cursor-pointer hover:bg-slate-800 transition-colors"
              >
                <input type="checkbox" className="w-4 h-4 accent-emerald-500 rounded" />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Completion Footer */}
      <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        <button
          onClick={onToggleComplete}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            isCompleted
              ? 'bg-[#22C997]/25 text-[#141416] dark:text-[#22C997] border border-[#22C997]/40 shadow-md'
              : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {isCompleted ? 'Smart Notes Stage Completed ✓' : 'Mark Smart Notes as Complete'}
        </button>

        {onNavigateStage && getNextStage(context.subjectName, 'notes') && (
          <button
            onClick={() => onNavigateStage(getNextStage(context.subjectName, 'notes'))}
            className="px-4 py-2 rounded-xl clay-pill-marigold text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Next: Core Aids</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
