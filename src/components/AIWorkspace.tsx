import React, { useState, useEffect } from 'react';
import { AdvancedAiAndExamStrategy } from './AdvancedAiAndExamStrategy';
import { AiTutor } from './AiTutor';
import { StudyPlanner } from './StudyPlanner';
import { PrismWorkspace } from './prism/PrismWorkspace';
import { MCQQuestion, SyllabusTopic, SavedMistake, ExamAttempt, DailyTarget, AiConversation } from '../types';
import type { PrismSession } from './prism/prismTypes';
import type { User } from '../lib/firebase';
import {
  subscribeToAiConversations,
  subscribeToUserPrismSessions
} from '../lib/firestoreService';
import {
  MessageSquare,
  Sparkles,
  SlidersHorizontal,
  ShieldCheck,
  ArrowRight,
  Clock
} from 'lucide-react';
import UiCard from './UiCard';

export interface AIWorkspaceProps {
  activeSubTab: string;
  onNavigateToTab: (tabId: string) => void;
  onApproveStagedMcq?: (newMcq: MCQQuestion) => void;
  topics?: SyllabusTopic[];
  savedMistakes?: SavedMistake[];
  setSavedMistakes?: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  examHistory?: ExamAttempt[];
  setExamHistory?: React.Dispatch<React.SetStateAction<ExamAttempt[]>>;
  dailyTargets?: DailyTarget[];
  setDailyTargets?: React.Dispatch<React.SetStateAction<DailyTarget[]>>;
  daysRemaining?: number;
  firebaseUser?: User | null;
  onSignIn?: () => void;
}

export const AIWorkspace: React.FC<AIWorkspaceProps> = ({
  activeSubTab,
  onNavigateToTab,
  topics = [],
  savedMistakes = [],
  setSavedMistakes,
  examHistory = [],
  setExamHistory,
  dailyTargets = [],
  setDailyTargets = () => {},
  daysRemaining = 30,
  firebaseUser,
  onSignIn
}) => {
  const effectiveSubTab =
    activeSubTab === 'prism'
      ? 'prism'
      : activeSubTab === 'ai_strategy' || activeSubTab === 'advanced_ai'
      ? 'ai_strategy'
      : activeSubTab === 'ai_question_gen' || activeSubTab === 'studio'
      ? 'ai_question_gen'
      : activeSubTab === 'ai_study_planner'
      ? 'ai_study_planner'
      : 'ai_chat';

  const [savedConversations, setSavedConversations] = useState<AiConversation[]>([]);
  const [savedPrismSessions, setSavedPrismSessions] = useState<PrismSession[]>([]);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'chats' | 'prism'>('all');

  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid) {
      try {
        const localPrisms = JSON.parse(localStorage.getItem('nmdcat_prism_sessions') || '[]');
        if (Array.isArray(localPrisms)) setSavedPrismSessions(localPrisms);
      } catch {}
      return;
    }

    const unsubChats = subscribeToAiConversations(uid, (items) => {
      setSavedConversations(items || []);
    });
    const unsubPrism = subscribeToUserPrismSessions(uid, (items) => {
      setSavedPrismSessions(items || []);
    });

    return () => {
      unsubChats();
      unsubPrism();
    };
  }, [firebaseUser?.uid]);

  const showChats = historyFilter === 'all' || historyFilter === 'chats';
  const showPrism = historyFilter === 'all' || historyFilter === 'prism';

  return (
    <div className="space-y-5">
      {/* Top Mode Toggle: AI Tutor Chat vs PRISM Synthesis */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => onNavigateToTab('ai_chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              effectiveSubTab === 'ai_chat'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>AI Tutor Chat</span>
          </button>
          <button
            onClick={() => onNavigateToTab('prism')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              effectiveSubTab === 'prism'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>PRISM Synthesis</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateToTab('ai_strategy')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              effectiveSubTab === 'ai_strategy'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Exam Strategy</span>
          </button>
          <button
            onClick={() => onNavigateToTab('ai_study_planner')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              effectiveSubTab === 'ai_study_planner'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Study Planner</span>
          </button>
        </div>
      </div>

      {/* Split-View Workspace: Left History Sidebar + Main Active View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left History Sidebar */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Saved History</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {savedConversations.length + savedPrismSessions.length}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900">
            {(['all', 'chats', 'prism'] as const).map(f => (
              <button
                key={f}
                onClick={() => setHistoryFilter(f)}
                className={`py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  historyFilter === f
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto custom-scrollbar pr-0.5">
            {savedConversations.length === 0 && savedPrismSessions.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your saved AI chats and PRISM sessions will appear here.
                </p>
              </div>
            ) : (
              <>
                {showChats && savedConversations.map(conv => (
                  <button
                    key={conv.id}
                    onClick={() => onNavigateToTab('ai_chat')}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-900/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">Chat</span>
                      <span className="text-[10px] text-slate-400">{conv.subject}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {conv.title || 'AI Tutor Session'}
                    </p>
                  </button>
                ))}

                {showPrism && savedPrismSessions.map(sess => (
                  <button
                    key={sess.id}
                    onClick={() => onNavigateToTab('prism')}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-900/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">PRISM</span>
                      <span className="text-[10px] text-slate-400">{sess.subject}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {sess.topic}
                    </p>
                  </button>
                ))}
              </>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9 min-w-0">
          {effectiveSubTab === 'prism' && (
            <PrismWorkspace
              firebaseUser={firebaseUser}
              onSignIn={onSignIn}
              savedMistakes={savedMistakes}
              setSavedMistakes={setSavedMistakes}
              setExamHistory={setExamHistory}
            />
          )}

          {effectiveSubTab === 'ai_chat' && (
            <AiTutor savedMistakes={savedMistakes} topics={topics} examHistory={examHistory} />
          )}

          {effectiveSubTab === 'ai_strategy' && (
            <AdvancedAiAndExamStrategy />
          )}

          {effectiveSubTab === 'ai_question_gen' && (
            <UiCard className="max-w-xl mx-auto p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">AI Content Studio Moved to Admin Portal</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Material extraction and batch publishing controls are managed in the Admin Portal.
                </p>
              </div>
              <button
                onClick={() => onNavigateToTab('admin')}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Open Admin Portal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </UiCard>
          )}

          {effectiveSubTab === 'ai_study_planner' && (
            <StudyPlanner
              dailyTargets={dailyTargets}
              setDailyTargets={setDailyTargets}
              daysRemaining={daysRemaining}
              topics={topics}
              savedMistakes={savedMistakes}
              examHistory={examHistory}
            />
          )}
        </div>
      </div>
    </div>
  );
};
