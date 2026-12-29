import React, { useState } from 'react';
import { PrismMCQ } from './prismTypes';
import { PrismConflictBadge } from './PrismConflictBadge';
import { FormattedMathContent } from '../FormattedMathContent';
import { MCQQuestion, SavedMistake, ExamAttempt, SubjectType } from '../../types';
import { 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  RotateCcw, 
  Bookmark, 
  Brain, 
  AlertTriangle, 
  Loader2, 
  ArrowRight, 
  ChevronRight,
  ShieldCheck,
  Zap,
  BookOpen
} from 'lucide-react';
import { saveMistakeToFirestore, saveExamAttemptToFirestore } from '../../lib/firestoreService';
import { aiFetch, getAiFriendlyMessage } from '../../lib/aiRequest';
import type { User } from '../../lib/firebase';

interface PrismQuizRunnerProps {
  questions: PrismMCQ[];
  topic: string;
  subject: SubjectType;
  savedMistakes?: SavedMistake[];
  setSavedMistakes?: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  firebaseUser?: User | null;
  setExamHistory?: React.Dispatch<React.SetStateAction<ExamAttempt[]>>;
  onSignIn?: () => void;
  onResetQuiz?: () => void;
}

export const PrismQuizRunner: React.FC<PrismQuizRunnerProps> = ({
  questions,
  topic,
  subject,
  savedMistakes = [],
  setSavedMistakes,
  firebaseUser,
  setExamHistory,
  onSignIn,
  onResetQuiz
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [savedMistakeIds, setSavedMistakeIds] = useState<Record<number, boolean>>({});
  const [analyzingIndex, setAnalyzingIndex] = useState<number | null>(null);
  const [analyses, setAnalyses] = useState<Record<number, any>>({});
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  if (!questions || questions.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400">
        No PRISM questions available for this topic.
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const totalQ = questions.length;
  const answeredCount = Object.keys(userAnswers).length;

  const handleSelectOption = (optionIdx: number) => {
    if (isSubmitted) return;
    setUserAnswers(prev => ({ ...prev, [currentIndex]: optionIdx }));
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctIndex) {
        correct++;
      }
    });
    return {
      correct,
      total: questions.length,
      percentage: Math.round((correct / questions.length) * 100)
    };
  };

  const handleSubmitQuiz = async () => {
    setIsSubmitted(true);
    const scoreData = calculateScore();

    const attempt: ExamAttempt = {
      id: `prism_exam_${Date.now()}`,
      date: new Date().toISOString(),
      dateCompleted: new Date().toISOString(),
      title: `PRISM Verified Quiz: ${topic}`,
      examTitle: `PRISM - ${subject} - ${topic}`,
      subject: subject,
      totalQuestions: scoreData.total,
      score: scoreData.correct,
      totalMarks: scoreData.total,
      percentage: scoreData.percentage,
      timeSpentSeconds: 60,
      negativeMarking: false,
      subjectBreakdown: {
        Biology: { correct: 0, incorrect: 0, unattempted: 0, total: 0 },
        Chemistry: { correct: 0, incorrect: 0, unattempted: 0, total: 0 },
        Physics: { correct: 0, incorrect: 0, unattempted: 0, total: 0 },
        English: { correct: 0, incorrect: 0, unattempted: 0, total: 0 },
        'Logical Reasoning': { correct: 0, incorrect: 0, unattempted: 0, total: 0 },
        [subject]: {
          correct: scoreData.correct,
          incorrect: scoreData.total - scoreData.correct,
          unattempted: scoreData.total - answeredCount,
          total: scoreData.total
        }
      },
      userAnswers: Object.entries(userAnswers).reduce((acc, [idx, val]) => {
        const qId = questions[Number(idx)]?.id || `q_${idx}`;
        acc[qId] = val;
        return acc;
      }, {} as Record<string, number>),
      mode: 'Untimed'
    };

    if (setExamHistory) {
      setExamHistory(prev => [attempt, ...prev]);
    }

    if (firebaseUser) {
      try {
        await saveExamAttemptToFirestore(firebaseUser.uid, attempt);
      } catch (err) {
        console.warn('Failed to save PRISM exam attempt to Firestore', err);
      }
    }
  };

  const handleSaveToMistakeVault = async (questionIdx: number) => {
    const q = questions[questionIdx];
    const userSelected = userAnswers[questionIdx];
    if (userSelected === undefined) return;

    const mistakeId = `mistake_prism_${Date.now()}_${questionIdx}`;
    const newMistake: SavedMistake = {
      questionId: mistakeId,
      question: {
        id: mistakeId,
        subject: subject,
        chapter: q.chapter || topic,
        topic: q.topic || topic,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        difficulty: q.difficulty || 'Medium',
        type: 'Standard',
        verificationStatus: 'VERIFIED',
        sourceReference: `PRISM Source Verified: ${q.sourceClaimIds?.join(', ') || 'Claim Audited'}`
      },
      wrongAnswerIndex: userSelected,
      dateAdded: new Date().toISOString(),
      notes: analyses[questionIdx]?.whyYouWereWrong || q.examTrap || 'PRISM Conceptual Trap',
      isResolved: false,
      errorPattern: 'Conceptual Gap'
    };

    if (setSavedMistakes) {
      setSavedMistakes(prev => [newMistake, ...prev]);
    }

    setSavedMistakeIds(prev => ({ ...prev, [questionIdx]: true }));

    if (firebaseUser) {
      try {
        await saveMistakeToFirestore(firebaseUser.uid, newMistake);
      } catch (err) {
        console.warn('Failed to save mistake to Firestore', err);
      }
    }
  };

  const handleAnalyzeWrongAnswer = async (questionIdx: number) => {
    const q = questions[questionIdx];
    const userSelected = userAnswers[questionIdx];
    if (userSelected === undefined || userSelected === q.correctIndex) return;

    setAnalyzingIndex(questionIdx);
    setAnalysisError(null);

    try {
      const data = await aiFetch<{ success?: boolean; analysis?: any }>('/api/analyze-wrong-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q.question,
          options: q.options,
          correctAnswer: ['A', 'B', 'C', 'D'][q.correctIndex],
          userAnswer: ['A', 'B', 'C', 'D'][userSelected],
          explanation: q.explanation,
          topic: topic,
          subject: subject
        })
      });

      if (data.success && data.analysis) {
        setAnalyses(prev => ({ ...prev, [questionIdx]: data.analysis }));
      } else {
        throw new Error('Failed to analyze misconception');
      }
    } catch (err: any) {
      setAnalysisError(getAiFriendlyMessage(err) || err.message || 'AI wrong answer analysis failed');
    } finally {
      setAnalyzingIndex(null);
    }
  };

  const scoreInfo = calculateScore();

  return (
    <div className="space-y-6">
      {/* Quiz Top Navigation Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#BCA7FF]/20 text-[#141416] dark:text-[#BCA7FF] border border-[#BCA7FF]/30 flex items-center justify-center">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">PRISM Verified Practice Drill</h3>
            <p className="text-[11px] text-slate-400">{subject} &bull; {topic}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Question pagination pills */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-[240px] sm:max-w-none no-scrollbar">
            {questions.map((q, idx) => {
              const isAnswered = userAnswers[idx] !== undefined;
              const isCurrent = currentIndex === idx;
              let btnClass = 'bg-slate-950 text-slate-400 border-slate-800';

              if (isSubmitted) {
                const isCorrect = userAnswers[idx] === q.correctIndex;
                btnClass = isCorrect ? 'bg-emerald-500/20 text-[#141416] dark:text-[#22C997] border-[#22C997]/40' : 'bg-rose-500/20 text-[#FF5A6E] border-[#FF5A6E]/40';
              } else if (isCurrent) {
                btnClass = 'bg-[#22C997] text-slate-950 font-bold border-[#22C997]';
              } else if (isAnswered) {
                btnClass = 'bg-[#BCA7FF]/25 text-[#141416] dark:text-[#BCA7FF] border-[#BCA7FF]/40';
              }

              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-7 h-7 rounded-lg text-xs font-bold border transition-all shrink-0 ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {!isSubmitted ? (
            <button
              onClick={handleSubmitQuiz}
              disabled={answeredCount === 0}
              className="px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold rounded-xl text-xs shadow-md hover:scale-105 transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              Submit ({answeredCount}/{totalQ})
            </button>
          ) : (
            <button
              onClick={() => {
                setIsSubmitted(false);
                setUserAnswers({});
                setAnalyses({});
                if (onResetQuiz) onResetQuiz();
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>

      {/* Result Card when Submitted */}
      {isSubmitted && (
        <div className="bg-gradient-to-br from-[#BCA7FF] via-slate-900 to-slate-950 border border-[#BCA7FF]/30 rounded-2xl p-5 shadow-2xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold text-[#141416] dark:text-[#BCA7FF] uppercase tracking-widest">Performance Summary</span>
              <h4 className="text-xl font-black text-white mt-0.5">
                Score: {scoreInfo.correct} / {scoreInfo.total} ({scoreInfo.percentage}%)
              </h4>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <span className="text-[#141416] dark:text-[#22C997] font-bold">{scoreInfo.correct} Correct</span>
                <span className="text-slate-500 mx-1.5">&bull;</span>
                <span className="text-[#FF5A6E] font-bold">{scoreInfo.total - scoreInfo.correct} Incorrect</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Question Display Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#22C997]/15 border border-[#22C997]/30 text-[#141416] dark:text-[#22C997] text-xs font-extrabold">
              Question {currentIndex + 1} of {totalQ}
            </span>
            <PrismConflictBadge status={currentQ.knowledgeStatus} size="sm" />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>Difficulty: <strong className="text-slate-200">{currentQ.difficulty}</strong></span>
          </div>
        </div>

        {/* Question Text */}
        <div className="text-base font-bold text-slate-100 leading-relaxed">
          <FormattedMathContent content={currentQ.question} />
        </div>

        {/* Options List */}
        <div className="space-y-2.5">
          {currentQ.options.map((optText, optIdx) => {
            const letter = ['A', 'B', 'C', 'D'][optIdx];
            const isSelected = userAnswers[currentIndex] === optIdx;
            const isCorrect = currentQ.correctIndex === optIdx;

            let optionStyle = 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-200';

            if (isSubmitted) {
              if (isCorrect) {
                optionStyle = 'bg-emerald-500/10 border-[#22C997] text-emerald-200 font-semibold';
              } else if (isSelected && !isCorrect) {
                optionStyle = 'bg-rose-500/10 border-[#FF5A6E] text-rose-200 line-through';
              } else {
                optionStyle = 'bg-slate-950/60 border-slate-900 text-slate-400 opacity-60';
              }
            } else if (isSelected) {
              optionStyle = 'bg-[#22C997]/20 border-[#22C997] text-white font-bold shadow-md';
            }

            return (
              <div
                key={optIdx}
                onClick={() => handleSelectOption(optIdx)}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer text-xs transition-all ${optionStyle}`}
              >
                <span className="w-5 h-5 rounded-md bg-slate-900 border border-slate-700 flex items-center justify-center font-bold shrink-0 text-[11px]">
                  {letter}
                </span>
                <div className="flex-1 mt-0.5 leading-relaxed">
                  <FormattedMathContent content={optText} />
                </div>
                {isSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-[#141416] dark:text-[#22C997] shrink-0 mt-0.5" />}
                {isSubmitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-[#FF5A6E] shrink-0 mt-0.5" />}
              </div>
            );
          })}
        </div>

        {/* Post-Submission Explanations & Mistake Vault Actions */}
        {isSubmitted && (
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-[#141416] dark:text-[#22C997] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Verified Scientific Explanation:
              </span>
              <div className="text-slate-300 leading-relaxed">
                <FormattedMathContent content={currentQ.explanation} />
              </div>

              {currentQ.examTrap && (
                <div className="mt-2 p-2.5 rounded-lg bg-amber-500/10 border border-[#FFB703]/30 text-[#141416] dark:text-[#FFB703] text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <strong>Common Distractor Trap: </strong>
                    <FormattedMathContent content={currentQ.examTrap} className="inline" />
                  </div>
                </div>
              )}
            </div>

            {/* Wrong Answer Analysis & Save to Mistake Vault */}
            {userAnswers[currentIndex] !== currentQ.correctIndex && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => handleAnalyzeWrongAnswer(currentIndex)}
                  disabled={analyzingIndex === currentIndex}
                  className="px-4 py-2 clay-pill-marigold font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg transition-all disabled:opacity-50"
                >
                  {analyzingIndex === currentIndex ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                  <span>Why Was I Wrong?</span>
                </button>

                <button
                  onClick={() => handleSaveToMistakeVault(currentIndex)}
                  disabled={savedMistakeIds[currentIndex]}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                    savedMistakeIds[currentIndex]
                      ? 'bg-[#22C997]/25 text-[#141416] dark:text-[#22C997] border-[#22C997]/40'
                      : 'bg-rose-500/10 hover:bg-[#FF5A6E]/25 text-[#141416] dark:text-[#FF5A6E] border-[#FF5A6E]/30'
                  }`}
                >
                  <Bookmark className="w-4 h-4" />
                  <span>{savedMistakeIds[currentIndex] ? 'Saved to Mistake Vault' : 'Add to Mistake Vault'}</span>
                </button>
              </div>
            )}

            {/* Render Misconception Analysis Breakdown */}
            {analyses[currentIndex] && (
              <div className="bg-[#BCA7FF]/12 border border-[#BCA7FF]/40 rounded-xl p-4 space-y-3 text-xs">
                <h5 className="font-bold text-[#141416] dark:text-[#BCA7FF] flex items-center gap-2 text-sm">
                  <Brain className="w-4 h-4" />
                  Misconception Breakdown & Revision Path
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1">
                    <span className="font-bold text-[#FF5A6E] block">Identified Misconception:</span>
                    <FormattedMathContent content={analyses[currentIndex].whyYouWereWrong} className="text-slate-300" />
                  </div>
                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1">
                    <span className="font-bold text-[#141416] dark:text-[#22C997] block">Actual Scientific Rule:</span>
                    <FormattedMathContent content={analyses[currentIndex].correctConcept} className="text-slate-300" />
                  </div>
                </div>
                {analyses[currentIndex].recommendedRevision && (
                  <div className="bg-[#BCA7FF]/20 p-2.5 rounded-lg border border-[#BCA7FF]/30 text-[#141416] dark:text-[#BCA7FF] text-[11px]">
                    <strong>Target Revision: </strong>
                    <FormattedMathContent content={analyses[currentIndex].recommendedRevision} className="inline" />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Question Footer Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            className="px-3.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 text-xs font-semibold"
          >
            Previous
          </button>

          <button
            onClick={() => setCurrentIndex(prev => Math.min(totalQ - 1, prev + 1))}
            disabled={currentIndex === totalQ - 1}
            className="px-4 py-1.5 rounded-lg bg-[#22C997] text-slate-950 font-bold hover:bg-[#22C997]/20 disabled:opacity-40 text-xs flex items-center gap-1"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

