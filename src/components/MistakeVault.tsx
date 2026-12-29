import React, { useState } from 'react';
import { SavedMistake, SubjectType } from '../types';
import { 
  Bookmark, 
  CheckCircle2, 
  Trash2, 
  RotateCcw, 
  Check, 
  XCircle, 
  FileText,
  Filter,
  Sparkles,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { FormattedMathContent } from './FormattedMathContent';
import { NoCalcTrickBox } from './NoCalcTrickBox';
import { dispatchAppAction } from '../utils/appActions';
import { removeMistakeFromFirestore } from '../lib/firestoreService';
import { auth } from '../lib/firebase';
import { advanceSrsSchedule, isMistakeDue } from '../utils/srsScheduler';

interface MistakeVaultProps {
  savedMistakes: SavedMistake[];
  setSavedMistakes: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  setActiveTab: (tab: string) => void;
}

export const MistakeVault: React.FC<MistakeVaultProps> = ({
  savedMistakes,
  setSavedMistakes,
  setActiveTab,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('unresolved');
  
  // Re-Test Session State — Scoped & Isolated
  const [retestMode, setRetestMode] = useState<boolean>(false);
  const [retestQueue, setRetestQueue] = useState<SavedMistake[]>([]);
  const [retestIndex, setRetestIndex] = useState<number>(0);
  const [retestAnswers, setRetestAnswers] = useState<Record<string, number>>({});
  const [isProcessingAnswer, setIsProcessingAnswer] = useState<boolean>(false);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState<string>('');

  const filteredMistakes = savedMistakes.filter(m => {
    const matchesSub = subjectFilter === 'All' || m.question.subject === subjectFilter;
    const matchesStatus = statusFilter === 'all' || 
                          (statusFilter === 'due' && isMistakeDue(m)) ||
                          (statusFilter === 'unresolved' && !m.isResolved) || 
                          (statusFilter === 'resolved' && m.isResolved);
    return matchesSub && matchesStatus;
  });

  const toggleResolve = (id: string) => {
    setSavedMistakes(prev => prev.map(m => m.questionId === id ? { ...m, isResolved: !m.isResolved } : m));
  };

  const deleteMistake = (id: string) => {
    setSavedMistakes(prev => prev.filter(m => m.questionId !== id));
    if (auth.currentUser?.uid) {
      removeMistakeFromFirestore(auth.currentUser.uid, id);
    }
  };

  const handleSaveNote = (id: string) => {
    setSavedMistakes(prev => prev.map(m => m.questionId === id ? { ...m, notes: noteText } : m));
    setEditingNoteId(null);
    setNoteText('');
  };

  // ----------------------------------------------------
  // Re-test Session Controls (Frozen Queue & ID-Scoped)
  // ----------------------------------------------------
  const handleStartRetest = () => {
    if (filteredMistakes.length === 0) return;
    setRetestQueue([...filteredMistakes]);
    setRetestIndex(0);
    setRetestAnswers({});
    setIsProcessingAnswer(false);
    setRetestMode(true);
  };

  const handleExitRetest = () => {
    setRetestMode(false);
    setRetestQueue([]);
    setRetestAnswers({});
    setRetestIndex(0);
    setIsProcessingAnswer(false);
  };

  const currentRetestItem = retestQueue[retestIndex];
  const currentQuestionId = currentRetestItem?.questionId || currentRetestItem?.question?.id || `q_${retestIndex}`;
  const userChoice = currentRetestItem ? retestAnswers[currentQuestionId] : undefined;
  const isRetestAnswered = userChoice !== undefined;

  const handleAnswerRetest = (optIdx: number) => {
    if (!currentRetestItem || isRetestAnswered || isProcessingAnswer) return;

    setIsProcessingAnswer(true);
    const qId = currentQuestionId;

    // Atomically record user choice keyed by questionId (never by array index)
    setRetestAnswers(prev => ({ ...prev, [qId]: optIdx }));

    // Advance Anki-style SRS schedule (1d -> 3d -> 7d -> 14d) on recall
    const wasCorrect = optIdx === currentRetestItem.question.correctIndex;
    setSavedMistakes(prev =>
      prev.map(m =>
        m.questionId === currentRetestItem.questionId ? advanceSrsSchedule(m, wasCorrect) : m
      )
    );

    setIsProcessingAnswer(false);
  };

  const handleNextRetestQuestion = () => {
    if (retestIndex < retestQueue.length - 1) {
      setRetestIndex(prev => prev + 1);
      setIsProcessingAnswer(false);
    } else {
      setRetestMode(false);
      setRetestQueue([]);
      alert('Re-test completed! You have practiced all questions in this session.');
    }
  };

  const handlePrevRetestQuestion = () => {
    if (retestIndex > 0) {
      setRetestIndex(prev => prev - 1);
      setIsProcessingAnswer(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden rounded-[28px] border border-[#FFB703]/20 bg-gradient-to-br from-amber-950/80 via-slate-900 to-slate-950 p-6 shadow-[0_24px_80px_-32px_rgba(245,158,11,0.35)]">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[#141416] dark:text-[#FFB703] text-[11px] font-semibold uppercase tracking-[0.25em]">
            <Bookmark className="w-4 h-4" />
            <span>Personal Error Revision Log</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            NMDCAT Mistake Vault
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Every error is a stepping stone to a top medical college score. Re-test your mistakes until 100% accuracy.
          </p>
        </div>

        {filteredMistakes.length > 0 && !retestMode && (
          <button
            onClick={handleStartRetest}
            className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all w-full sm:w-auto justify-center"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Re-Test Saved Mistakes ({filteredMistakes.length})</span>
          </button>
        )}
      </div>

      {/* Retest Quiz Mode */}
      {retestMode && currentRetestItem && (
        <div 
          key={currentQuestionId}
          className="bg-slate-900/90 p-6 sm:p-8 rounded-2xl border border-[#FFB703]/30 shadow-xl max-w-2xl mx-auto space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-bold text-[#141416] dark:text-[#FFB703]">
              Mistake Re-Test: Question {retestIndex + 1} of {retestQueue.length}
            </span>
            <button
              onClick={handleExitRetest}
              className="text-xs text-slate-400 hover:text-white"
            >
              Exit Re-Test
            </button>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-[#141416] dark:text-[#22C997] border border-slate-700">
              {currentRetestItem.question.subject}
            </span>
            <div className="text-base font-bold text-white leading-relaxed">
              <FormattedMathContent content={currentRetestItem.question.question} />
            </div>
          </div>

          <div className="space-y-3">
            {currentRetestItem.question.options.map((opt, optIdx) => {
              const isSelected = userChoice === optIdx;
              const isCorrect = optIdx === currentRetestItem.question.correctIndex;

              let btnStyle = 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:border-slate-600';
              if (isRetestAnswered) {
                if (isCorrect) btnStyle = 'bg-emerald-500/20 border-[#22C997] text-emerald-200 font-semibold';
                else if (isSelected) btnStyle = 'bg-rose-500/20 border-[#FF5A6E] text-rose-200 font-semibold';
                else btnStyle = 'bg-slate-800/40 border-slate-800 text-slate-500';
              }

              return (
                <button
                  key={optIdx}
                  onClick={() => handleAnswerRetest(optIdx)}
                  disabled={isRetestAnswered || isProcessingAnswer}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border text-xs sm:text-sm text-left transition-all ${btnStyle}`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="shrink-0 font-bold">{String.fromCharCode(65 + optIdx)}.</span>
                    <div className="flex-1 min-w-0">
                      <FormattedMathContent content={opt} className="inline-block" />
                    </div>
                  </div>
                  {isRetestAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-[#141416] dark:text-[#22C997] shrink-0 ml-2" />}
                  {isRetestAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-[#FF5A6E] shrink-0 ml-2" />}
                </button>
              );
            })}
          </div>

          {isRetestAnswered && (
            <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700/50 space-y-2 text-xs">
              <div className="font-bold text-[#141416] dark:text-[#22C997]">Explanation:</div>
              <FormattedMathContent content={currentRetestItem.question.explanation} className="text-slate-300 leading-relaxed" />
            </div>
          )}

          {isRetestAnswered && (
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={handlePrevRetestQuestion}
                disabled={retestIndex === 0}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                onClick={handleNextRetestQuestion}
                className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl clay-marigold font-bold text-xs hover:bg-amber-400 transition-colors"
              >
                <span>{retestIndex < retestQueue.length - 1 ? 'Next Question' : 'Finish Re-Test'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filter controls */}
      {!retestMode && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-3 shadow-inner">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
              >
                <option value="All">All Subjects</option>
                <option value="Biology">Biology</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Physics">Physics</option>
                <option value="English">English</option>
                <option value="Logical Reasoning">Logical Reasoning</option>
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="unresolved">Unresolved Errors</option>
              <option value="resolved">Mastered Errors</option>
              <option value="all">All Vault Items</option>
            </select>
          </div>

          {/* Mistakes Cards List */}
          <div className="space-y-4">
            {filteredMistakes.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-400 text-xs">
                No saved mistakes found. Keep practicing! When you answer an MCQ incorrectly during practice or mock exams, click "Save to Mistake Vault".
              </div>
            ) : (
              filteredMistakes.map(item => (
                <div
                  key={item.questionId}
                  className={`bg-slate-900/90 p-5 rounded-2xl border transition-all space-y-4 ${
                    item.isResolved ? 'border-slate-800 opacity-60' : 'border-slate-800 hover:border-[#FFB703]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-[#141416] dark:text-[#FFB703] border border-slate-700">
                          {item.question.subject}
                        </span>
                        <span className="text-[10px] text-slate-500">Added: {item.dateAdded}</span>
                      </div>
                      <div className="font-semibold text-slate-100 text-sm">
                        <FormattedMathContent content={item.question.question} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleResolve(item.questionId)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                          item.isResolved
                            ? 'bg-[#22C997]/25 text-[#141416] dark:text-[#22C997] border border-[#22C997]/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{item.isResolved ? 'Mastered' : 'Mark Mastered'}</span>
                      </button>

                      <button
                        onClick={() => deleteMistake(item.questionId)}
                        className="p-1.5 text-slate-500 hover:text-[#FF5A6E] rounded-lg bg-slate-800/60 hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Options Overview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {item.question.options.map((opt, oIdx) => {
                      let optStyle = 'bg-slate-800/40 text-slate-400 border-slate-800';
                      if (oIdx === item.question.correctIndex) optStyle = 'bg-[#22C997]/25 text-[#141416] dark:text-[#22C997] border-[#22C997]/50 font-semibold';
                      if (oIdx === item.wrongAnswerIndex) optStyle = 'bg-[#FF5A6E]/25 text-[#141416] dark:text-[#FF5A6E] border-[#FF5A6E]/50 font-semibold';

                      return (
                        <div key={oIdx} className={`p-2.5 rounded-lg border flex items-center gap-2 ${optStyle}`}>
                          <span className="shrink-0 font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                          <div className="flex-1 min-w-0">
                            <FormattedMathContent content={opt} className="inline-block" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation */}
                  <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50 text-xs text-slate-300 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="font-bold text-[#141416] dark:text-[#FFB703]">Scientific Reason:</span>
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-[10px] text-slate-400 mr-0.5">Error Tag:</span>
                        {(['Concept Gap', 'Silly Error', 'Formula/Unit', 'Calc Error'] as const).map((tag) => {
                          const normalizedCurrent =
                            item.errorPattern === 'Conceptual Gap'
                              ? 'Concept Gap'
                              : item.errorPattern === 'Calculation Mistake'
                              ? 'Calc Error'
                              : item.errorPattern === 'Misread Question' || item.errorPattern === 'Time Rush'
                              ? 'Silly Error'
                              : item.errorPattern;
                          const isSelected = normalizedCurrent === tag;
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                setSavedMistakes(prev =>
                                  prev.map(m =>
                                    m.questionId === item.questionId ? { ...m, errorPattern: tag } : m
                                  )
                                );
                              }}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'clay-lavender border-[#BCA7FF]'
                                  : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-[#BCA7FF]'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <FormattedMathContent content={item.question.explanation} className="leading-relaxed" />
                    <NoCalcTrickBox
                      subject={item.question.subject}
                      questionText={item.question.question}
                      explanation={item.question.explanation}
                    />
                  </div>

                  {/* Personal Study Notes */}
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    {editingNoteId === item.questionId ? (
                      <div className="flex gap-2 w-full">
                        <input
                          type="text"
                          placeholder="Add personal study note or trap reminder..."
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-[#FFB703]"
                        />
                        <button
                          onClick={() => handleSaveNote(item.questionId)}
                          className="px-3 py-1.5 clay-marigold font-bold text-xs rounded-lg hover:bg-amber-400"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs text-slate-400">
                        <span className="italic">{item.notes ? `Note: "${item.notes}"` : 'No study notes added yet.'}</span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              const correctOpt = item.question.options?.[item.question.correctIndex] || '';
                              const wrongOpt = item.wrongAnswerIndex >= 0 ? (item.question.options?.[item.wrongAnswerIndex] || '') : '';
                              const prompt = `I missed this ${item.question.subject} NMDCAT question:\n"${item.question.question}"\n${wrongOpt ? `I chose: "${wrongOpt}"\n` : ''}Correct answer: "${correctOpt}"\nPlease explain why the correct option is right, why my choice was a trap, and give me 1 quick memory hook.`;
                              dispatchAppAction('ask_ai_tutor_prompt', {
                                subject: item.question.subject,
                                prompt
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg clay-pill-marigold font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <span>Ask AI Tutor</span>
                          </button>
                          <button
                            onClick={() => {
                              setEditingNoteId(item.questionId);
                              setNoteText(item.notes || '');
                            }}
                            className="text-[#141416] dark:text-[#FFB703] hover:underline text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{item.notes ? 'Edit Note' : 'Add Note'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};
