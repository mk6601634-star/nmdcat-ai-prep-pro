import React from 'react';
import {
  Home,
  BookOpen,
  FileQuestion,
  RotateCcw,
  Bot,
  Library,
  BarChart3,
  Settings,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Clock
} from 'lucide-react';

export interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
  daysRemaining: number;
  userName?: string;
  examHistory?: any[];
  savedMistakes?: any[];
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export interface NavCategory {
  id: string;
  label: string;
  icon: React.ElementType;
  items: {
    id: string;
    label: string;
    icon: React.ElementType;
  }[];
}

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'primary',
    label: 'Workspace',
    icon: Home,
    items: [
      { id: 'dashboard', label: 'Home', icon: Home },
      { id: 'topic_mastery', label: 'Study', icon: BookOpen },
      { id: 'simple_ai_quiz', label: 'Quiz & MCQ Bank', icon: FileQuestion },
      { id: 'review', label: 'Mistake Book', icon: RotateCcw },
      { id: 'ai', label: 'AI Tutor & PRISM', icon: Bot }
    ]
  },
  {
    id: 'utilities',
    label: 'More',
    icon: Settings,
    items: [
      { id: 'resources', label: 'Resources', icon: Library },
      { id: 'progress', label: 'Progress & Analytics', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'admin', label: 'Admin Portal', icon: ShieldCheck }
    ]
  }
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
  daysRemaining,
  savedMistakes = [],
  isDarkMode = false,
  onToggleTheme
}) => {
  const handleItemClick = (itemId: string) => {
    setActiveTab(itemId === 'home' ? 'dashboard' : itemId);
    setIsMobileOpen(false);
  };

  const isItemActive = (itemId: string) => {
    if (itemId === activeTab) return true;
    if (itemId === 'dashboard' && ['home', 'continue_learning', 'todays_plan', 'notifications'].includes(activeTab)) return true;
    if (itemId === 'topic_mastery' && ['learn', 'book_tracker', 'sequential_practice', 'study_plan', 'learning_paths'].includes(activeTab)) return true;
    if (itemId === 'simple_ai_quiz' && ['practice', 'quick_practice', 'custom_builder', 'mock_exams', 'past_papers', 'challenge_mode', 'mock'].includes(activeTab)) return true;
    if (itemId === 'review' && ['mistake_book', 'mistake_vault', 'weak_topics', 'bookmarks', 'srs_review', 'incorrect_qs', 'revision_queue', 'mistakes', 'srs', 'adaptive'].includes(activeTab)) return true;
    if (itemId === 'ai' && ['prism', 'ai_chat', 'ai_tutor', 'aitutor', 'ai_strategy', 'ai_recommendations', 'ai_question_gen', 'ai_study_planner', 'advanced_ai', 'studio'].includes(activeTab)) return true;
    if (itemId === 'resources' && ['notes', 'flashcards', 'formula_lib', 'reaction_lib', 'definitions', 'mind_maps', 'mnemonics', 'knowledge_graph', 'vault'].includes(activeTab)) return true;
    if (itemId === 'progress' && ['performance_dash', 'subject_analytics', 'achievements', 'study_streak', 'ai_insights', 'rewards', 'ecosystem', 'productivity'].includes(activeTab)) return true;
    if (itemId === 'settings' && ['profile', 'downloads', 'offline_content', 'preferences', 'help', 'feedback', 'logout', 'content_pipeline'].includes(activeTab)) return true;
    return false;
  };

  const primaryItems = NAV_CATEGORIES[0].items;
  const footerItems = NAV_CATEGORIES[1].items;

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[#231F1A]/35 dark:bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Floating Detached Frosted Glass Sidebar */}
      <aside
        id="app-sidebar"
        className={`fixed top-3 left-3 bottom-3 z-50 glass-panel rounded-3xl flex flex-col transition-all duration-200 ease-in-out ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-[120%] lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-[#705F4C]/12 dark:border-[#F5EBDC]/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl btn-sage flex items-center justify-center shrink-0 font-serif font-bold text-base">
              M
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate leading-tight">
                <span className="text-[11px] font-medium text-[#6B6054] dark:text-[#A89C8E]">Mehran&apos;s</span>
                <span className="font-serif font-semibold text-[#231F1A] dark:text-[#F4EDE4] tracking-tight text-base truncate">
                  NMDCAT Pro
                </span>
              </div>
            )}
          </div>

          <button
            id="sidebar-collapse-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-xl text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4] hover:bg-[#2D5A4C]/10 dark:hover:bg-[#6BA38E]/15 transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Quiet Warm Exam Countdown Pill */}
        {!isCollapsed && (
          <div className="mx-3 mt-4 mb-2 px-3.5 py-2.5 rounded-2xl glass-pill flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-[#6B6054] dark:text-[#A89C8E]">
              <Clock className="w-3.5 h-3.5 text-[#C2703E] dark:text-[#D99B52] shrink-0" />
              <span className="font-medium">NMDCAT</span>
            </div>
            <span className="text-xs font-bold text-[#231F1A] dark:text-[#F4EDE4]">
              {daysRemaining}d left
            </span>
          </div>
        )}

        {/* Primary 5 Study Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 custom-scrollbar">
          {!isCollapsed && (
            <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#6B6054]/80 dark:text-[#A89C8E]/75">
              Sanctuary
            </p>
          )}
          {primaryItems.map(item => {
            const Icon = item.icon;
            const isActive = isItemActive(item.id);
            const mistakeCount = item.id === 'review' ? savedMistakes.filter(m => !m.isResolved).length : 0;

            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all active:scale-[0.98] cursor-pointer ${
                  isActive
                    ? 'bg-[#2D5A4C]/12 dark:bg-[#6BA38E]/18 text-[#2D5A4C] dark:text-[#6BA38E] font-semibold shadow-xs'
                    : 'text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4] hover:bg-[#231F1A]/5 dark:hover:bg-[#F4EDE4]/5'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#2D5A4C] dark:text-[#6BA38E]' : 'text-[#6B6054] dark:text-[#A89C8E]'
                  }`}
                />
                {!isCollapsed && (
                  <div className="flex-1 flex items-center justify-between truncate">
                    <span className="truncate">{item.label}</span>
                    {mistakeCount > 0 && (
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[#B85447]/12 dark:bg-[#D67A6E]/18 text-[#B85447] dark:text-[#D67A6E]">
                        {mistakeCount}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Footer Utilities */}
        <div className="px-3 py-3 border-t border-[#705F4C]/12 dark:border-[#F5EBDC]/10 space-y-1 shrink-0">
          {footerItems.map(item => {
            const Icon = item.icon;
            const isActive = isItemActive(item.id);

            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#2D5A4C]/12 dark:bg-[#6BA38E]/18 text-[#2D5A4C] dark:text-[#6BA38E] font-semibold'
                    : 'text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4] hover:bg-[#231F1A]/5 dark:hover:bg-[#F4EDE4]/5'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}

          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              title={isDarkMode ? 'Switch to Warm Linen Light Mode' : 'Switch to Midnight Espresso Dark Mode'}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[#6B6054] dark:text-[#A89C8E] hover:text-[#231F1A] dark:hover:text-[#F4EDE4] hover:bg-[#231F1A]/5 dark:hover:bg-[#F4EDE4]/5 transition-colors cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : ''
              }`}
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-[#D99B52] shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-[#2D5A4C] shrink-0" />
              )}
              {!isCollapsed && <span className="truncate">{isDarkMode ? 'Warm Linen' : 'Espresso Dark'}</span>}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
