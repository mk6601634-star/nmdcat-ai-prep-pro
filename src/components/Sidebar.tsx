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
    if (itemId === 'topic_mastery' && ['learn', 'sequential_practice', 'study_plan', 'learning_paths'].includes(activeTab)) return true;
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
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Clean Collapsible Academic Sidebar */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 left-0 bottom-0 z-50 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-200 ease-in-out ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 font-bold text-sm">
              M
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate leading-tight">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Mehran&apos;s</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 tracking-tight text-sm truncate">
                  NMDCAT Pro
                </span>
              </div>
            )}
          </div>

          <button
            id="sidebar-collapse-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Quiet Exam Countdown Pill */}
        {!isCollapsed && (
          <div className="mx-3 mt-4 mb-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="font-medium">NMDCAT</span>
            </div>
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {daysRemaining}d left
            </span>
          </div>
        )}

        {/* Primary 5 Study Sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 custom-scrollbar">
          {!isCollapsed && (
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Study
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-400'
                  }`}
                />
                {!isCollapsed && (
                  <div className="flex-1 flex items-center justify-between truncate">
                    <span className="truncate">{item.label}</span>
                    {mistakeCount > 0 && (
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300">
                        {mistakeCount}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Footer Utilities (Resources, Analytics, Settings, Admin, Theme Toggle) */}
        <div className="px-3 py-3 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
          {footerItems.map(item => {
            const Icon = item.icon;
            const isActive = isItemActive(item.id);

            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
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
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : ''
              }`}
            >
              {isDarkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
              {!isCollapsed && <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
