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
  Moon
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
    gradient?: string;
    activeText?: string;
    activeBg?: string;
  }[];
}

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'primary',
    label: 'Workspace',
    icon: Home,
    items: [
      {
        id: 'dashboard',
        label: 'Home',
        icon: Home,
        gradient: 'from-violet-600 to-indigo-600',
        activeBg: 'bg-violet-500/15 dark:bg-violet-500/20 border-violet-500/30',
        activeText: 'text-violet-700 dark:text-violet-300'
      },
      {
        id: 'topic_mastery',
        label: 'Study',
        icon: BookOpen,
        gradient: 'from-teal-500 to-cyan-500',
        activeBg: 'bg-teal-500/15 dark:bg-cyan-500/20 border-teal-500/30',
        activeText: 'text-teal-700 dark:text-cyan-300'
      },
      {
        id: 'simple_ai_quiz',
        label: 'Quiz & MCQ Bank',
        icon: FileQuestion,
        gradient: 'from-amber-500 to-rose-500',
        activeBg: 'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500/30',
        activeText: 'text-amber-700 dark:text-amber-300'
      },
      {
        id: 'review',
        label: 'Mistake Book',
        icon: RotateCcw,
        gradient: 'from-rose-600 to-fuchsia-600',
        activeBg: 'bg-rose-500/15 dark:bg-fuchsia-500/20 border-rose-500/30',
        activeText: 'text-rose-700 dark:text-rose-300'
      },
      {
        id: 'ai',
        label: 'AI Tutor & PRISM',
        icon: Bot,
        gradient: 'from-indigo-500 to-cyan-400',
        activeBg: 'bg-indigo-500/15 dark:bg-indigo-500/20 border-indigo-500/30',
        activeText: 'text-indigo-700 dark:text-cyan-300'
      }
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
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Detached Frosted Glass Sidebar Dock */}
      <aside
        id="app-sidebar"
        className={`fixed top-3 left-3 bottom-3 z-50 glass-surface rounded-3xl flex flex-col transition-all duration-200 ease-in-out ${
          isCollapsed ? 'w-[74px]' : 'w-64'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-[120%] lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl clay-violet flex items-center justify-center shrink-0 font-serif font-bold text-base">
              M
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate leading-tight">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Mehran&apos;s</span>
                <span className="font-serif font-bold text-slate-900 dark:text-white tracking-tight text-base truncate">
                  NMDCAT Pro
                </span>
              </div>
            )}
          </div>

          <button
            id="sidebar-collapse-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-violet-500/10 transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Primary 5 Color-Coded Study Pillars */}
        <nav className="flex-1 overflow-y-auto px-3 pt-5 pb-3 space-y-1.5 custom-scrollbar">
          {!isCollapsed && (
            <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Study Pillars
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
                className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-sm font-medium border transition-all active:scale-[0.98] cursor-pointer ${
                  isActive
                    ? `${item.activeBg} ${item.activeText} font-semibold shadow-xs`
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
                    isActive
                      ? `bg-gradient-to-br ${item.gradient} text-white shadow-md`
                      : 'bg-slate-200/70 dark:bg-white/8 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                {!isCollapsed && (
                  <div className="flex-1 flex items-center justify-between truncate">
                    <span className="truncate">{item.label}</span>
                    {mistakeCount > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white shadow-xs">
                        {mistakeCount}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Utilities cleanly pushed to bottom */}
        <div className="mt-auto px-3 pt-4 pb-3 border-t border-slate-200/70 dark:border-white/10 space-y-1 shrink-0">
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
                    ? 'bg-violet-500/15 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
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
              title={isDarkMode ? 'Switch to Sunrise Prism Light Mode' : 'Switch to Aurora Twilight Dark Mode'}
              className={`w-full mt-2 flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold neu-pill text-slate-800 dark:text-slate-100 cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : ''
              }`}
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-violet-600 shrink-0" />
              )}
              {!isCollapsed && <span className="truncate">{isDarkMode ? 'Sunrise Prism' : 'Aurora Twilight'}</span>}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
