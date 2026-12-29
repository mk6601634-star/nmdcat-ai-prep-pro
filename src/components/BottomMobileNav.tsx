import React from 'react';
import {
  Home,
  Target,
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
    { id: 'topic_mastery', label: 'Mastery', icon: Target },
    { id: 'simple_ai_quiz', label: 'Quizzes', icon: FileQuestion },
    { id: 'review', label: 'Mistakes', icon: RotateCcw },
    { id: 'ai', label: 'AI & PRISM', icon: Bot }
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-16 pb-[env(safe-area-inset-bottom)] bg-white/65 dark:bg-[#101630]/65 backdrop-blur-2xl border-t border-white/70 dark:border-white/15 px-2 pt-1.5 flex items-center justify-around shadow-[0_-8px_30px_-10px_rgba(99,102,241,0.22)]">
      {navItems.map(item => {
        const Icon = item.icon;
        const isActive = isTabActive(item.id);
        const activeClass =
          item.id === 'dashboard'
            ? 'clay-lavender'
            : item.id === 'topic_mastery'
            ? 'clay-mint'
            : item.id === 'review'
            ? 'clay-coral'
            : item.id === 'ai'
            ? 'clay-lavender'
            : 'clay-marigold';

        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`min-h-[44px] min-w-[54px] flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-2xl transition-all duration-200 active:scale-[0.96] cursor-pointer ${
              isActive
                ? `${activeClass} font-bold`
                : 'text-[#495954] dark:text-[#98AAA3] hover:text-[#0F1A17] dark:hover:text-[#F2F6F4]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.85} />
            <span className="text-[10px] tracking-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
