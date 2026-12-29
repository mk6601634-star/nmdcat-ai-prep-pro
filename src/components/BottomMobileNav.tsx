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
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-16 pb-[env(safe-area-inset-bottom)] bg-[#EFEFEC] dark:bg-[#111114] border-t border-black/[0.07] dark:border-white/[0.08] px-2 pt-1 flex items-center justify-around">
      {navItems.map(item => {
        const Icon = item.icon;
        const isActive = isTabActive(item.id);

        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-1 py-1 px-2.5 rounded-lg transition-colors duration-150 active:scale-[0.99] cursor-pointer ${
              isActive
                ? 'text-[#059669] dark:text-[#10B981] font-medium'
                : 'text-[#5C5C66] dark:text-[#9A9AA5] hover:text-[#111113] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.5} />
            <span className="text-[10px] tracking-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
