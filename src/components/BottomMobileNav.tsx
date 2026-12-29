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
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-1 pointer-events-none">
      <nav className="pointer-events-auto glass-panel rounded-2xl min-h-16 px-2 py-1.5 flex items-center justify-around">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = isTabActive(item.id);

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[44px] min-w-[48px] flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-all active:scale-[0.96] cursor-pointer ${
                isActive
                  ? 'bg-[#2D5A4C]/12 dark:bg-[#6BA38E]/18 text-[#2D5A4C] dark:text-[#6BA38E] font-semibold'
                  : 'text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
