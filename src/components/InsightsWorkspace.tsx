import React from 'react';
import { GamificationSystem } from './GamificationSystem';
import { EcosystemAndAnalyticsSuite } from './EcosystemAndAnalyticsSuite';
import { ProductivityAndHabitHub } from './ProductivityAndHabitHub';
import { ExamAttempt, SyllabusTopic, SubjectType } from '../types';
import {
  PieChart,
  LineChart,
  TrendingUp,
  Trophy,
  Flame,
  Sparkles,
  BarChart3,
  CheckCircle2,
  Target,
  BookOpen,
  Info
} from 'lucide-react';
import UiCard from './UiCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import {
  calculateOverallAccuracy,
  calculateEstimatedScore,
  calculateSyllabusCoverage,
  calculateSubjectAnalytics,
  ALL_SUBJECTS
} from '../utils/analyticsCalculations';

export interface InsightsWorkspaceProps {
  activeSubTab: string;
  onNavigateToTab: (tabId: string) => void;
  examHistory: ExamAttempt[];
  topics: SyllabusTopic[];
}

export const InsightsWorkspace: React.FC<InsightsWorkspaceProps> = ({
  activeSubTab,
  onNavigateToTab,
  examHistory,
  topics
}) => {
  // Deterministic Analytics Engine Calculations
  const accuracyResult = calculateOverallAccuracy(examHistory);
  const estimatedScoreResult = calculateEstimatedScore(examHistory);
  const syllabusResult = calculateSyllabusCoverage(topics, examHistory);
  const subjectStats = calculateSubjectAnalytics(examHistory);

  const chartData = ALL_SUBJECTS.map(sub => ({
    name: sub,
    accuracy: subjectStats[sub].accuracy,
    solved: subjectStats[sub].solved,
    correct: subjectStats[sub].correct,
    target: subjectStats[sub].target
  }));

  return (
    <div className="space-y-6">
      {/* Workspace Header Navigation */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl studio-well overflow-x-auto no-scrollbar">
        {[
          { id: 'performance_dash', label: 'Performance Dashboard', icon: PieChart },
          { id: 'subject_analytics', label: 'Subject Analytics', icon: LineChart },
          { id: 'progress', label: 'Progress', icon: TrendingUp },
          { id: 'achievements', label: 'Achievements', icon: Trophy },
          { id: 'study_streak', label: 'Study Streak', icon: Flame },
          { id: 'ai_insights', label: 'AI Insights', icon: Sparkles }
        ].map(sub => {
          const Icon = sub.icon;
          const isActive = activeSubTab === sub.id || (activeSubTab === 'rewards' && sub.id === 'achievements') || (activeSubTab === 'ecosystem' && sub.id === 'ai_insights');

          return (
            <button
              key={sub.id}
              onClick={() => onNavigateToTab(sub.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isActive
                  ? 'clay-mint shadow-md'
                  : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-view Content */}
      {(activeSubTab === 'performance_dash' || activeSubTab === 'subject_analytics' || activeSubTab === 'progress') && (
        <div className="space-y-6">
          <div className="aurora-banner relative overflow-hidden p-6 rounded-[1.75rem] bg-gradient-to-r from-emerald-500 via-cyan-500 to-violet-600 border border-white/30 shadow-[0_20px_50px_-14px_rgba(6,182,212,0.48)] space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-[11px] uppercase tracking-widest">
              <BarChart3 className="w-4 h-4" />
              <span>NMDCAT Performance &amp; Accuracy Analytics</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">Subject-wise Mastery &amp; Score Estimation</h2>
            <p className="jewel-muted text-xs sm:text-sm">Deterministic metrics computed directly from authentic student attempts across all 5 PMDC subjects.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Estimated NMDCAT Score */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2 relative group">
              <div className="flex items-center justify-center gap-1.5">
                <p className="text-xs text-slate-400 uppercase font-semibold">Estimated Score (Scaled)</p>
                <span className="text-[10px] text-[#141416] dark:text-[#22C997]/80 bg-[#22C997]/20 px-1.5 py-0.5 rounded border border-[#22C997]/20">
                  {estimatedScoreResult.confidenceLevel.toUpperCase()}
                </span>
              </div>
              <h3 className="text-3xl font-black text-[#141416] dark:text-[#22C997]">
                {estimatedScoreResult.hasSufficientData ? estimatedScoreResult.estimatedScore : '—'}{' '}
                <span className="text-sm font-normal text-slate-400">/ {estimatedScoreResult.totalMarks}</span>
              </h3>
              <p className="text-[11px] text-slate-400 leading-tight">
                {estimatedScoreResult.explanation}
              </p>
            </div>

            {/* 2. Overall MCQ Accuracy */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
              <p className="text-xs text-slate-400 uppercase font-semibold">Overall MCQ Accuracy</p>
              <h3 className="text-3xl font-black text-teal-400">
                {accuracyResult.hasData ? accuracyResult.formattedAccuracy : '0%'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {accuracyResult.hasData ? `${accuracyResult.totalCorrect} / ${accuracyResult.totalSolved} Correct` : 'No Attempts Yet'}
              </p>
            </div>

            {/* 3. Truthful Syllabus Revised */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
              <p className="text-xs text-slate-400 uppercase font-semibold">Syllabus Revised</p>
              <h3 className="text-3xl font-black text-[#141416] dark:text-[#FFB703]">
                {syllabusResult.totalTopics > 0 ? `${syllabusResult.revisedPercentage}%` : '0%'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {syllabusResult.totalTopics > 0
                  ? `${syllabusResult.revisedCount} of ${syllabusResult.totalTopics} PMDC Topics Revised (${syllabusResult.totalSessionsCount} Test Sessions)`
                  : 'Syllabus Checklist Loading...'}
              </p>
            </div>
          </div>

          <UiCard className="p-6 rounded-2xl bg-slate-900/95 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-100">Subject Accuracy Breakdown (%)</h3>
                <p className="text-xs text-slate-400">Aggregated performance across individual drills and full multi-subject mock exams</p>
              </div>
              <span className="text-xs font-semibold text-[#141416] dark:text-[#22C997] bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-[#22C997]/20">
                Target: 85%+
              </span>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#f8fafc' }}
                    formatter={(value: any, name: any, item: any) => [
                      `${value}% (${item.payload.correct}/${item.payload.solved} Correct)`,
                      'Subject Accuracy'
                    ]}
                  />
                  <Bar dataKey="accuracy" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </UiCard>
        </div>
      )}

      {(activeSubTab === 'achievements' || activeSubTab === 'rewards') && (
        <GamificationSystem examHistory={examHistory} />
      )}

      {(activeSubTab === 'study_streak' || activeSubTab === 'productivity') && (
        <ProductivityAndHabitHub />
      )}

      {(activeSubTab === 'ai_insights' || activeSubTab === 'ecosystem') && (
        <EcosystemAndAnalyticsSuite />
      )}
    </div>
  );
};

