import React from 'react';
import {
  Home,
  Target,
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
  }[];
}

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'primary',
    label: 'Workspace',
    icon: Home,
    items: [
      { id: 'dashboard', label: 'Home', icon: Home },
      { id: 'topic_mastery', label: 'Topic Mastery', icon: Target },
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
          className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Floating Detached Frosted Glass Sidebar Dock */}
      <aside
        id="app-sidebar"
        className={`fixed top-0 left-0 bottom-0 lg:top-3 lg:left-3 lg:bottom-3 z-50 lg:rounded-[1.75rem] border-r lg:border flex flex-col transition-all duration-200 ease-out ${
          isCollapsed ? 'w-[68px]' : 'w-60'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Luxury Brand Crest Header */}
        <div className="h-16 px-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white border border-white/40 flex items-center justify-center shrink-0 shadow-[0_8px_22px_-4px_rgba(124,58,237,0.6)]">
              <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20" />
                <path d="M7 6c0-2 2.2-3 5-3s5 1 5 3-2.2 3-5 3-5 1-5 3 2.2 3 5 3 5 1 5 3" />
                <circle cx="12" cy="4" r="1.2" fill="currentColor" />
              </svg>
            </div>
            {!isCollapsed && (
              <div className="flex flex-col truncate leading-tight">
                <span className="font-display text-[15px] font-bold tracking-tight text-[#14122B] dark:text-[#F5F7FF] truncate">
                  NMDCAT <span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 dark:from-violet-300 dark:via-fuchsia-300 dark:to-cyan-300 bg-clip-text text-transparent">Pro</span>
                </span>
                <span className="text-[10.5px] font-semibold tracking-wide text-[#76729A] dark:text-[#7F8BB5]">
                  Mehran&apos;s Prism Studio
                </span>
              </div>
            )}
          </div>

          <button
            id="sidebar-collapse-toggle"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-[#5C5C66] dark:text-[#9A9AA5] hover:text-[#111113] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {/* Primary 5 Study Sections */}
        <nav className="flex-1 overflow-y-auto px-3 pt-4 pb-3 space-y-0.5 custom-scrollbar">
          {!isCollapsed && (
            <p className="px-2.5 pb-2 studio-eyebrow">Workspace</p>
          )}
          {primaryItems.map(item => {
            const Icon = item.icon;
            const isActive = isItemActive(item.id);
            const mistakeCount = item.id === 'review' ? savedMistakes.filter(m => !m.isResolved).length : 0;
            const activePillClass =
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
                id={`nav-item-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] transition-all duration-200 active:scale-[0.985] cursor-pointer ${
                  isActive
                    ? `${activePillClass} font-bold`
                    : 'text-[#495954] dark:text-[#98AAA3] hover:text-[#0F1A17] dark:hover:text-[#F2F6F4] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] font-medium'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? '' : 'text-[#7B8A84] dark:text-[#647770]'
                  }`}
                  strokeWidth={1.8}
                />
                {!isCollapsed && (
                  <div className="flex-1 flex items-center justify-between truncate">
                    <span className="truncate">{item.label}</span>
                    {mistakeCount > 0 && (
                      <span className={`text-[10.5px] font-bold tabular-nums px-2 py-0.5 rounded-full ${isActive ? 'bg-black/20' : 'bg-[#E11D48]/15 text-[#E11D48] dark:text-[#FB7185]'}`}>
                        {mistakeCount}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Utilities cleanly separated at bottom */}
        <div className="mt-auto px-3 pt-4 pb-3 border-t border-black/[0.07] dark:border-white/[0.08] space-y-0.5 shrink-0">
          {footerItems.map(item => {
            const Icon = item.icon;
            const isActive = isItemActive(item.id);

            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-black/[0.06] dark:bg-white/[0.08] text-[#111113] dark:text-[#F5F5F7] font-medium'
                    : 'text-[#5C5C66] dark:text-[#9A9AA5] hover:text-[#111113] dark:hover:text-[#F5F5F7] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 text-[#8A8A96] dark:text-[#64646F]" strokeWidth={1.5} />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}

          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              title={isDarkMode ? 'Switch to Porcelain Alabaster Light Mode' : 'Switch to Obsidian Velvet Dark Mode'}
              className={`w-full mt-2 flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-semibold studio-btn-secondary cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : ''
              }`}
            >
              {isDarkMode ? (
                <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.9} />
              ) : (
                <Moon className="w-3.5 h-3.5 text-violet-600 shrink-0" strokeWidth={1.9} />
              )}
              {!isCollapsed && <span className="truncate">{isDarkMode ? 'Aurora Light' : 'Twilight Dark'}</span>}
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
