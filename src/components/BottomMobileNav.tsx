import React from 'react';
import {
  Home,
  BookOpen,
  FileQuestion,
  RotateCcw,
  Bot
} from 'lucide-react';

export interface BottomMobileNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenSearch?: () => void;
}

export const BottomMobileNav: React.FC<BottomMobileNavProps> = ({
  activeTab,
  setActiveTab
}) => {
  const isTabActive = (id: string) => {
    if (activeTab === id) return true;
    if (id === 'dashboard' && ['home', 'continue_learning', 'todays_plan'].includes(activeTab)) return true;
    if (id === 'topic_mastery' && ['learn', 'book_tracker', 'sequential_practice', 'study_plan', 'learning_paths'].includes(activeTab)) return true;
    if (id === 'simple_ai_quiz' && ['practice', 'quick_practice', 'custom_builder', 'mock_exams', 'past_papers', 'challenge_mode', 'mock'].includes(activeTab)) return true;
    if (id === 'review' && ['mistake_book', 'mistake_vault', 'weak_topics', 'bookmarks', 'srs_review', 'incorrect_qs', 'revision_queue', 'mistakes', 'srs', 'adaptive'].includes(activeTab)) return true;
    if (id === 'ai' && ['prism', 'ai_chat', 'ai_tutor', 'aitutor', 'ai_strategy', 'ai_recommendations', 'ai_question_gen', 'ai_study_planner', 'advanced_ai', 'studio'].includes(activeTab)) return true;
    return false;
  };

  const navItems = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'topic_mastery', label: 'Study', icon: BookOpen },
    { id: 'simple_ai_quiz', label: 'Quizzes', icon: FileQuestion },
    { id: 'review', label: 'Mistakes', icon: RotateCcw },
    { id: 'ai', label: 'AI & PRISM', icon: Bot }
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 min-h-16 pb-[env(safe-area-inset-bottom)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 z-40 px-2 pt-1 flex items-center justify-around">
      {navItems.map(item => {
        const Icon = item.icon;
        const isActive = isTabActive(item.id);

        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-colors cursor-pointer ${
              isActive
                ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
