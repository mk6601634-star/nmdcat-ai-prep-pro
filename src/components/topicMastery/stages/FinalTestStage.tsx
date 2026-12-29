import React, { useState, useEffect, useRef } from 'react';
import { 
  Trophy, 
  CheckCircle2, 
  XCircle, 
  Timer, 
  ArrowRight, 
  RotateCcw, 
  Award, 
  HelpCircle, 
  Check, 
  AlertCircle,
  FileCheck,
  Zap,
  Sparkles
} from 'lucide-react';
import { TopicMasteryContext, TopicMasteryFinalTestResult } from '../../../types/topicMastery';
import { MCQQuestion, SavedMistake } from '../../../types';
import { filterDatabaseMCQsForTopic } from '../../../utils/topicMasteryUtils';
import { FormattedMathContent } from '../../FormattedMathContent';
import { NoCalcTrickBox } from '../../NoCalcTrickBox';
import { aiFetch } from '../../../lib/aiRequest';
import { useAiRequestAction } from '../../../lib/useAiRequestAction';
import { AiActionStatus } from '../../AiActionStatus';
import confetti from 'canvas-confetti';

interface FinalTestStageProps {
  context: TopicMasteryContext;
  questionBank: MCQQuestion[];
  finalTestResult?: TopicMasteryFinalTestResult;
  onCompleteTest: (result: TopicMasteryFinalTestResult) => void;
  onPracticeAgain: () => void;
  onAskTutor: (prompt: string) => void;
  savedMistakes?: SavedMistake[];
  setSavedMistakes?: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
}

