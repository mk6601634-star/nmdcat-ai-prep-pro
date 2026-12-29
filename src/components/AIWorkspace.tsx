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
  const [isChatFullScreen, setIsChatFullScreen] = useState(false);

  // Exit full screen if user navigates away from AI Tutor Chat
  useEffect(() => {
    if (effectiveSubTab !== 'ai_chat' && isChatFullScreen) {
      setIsChatFullScreen(false);
    }
  }, [effectiveSubTab, isChatFullScreen]);

  // Support pressing Esc to exit full-screen focus chat
  useEffect(() => {
    if (!isChatFullScreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsChatFullScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isChatFullScreen]);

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

  if (isChatFullScreen && effectiveSubTab === 'ai_chat') {
    return (
      <div className="fixed inset-0 z-50 studio-canvas p-2 sm:p-4 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col max-w-6xl w-full mx-auto">
          <AiTutor
            savedMistakes={savedMistakes}
            topics={topics}
            examHistory={examHistory}
            isFullScreen={true}
            onToggleFullScreen={() => setIsChatFullScreen(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Mode Toggle: AI Tutor Chat vs PRISM Synthesis (Soft Iris Lavender #BCA7FF Pillar) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div className="inline-flex items-center gap-1.5 p-1.5 rounded-full studio-well">
          <button
            onClick={() => onNavigateToTab('ai_chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-[0.98] cursor-pointer ${
              effectiveSubTab === 'ai_chat'
                ? 'clay-lavender'
                : 'text-[#5A5854] dark:text-[#9A968E] hover:text-[#141416] dark:hover:text-[#F5F2EB]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>AI Tutor Chat</span>
          </button>
          <button
            onClick={() => onNavigateToTab('prism')}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-[0.98] cursor-pointer ${
              effectiveSubTab === 'prism'
                ? 'clay-lavender'
                : 'text-[#5A5854] dark:text-[#9A968E] hover:text-[#141416] dark:hover:text-[#F5F2EB]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>PRISM Synthesis</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateToTab('ai_strategy')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              effectiveSubTab === 'ai_strategy'
                ? 'studio-btn-primary'
                : 'studio-card text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Exam Strategy</span>
          </button>
          <button
            onClick={() => onNavigateToTab('ai_study_planner')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              effectiveSubTab === 'ai_study_planner'
                ? 'studio-btn-primary'
                : 'studio-card text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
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
        <aside className="lg:col-span-3 studio-card rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Saved History</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {savedConversations.length + savedPrismSessions.length}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg studio-well">
            {(['all', 'chats', 'prism'] as const).map(f => (
              <button
                key={f}
                onClick={() => setHistoryFilter(f)}
                className={`py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  historyFilter === f
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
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
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200/70 dark:border-white/10/80 hover:border-black/[0.14] dark:hover:border-white/[0.14] dark:hover:border-[#22C997] dark:border-[#22C997] bg-slate-50/70 dark:studio-card/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-[#22C997] dark:text-[#22C997]">Chat</span>
                      <span className="text-[10px] text-slate-400">{conv.subject}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-white truncate mt-0.5">
                      {conv.title || 'AI Tutor Session'}
                    </p>
                  </button>
                ))}

                {showPrism && savedPrismSessions.map(sess => (
                  <button
                    key={sess.id}
                    onClick={() => onNavigateToTab('prism')}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200/70 dark:border-white/10/80 hover:border-black/[0.14] dark:hover:border-white/[0.14] dark:hover:border-[#22C997] dark:border-[#22C997] bg-slate-50/70 dark:studio-card/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-semibold text-[#22C997] dark:text-[#22C997]">PRISM</span>
                      <span className="text-[10px] text-slate-400">{sess.subject}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 dark:text-white truncate mt-0.5">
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
            <AiTutor
              savedMistakes={savedMistakes}
              topics={topics}
              examHistory={examHistory}
              isFullScreen={isChatFullScreen}
              onToggleFullScreen={() => setIsChatFullScreen((prev) => !prev)}
            />
          )}

          {effectiveSubTab === 'ai_strategy' && (
            <AdvancedAiAndExamStrategy />
          )}

          {effectiveSubTab === 'ai_question_gen' && (
            <UiCard className="max-w-xl mx-auto p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#22C997]/10 dark:bg-[#22C997]/12 text-[#22C997] dark:text-[#22C997] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">AI Content Studio Moved to Admin Portal</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Material extraction and batch publishing controls are managed in the Admin Portal.
                </p>
              </div>
              <button
                onClick={() => onNavigateToTab('admin')}
                className="px-4 py-2.5 studio-btn-primary font-medium rounded-lg text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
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
