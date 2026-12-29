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
    { id: 'dashboard', label: 'Home', icon: Home, gradient: 'from-violet-600 to-indigo-600', text: 'text-violet-600 dark:text-violet-300' },
    { id: 'topic_mastery', label: 'Study', icon: BookOpen, gradient: 'from-teal-500 to-cyan-500', text: 'text-teal-600 dark:text-cyan-300' },
    { id: 'simple_ai_quiz', label: 'Quizzes', icon: FileQuestion, gradient: 'from-amber-500 to-rose-500', text: 'text-amber-600 dark:text-amber-300' },
    { id: 'review', label: 'Mistakes', icon: RotateCcw, gradient: 'from-rose-600 to-fuchsia-600', text: 'text-rose-600 dark:text-rose-300' },
    { id: 'ai', label: 'AI & PRISM', icon: Bot, gradient: 'from-indigo-500 to-cyan-400', text: 'text-indigo-600 dark:text-cyan-300' }
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-1 pointer-events-none">
      <nav className="pointer-events-auto glass-surface rounded-2xl min-h-16 px-2 py-1.5 flex items-center justify-around">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = isTabActive(item.id);

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-1 py-1 px-2.5 rounded-xl transition-all active:scale-[0.95] cursor-pointer ${
                isActive ? `${item.text} font-bold` : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span
                className={`p-1.5 rounded-lg transition-all ${
                  isActive ? `bg-gradient-to-br ${item.gradient} text-white shadow-md` : ''
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