export const FinalTestStage: React.FC<FinalTestStageProps> = ({
  context,
  questionBank,
  finalTestResult,
  onCompleteTest,
  onPracticeAgain,
  onAskTutor,
  savedMistakes = [],
  setSavedMistakes
}) => {
  const [testQuestions, setTestQuestions] = useState<MCQQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [addedAllWrong, setAddedAllWrong] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(!!finalTestResult);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState(0);
  const [questionTimeSeconds, setQuestionTimeSeconds] = useState<Record<number, number>>({});
  const [testStarted, setTestStarted] = useState<boolean>(!!finalTestResult);
  const timerRef = useRef<any>(null);
  const testAction = useAiRequestAction();

  // Filter 10 questions for final test
  useEffect(() => {
    if (finalTestResult && finalTestResult.questions && finalTestResult.questions.length > 0) {
      setTestQuestions(finalTestResult.questions);
      setUserAnswers(finalTestResult.userAnswers || {});
      setIsSubmitted(true);
      setTestStarted(true);
      return;
    }

    const matched = filterDatabaseMCQsForTopic(
      questionBank,
      context.subjectId,
      context.chapterName,
      context.topicName
    );

    if (matched && matched.length > 0) {
      const pool = matched.slice(0, 10);
      setTestQuestions(pool);
    } else {
      generateAiTestQuestions();
    }
  }, [questionBank, context.subjectId, context.chapterName, context.topicName, finalTestResult]);

  const generateAiTestQuestions = async () => {
    try {
      const data = await testAction.runRequest(
        async (signal) =>
          await aiFetch<{ questions?: any[] }>('/api/generate-quiz-simple', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subject: context.subjectName,
              topic: context.topicName,
              difficultyMode: 'ADVANCED',
              quantity: 10
            })
          }, { signal }),
        {
          pending: `Generating 10 comprehensive assessment questions for ${context.topicName}...`,
          success: 'Final assessment questions prepared.',
          cancelled: 'Question generation cancelled.',
          failure: 'Failed to generate assessment questions.'
        }
      );

      const qs = data.questions || [];
      if (qs.length > 0) {
        const optionLetters = ['A', 'B', 'C', 'D'];
        const mapped: MCQQuestion[] = qs.map((q: any, idx: number) => ({
          id: `ai_test_${Date.now()}_${idx}`,
          subject: context.subjectName as any,
          chapter: context.chapterName,
          topic: context.topicName,
          question: q.question,
          options: q.options || [],
          correctIndex: optionLetters.indexOf(q.correctAnswer) >= 0 ? optionLetters.indexOf(q.correctAnswer) : 0,
          explanation: q.explanation || '',
          difficulty: 'Hard',
          type: 'Standard',
          cognitiveLevel: 'Application'
        }));
        setTestQuestions(mapped);
      }
    } catch (err) {
      console.warn('Final test question generation error:', err);
    }
  };

  // Timer (overall + per-question pacing tracker)
  useEffect(() => {
    if (testStarted && !isSubmitted) {
      timerRef.current = setInterval(() => {
        setTimeSpentSeconds(s => s + 1);
        setQuestionTimeSeconds(prev => ({
          ...prev,
          [currentIndex]: (prev[currentIndex] || 0) + 1
        }));
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [testStarted, isSubmitted, currentIndex]);

  const handleStartTest = () => {
    setTestStarted(true);
    setCurrentIndex(0);
    setUserAnswers({});
    setTimeSpentSeconds(0);
    setQuestionTimeSeconds({});
    setIsSubmitted(false);
  };

  const handleSelectOption = (optIdx: number) => {
    if (isSubmitted) return;
    setUserAnswers(prev => ({ ...prev, [currentIndex]: optIdx }));
  };

  const handleSubmit = () => {
    if (isSubmitted) return;
    clearInterval(timerRef.current);
    setIsSubmitted(true);

    const correctCount = testQuestions.reduce((sum, q, i) => sum + (userAnswers[i] === q.correctIndex ? 1 : 0), 0);
    const percentage = testQuestions.length > 0 ? Math.round((correctCount / testQuestions.length) * 100) : 0;

    if (percentage >= 80) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }

    const result: TopicMasteryFinalTestResult = {
      attemptId: `final_test_${Date.now()}`,
      score: correctCount,
      totalQuestions: testQuestions.length,
      percentage,
      timeSpentSeconds,
      completedAt: new Date().toISOString(),
      userAnswers,
      questions: testQuestions
    };

    onCompleteTest(result);
  };

  const currentQ = testQuestions[currentIndex];
  const answeredCount = Object.keys(userAnswers).length;

  // Full PMDC Exam Simulator keyboard shortcuts: A/B/C/D, Enter/Right, Left, M
  useEffect(() => {
    if (!testStarted || isSubmitted || testQuestions.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (key === 'a') setUserAnswers(prev => ({ ...prev, [currentIndex]: 0 }));
      else if (key === 'b') setUserAnswers(prev => ({ ...prev, [currentIndex]: 1 }));
      else if (key === 'c') setUserAnswers(prev => ({ ...prev, [currentIndex]: 2 }));
      else if (key === 'd') setUserAnswers(prev => ({ ...prev, [currentIndex]: 3 }));
      else if (key === 'm') {
        setMarkedForReview(prev => ({ ...prev, [currentIndex]: !prev[currentIndex] }));
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (currentIndex < testQuestions.length - 1) {
          e.preventDefault();
          setCurrentIndex(i => Math.min(testQuestions.length - 1, i + 1));
        }
      } else if (e.key === 'ArrowLeft') {
        if (currentIndex > 0) {
          e.preventDefault();
          setCurrentIndex(i => Math.max(0, i - 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [testStarted, isSubmitted, currentIndex, testQuestions.length]);

  const handleAddAllWrongToMistakes = () => {
    if (!setSavedMistakes) return;
    const wrongItems: SavedMistake[] = [];
    testQuestions.forEach((q, idx) => {
      const ans = userAnswers[idx];
      if (ans !== q.correctIndex) {
        const exists = savedMistakes.some(m => m.questionId === q.id || m.question.question === q.question);
        if (!exists) {
          wrongItems.push({
            questionId: q.id || `ft_wrong_${Date.now()}_${idx}`,
            question: q,
            wrongAnswerIndex: typeof ans === 'number' ? ans : -1,
            dateAdded: new Date().toISOString(),
            notes: `Missed in ${context.topicName} Final Mastery Test`,
            isResolved: false,
            errorPattern: 'Conceptual Gap',
            intervalDays: 1,
            nextReviewAt: new Date().toISOString(),
            reviewCount: 0
          });
        }
      }
    });
    if (wrongItems.length > 0) {
      setSavedMistakes(prev => [...wrongItems, ...prev]);
    }
    setAddedAllWrong(true);
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // 1. Initial Start Screen
  if (!testStarted && !isSubmitted) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-slate-900/90 border border-slate-800 text-center space-y-6 max-w-xl mx-auto shadow-2xl">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/20 border border-[#FFB703]/30 text-[#141416] dark:text-[#FFB703] flex items-center justify-center mx-auto shadow-lg">
          <Trophy className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white">Final Topic Mastery Assessment</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Test your comprehensive mastery on <strong className="text-[#141416] dark:text-[#FFB703]">{context.topicName}</strong>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-left">
          <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-[10px] text-slate-400 block font-semibold">Questions</span>
            <strong className="text-sm font-bold text-white">{testQuestions.length} MCQs</strong>
          </div>
          <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-[10px] text-slate-400 block font-semibold">Time Limit</span>
            <strong className="text-sm font-bold text-white">10 Mins</strong>
          </div>
          <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700/60">
            <span className="text-[10px] text-slate-400 block font-semibold">Passing Standard</span>
            <strong className="text-sm font-bold text-[#141416] dark:text-[#22C997]">&ge; 80%</strong>
          </div>
        </div>

        <AiActionStatus action={testAction} />

        {testQuestions.length === 0 && (
          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-400 space-y-3">
            <p className="font-semibold text-slate-300">No database questions in pool for this exact topic.</p>
            <p>Our medical AI generator can automatically prepare 10 challenging NMDCAT questions for your mastery test.</p>
            <button
              type="button"
              onClick={generateAiTestQuestions}
              disabled={testAction.loading}
              className="py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 mx-auto transition-all shadow-md cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{testAction.loading ? 'Generating 10 MCQs...' : 'Generate 10 Assessment MCQs Now'}</span>
            </button>
          </div>
        )}

        <button
          onClick={handleStartTest}
          disabled={testQuestions.length === 0 || testAction.loading}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-all shadow-xl shadow-amber-500/20 cursor-pointer disabled:cursor-not-allowed"
        >
          <Award className="w-4 h-4" />
          <span>{testQuestions.length > 0 ? 'Start Final Mastery Test Now' : testAction.loading ? 'Preparing Questions...' : 'Generate Questions to Start'}</span>
        </button>
      </div>
    );
  }

  // 2. Results Screen
  if (isSubmitted) {
    const finalScore = finalTestResult?.score ?? testQuestions.reduce((sum, q, i) => sum + (userAnswers[i] === q.correctIndex ? 1 : 0), 0);
    const totalQ = finalTestResult?.totalQuestions || testQuestions.length || 1;
    const finalPercent = finalTestResult?.percentage ?? Math.round((finalScore / totalQ) * 100);
    const isPassed = finalPercent >= 80;

    return (
      <div className="space-y-6">
        {/* Results Banner */}
        <div className={`p-6 sm:p-8 rounded-3xl border shadow-2xl text-center space-y-4 ${
          isPassed 
            ? 'bg-gradient-to-b from-emerald-950/80 via-slate-900 to-slate-950 border-[#22C997]/50' 
            : 'bg-gradient-to-b from-amber-950/80 via-slate-900 to-slate-950 border-[#FFB703]/50'
        }`}>
          <div className="w-16 h-16 rounded-3xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mx-auto shadow-inner">
            {isPassed ? (
              <Trophy className="w-8 h-8 text-[#141416] dark:text-[#22C997] animate-bounce" />
            ) : (
              <Award className="w-8 h-8 text-[#141416] dark:text-[#FFB703]" />
            )}
          </div>

          <div>
            <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
              isPassed ? 'bg-[#22C997]/25 text-[#141416] dark:text-[#22C997]' : 'bg-[#FFB703]/25 text-[#141416] dark:text-[#FFB703]'
            }`}>
              {isPassed ? '★ TOPIC MASTERED ★' : 'PRACTICE NEEDED'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-2">
              {finalScore} / {totalQ} Correct ({finalPercent}%)
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Topic: <strong className="text-white">{context.topicName}</strong> • Time: {formatTimer(finalTestResult?.timeSpentSeconds || timeSpentSeconds)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={onPracticeAgain}
              className="py-2.5 px-5 rounded-xl clay-pill-marigold font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Practice This Topic Again</span>
            </button>
            {setSavedMistakes && finalScore < totalQ && (
              <button
                onClick={handleAddAllWrongToMistakes}
                disabled={addedAllWrong}
                className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{addedAllWrong ? 'Added All Wrong to Mistake Book' : `Add All Wrong (${totalQ - finalScore}) to Mistake Book`}</span>
              </button>
            )}
            <button
              onClick={() => onAskTutor(`Review my final mastery test on ${context.topicName}. I scored ${finalScore}/${totalQ} (${finalPercent}%). Give me a 3-step revision plan for remaining gaps.`)}
              className="py-2.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-2 border border-slate-700 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#141416] dark:text-[#BCA7FF]" />
              <span>Get AI Tutor Revision Plan</span>
            </button>
          </div>
        </div>

        {/* Accuracy by Topic Breakdown */}
        {(() => {
          const byTopic = new Map<string, { correct: number; total: number }>();
          testQuestions.forEach((q, i) => {
            const key = q.topic || q.chapter || context.topicName;
            const prev = byTopic.get(key) || { correct: 0, total: 0 };
            byTopic.set(key, {
              correct: prev.correct + (userAnswers[i] === q.correctIndex ? 1 : 0),
              total: prev.total + 1
            });
          });
          const entries = Array.from(byTopic.entries());
          return (
            <div className="p-5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Accuracy by Topic
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {entries.map(([topicLabel, stats]) => {
                  const pct = Math.round((stats.correct / stats.total) * 100);
                  return (
                    <div key={topicLabel} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{topicLabel}</span>
                        <span className={`font-bold ${pct >= 80 ? 'text-emerald-600' : pct >= 55 ? 'text-amber-600' : 'text-rose-600'}`}>
                          {pct}% ({stats.correct}/{stats.total})
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 55 ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Seconds-Per-Question Pacing Tracker (By Subject + >60s Flags) */}
        {(() => {
          const bySubject = new Map<string, { totalSec: number; count: number; slowCount: number }>();
          const slowQuestionNums: number[] = [];
          testQuestions.forEach((q, i) => {
            const subj = q.subject || context.subjectName || 'General';
            const sec = questionTimeSeconds[i] ?? Math.round(timeSpentSeconds / Math.max(1, testQuestions.length));
            if (sec > 60) slowQuestionNums.push(i + 1);
            const prev = bySubject.get(subj) || { totalSec: 0, count: 0, slowCount: 0 };
            bySubject.set(subj, {
              totalSec: prev.totalSec + sec,
              count: prev.count + 1,
              slowCount: prev.slowCount + (sec > 60 ? 1 : 0)
            });
          });
          const entries = Array.from(bySubject.entries());
          const overallAvg = Math.round(timeSpentSeconds / Math.max(1, testQuestions.length));
          return (
            <div className="p-5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Pacing Tracker (Seconds / MCQ)
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold">
                    Avg: {overallAvg}s/MCQ
                  </span>
                  {slowQuestionNums.length > 0 ? (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-[#141416] dark:text-[#FFB703] font-semibold">
                      {slowQuestionNums.length} slow (&gt;60s): Q{slowQuestionNums.join(', Q')}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-[#141416] dark:text-[#22C997] font-semibold">
                      All MCQs within 60s
                    </span>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {entries.map(([subjLabel, st]) => {
                  const avg = Math.round(st.totalSec / Math.max(1, st.count));
                  return (
                    <div
                      key={subjLabel}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{subjLabel}</span>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${avg > 60 ? 'text-amber-600 dark:text-[#141416] dark:text-[#FFB703]' : 'text-emerald-600 dark:text-[#141416] dark:text-[#22C997]'}`}>
                          {avg}s / MCQ
                        </span>
                        {st.slowCount > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-[#141416] dark:text-[#FFB703] font-semibold">
                            {st.slowCount} &gt;60s
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Detailed Question by Question Review */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-[#141416] dark:text-[#22C997]" />
            <span>Question Review & Solution Breakdown</span>
          </h3>

          <div className="space-y-4">
            {testQuestions.map((q, idx) => {
              const userAns = userAnswers[idx];
              const isCor = userAns === q.correctIndex;
              return (
                <div
                  key={idx}
                  className={`p-5 rounded-2xl border transition-all space-y-3 ${
                    isCor ? 'bg-slate-900/90 border-[#22C997]/30' : 'bg-slate-900/90 border-[#FF5A6E]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-300">Question {idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      {typeof questionTimeSeconds[idx] === 'number' && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            questionTimeSeconds[idx] > 60
                              ? 'bg-[#FFB703]/25 text-[#141416] dark:text-[#FFB703] border border-[#FFB703]/40'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {questionTimeSeconds[idx] > 60 ? `Slow >60s (${questionTimeSeconds[idx]}s)` : `${questionTimeSeconds[idx]}s`}
                        </span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        isCor ? 'bg-[#22C997]/25 text-[#141416] dark:text-[#22C997]' : 'bg-[#FF5A6E]/25 text-[#141416] dark:text-[#FF5A6E]'
                      }`}>
                        {isCor ? 'Correct ✓' : 'Incorrect ✗'}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs sm:text-sm font-bold text-white">
                    <FormattedMathContent content={q.question} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                          optIdx === q.correctIndex
                            ? 'bg-emerald-500/20 border-[#22C997] text-emerald-200 font-bold'
                            : optIdx === userAns
                            ? 'bg-rose-500/20 border-[#FF5A6E] text-rose-200'
                            : 'bg-slate-800/50 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] bg-slate-900 text-slate-300 shrink-0">
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <FormattedMathContent content={opt} />
                      </div>
                    ))}
                  </div>

                  {q.explanation && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                      <strong className="text-[#141416] dark:text-[#22C997] block text-[11px] mb-0.5">Explanation:</strong>
                      <FormattedMathContent content={q.explanation} />
                      <NoCalcTrickBox
                        subject={q.subject || context.subjectName}
                        questionText={q.question}
                        explanation={q.explanation}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 3. Active Test Taking View
  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* Test Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 shadow-sm">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]" />
          <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{formatTimer(timeSpentSeconds)}</span>
          <span
            className={`text-[11px] font-mono px-2 py-0.5 rounded-md border ${
              (questionTimeSeconds[currentIndex] || 0) > 60
                ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-400 text-amber-700 dark:text-[#141416] dark:text-[#FFB703] font-bold'
                : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Time spent on current question"
          >
            Q{currentIndex + 1}: {questionTimeSeconds[currentIndex] || 0}s
          </span>
        </div>

        <span className="font-semibold">
          Answered: <strong className="text-emerald-600 dark:text-[#141416] dark:text-[#22C997]">{answeredCount}/{testQuestions.length}</strong>
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMarkedForReview(prev => ({ ...prev, [currentIndex]: !prev[currentIndex] }))}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              markedForReview[currentIndex]
                ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-400 text-amber-700 dark:text-[#141416] dark:text-[#FFB703]'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {markedForReview[currentIndex] ? 'Marked (M)' : 'Mark Review (M)'}
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-1.5 rounded-lg clay-mint font-semibold text-xs cursor-pointer"
          >
            Submit Test
          </button>
        </div>
      </div>

      {/* Compact Color-Coded Question Navigator Grid + Keyboard Hint */}
      <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Answered</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Marked</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-slate-200 dark:bg-slate-700" /> Unanswered</span>
          </div>
          <span className="hidden sm:inline font-mono text-[10px]">Keys: A-D select &bull; &larr;/&rarr; nav &bull; M mark</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {testQuestions.map((_, idx) => {
            const isCurr = idx === currentIndex;
            const isMarked = !!markedForReview[idx];
            const isAns = userAnswers[idx] !== undefined;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isCurr
                    ? 'ring-2 ring-[#BCA7FF] clay-lavender'
                    : isMarked
                    ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-[#141416] dark:text-[#FFB703] border border-amber-300 dark:border-[#FFB703]/40'
                    : isAns
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-[#141416] dark:text-[#22C997] border border-emerald-300 dark:border-[#22C997]/40'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      {currentQ && (
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-6 shadow-xl">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-400">Question {currentIndex + 1} of {testQuestions.length}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
              {currentQ.difficulty || 'Medium'}
            </span>
          </div>

          <div className="text-sm sm:text-base font-bold text-white leading-relaxed">
            <FormattedMathContent content={currentQ.question} />
          </div>

          <div className="space-y-3">
            {currentQ.options.map((opt, optIdx) => {
              const isSelected = userAnswers[currentIndex] === optIdx;
              return (
                <button
                  key={optIdx}
                  onClick={() => handleSelectOption(optIdx)}
                  className={`mcq-option-btn w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFB703]/20 border-[#FFB703] text-[#141416] dark:text-[#F5F2EB]'
                      : 'studio-card hover:border-black/20 dark:hover:border-white/20 text-[#141416] dark:text-[#F5F2EB]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${
                      isSelected ? 'omr-bubble-jade' : 'omr-bubble'
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <FormattedMathContent content={opt} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold transition-all"
            >
              Previous
            </button>

            {currentIndex === testQuestions.length - 1 ? (
              <button
                onClick={handleSubmit}
                className="px-6 py-2.5 rounded-xl clay-mint font-bold text-xs transition-all shadow-lg shadow-emerald-600/30"
              >
                Submit Test
              </button>
            ) : (
              <button
                onClick={() => setCurrentIndex(i => Math.min(testQuestions.length - 1, i + 1))}
                className="px-5 py-2 rounded-xl clay-pill-marigold text-xs font-bold transition-all shadow-md"
              >
                Next Question
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
