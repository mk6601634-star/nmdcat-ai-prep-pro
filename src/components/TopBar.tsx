import React, { useState } from 'react';
import {
  Search,
  Bell,
  CloudCheck,
  Moon,
  Sun,
  Menu,
  User,
  LogOut,
  ChevronDown,
  RefreshCw,
  Check,
  ShieldCheck,
  LayoutGrid
} from 'lucide-react';
import { ExamAttempt, SavedMistake } from '../types';
import { OfflineSyncBanner } from './OfflineSyncBanner';
import { AllToolsDrawer } from './AllToolsDrawer';

export interface TopBarProps {
  onOpenSearch: () => void;
  onToggleMobileMenu: () => void;
  activeTabTitle: string;
  activeTabCategory?: string;
  userName?: string;
  userEmail?: string;
  userPhotoUrl?: string;
  isFirebaseAuthenticated?: boolean;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
  onNavigateToTab?: (tabId: string) => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
  examHistory?: ExamAttempt[];
  savedMistakes?: SavedMistake[];
  daysRemaining?: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenSearch,
  onToggleMobileMenu,
  activeTabTitle,
  activeTabCategory,
  userName = 'NMDCAT Aspirant',
  userEmail,
  userPhotoUrl,
  isFirebaseAuthenticated = false,
  onSignInGoogle,
  onSignOut,
  onNavigateToTab,
  isDarkMode = false,
  onToggleTheme,
  examHistory = [],
  savedMistakes = [],
  daysRemaining = 26
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showAllTools, setShowAllTools] = useState(false);
  const [activeSwatch, setActiveSwatch] = useState<string | null>(null);

  const CANVAS_SWATCHES = [
    { hex: '#111827', dark: true, name: 'Deep Slate' },
    { hex: '#132220', dark: true, name: 'Forest Ink' },
    { hex: '#1C1917', dark: true, name: 'Warm Stone' },
    { hex: '#1E162B', dark: true, name: 'Velvet Plum' },
    { hex: '#E9EEF5', dark: false, name: 'Cool Mist' },
    { hex: '#EAE4D7', dark: false, name: 'Warm Linen' }
  ];

  const handleSelectSwatch = (swatch: { hex: string; dark: boolean }) => {
    setActiveSwatch(swatch.hex);
    if (onToggleTheme && swatch.dark !== isDarkMode) {
      onToggleTheme();
    }
    document.documentElement.style.setProperty('--bg-canvas', swatch.hex);
    document.documentElement.style.setProperty('--canvas', swatch.hex);
    document.body.style.backgroundColor = swatch.hex;
  };
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState('Just now');
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);

  const handleSyncClick = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setLastSynced(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setSyncToast('Progress synced to cloud.');
      setTimeout(() => setSyncToast(null), 2500);
    }, 500);
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase() || 'MK';
  };
  const userInitials = getInitials(userName);

  const recentAttempt = examHistory[0];
  const unresolvedCount = savedMistakes.filter(m => !m.isResolved).length;
  const dynamicNotifications = [
    ...(recentAttempt ? [{
      id: 'attempt-notif',
      title: 'Recent Quiz Recorded',
      desc: `Scored ${recentAttempt.score}/${recentAttempt.totalQuestions} (${Math.round((recentAttempt.score / Math.max(1, recentAttempt.totalQuestions)) * 100)}%) in ${recentAttempt.title}.`,
      time: 'Recent',
      tab: 'simple_ai_quiz'
    }] : []),
    ...(unresolvedCount > 0 ? [{
      id: 'mistake-notif',
      title: 'Mistake Book Queue',
      desc: `${unresolvedCount} unresolved mistakes ready for quick review.`,
      time: 'Active',
      tab: 'review'
    }] : []),
    {
      id: 'exam-countdown-notif',
      title: 'NMDCAT Countdown',
      desc: `${daysRemaining} days remaining until your target exam date.`,
      time: 'Schedule',
      tab: 'dashboard'
    }
  ];

  const unreadCount = dynamicNotifications.filter(n => !readNotificationIds.includes(n.id)).length;

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#EFECE3] dark:bg-[#16161A] border-b border-black/[0.08] dark:border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4">
      {syncToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 mt-2 px-4 py-1.5 rounded-full clay-pill-marigold text-xs flex items-center gap-2 z-50">
          <Check className="w-3.5 h-3.5" strokeWidth={2} />
          <span>{syncToast}</span>
        </div>
      )}

      {/* Left: Mobile Menu & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="mobile-hamburger-btn"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-full text-[#5A5854] dark:text-[#9A968E] hover:text-[#141416] dark:hover:text-[#F5F2EB] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          {activeTabCategory && (
            <span className="hidden sm:inline text-xs font-medium text-[#7C7871] dark:text-[#6E6A63]">
              {activeTabCategory} /
            </span>
          )}
          <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-[#141416] dark:text-[#F5F2EB] truncate">
            {activeTabTitle}
          </h1>
        </div>
      </div>

      {/* Center: Tactile Search Pill */}
      <div className="flex-1 max-w-sm mx-2 hidden sm:flex items-center">
        <button
          id="universal-search-trigger"
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3.5 py-1.5 rounded-full bg-[#FFFDF8] dark:bg-[#1B1B20] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/[0.16] dark:hover:border-white/[0.16] text-xs text-[#5A5854] dark:text-[#9A968E] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            <span className="truncate">Search topics, tools, units...</span>
          </div>
          <kbd className="px-1.5 py-0.5 rounded-full bg-[#F6F3EC] dark:bg-[#111114] text-[#5A5854] dark:text-[#9A968E] border border-black/[0.08] dark:border-white/[0.08] text-[10px] font-mono shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Temporary Canvas Swatch Picker */}
        <div
          className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.10]"
          title="Temporary canvas color tester"
        >
          {CANVAS_SWATCHES.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              onClick={() => handleSelectSwatch(sw)}
              title={`${sw.name} (${sw.hex})`}
              aria-label={`Set canvas to ${sw.hex}`}
              style={{ backgroundColor: sw.hex }}
              className={`w-4 h-4 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                activeSwatch === sw.hex
                  ? 'ring-2 ring-[#FFB703] ring-offset-1 ring-offset-transparent border-white scale-110'
                  : 'border-black/25 dark:border-white/30'
              }`}
            />
          ))}
        </div>

        <OfflineSyncBanner />
        <button
          type="button"
          onClick={() => setShowAllTools(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full studio-btn-secondary text-xs font-semibold cursor-pointer"
          title="All Tools (1-click feature launcher)"
          aria-label="Open All Tools"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-[#141416] dark:text-[#F5F2EB]" strokeWidth={1.75} />
          <span className="hidden sm:inline">All Tools</span>
        </button>
        <button
          onClick={onOpenSearch}
          className="sm:hidden p-2 rounded-xl text-[#5A5854] dark:text-[#9A968E] hover:bg-[#141416]/5 dark:hover:bg-[#F5F2EB]/5 transition-colors cursor-pointer"
          aria-label="Search"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            id="notifications-btn"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#22C997] dark:bg-[#22C997]" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-3 z-50">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Notifications</h3>
                <button
                  onClick={() => setReadNotificationIds(dynamicNotifications.map(n => n.id))}
                  className="text-[11px] font-medium text-[#22C997] dark:text-[#22C997] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="py-2 space-y-1.5 max-h-64 overflow-y-auto custom-scrollbar">
                {dynamicNotifications.map(n => (
                  <button
                    key={n.id}
                    onClick={() => {
                      setReadNotificationIds(prev => [...prev, n.id]);
                      setShowNotifications(false);
                      if (onNavigateToTab && n.tab) onNavigateToTab(n.tab);
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-slate-900 dark:text-slate-100">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Theme Switcher */}
        {onToggleTheme && (
          <button
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg studio-btn-secondary text-xs font-medium cursor-pointer"
            title={isDarkMode ? 'Switch to Gallery Paper Light Mode' : 'Switch to Obsidian Studio Dark Mode'}
          >
            {isDarkMode ? (
              <Sun className="w-3.5 h-3.5 text-[#9A9AA5]" strokeWidth={1.5} />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[#5C5C66]" strokeWidth={1.5} />
            )}
            <span className="hidden xl:inline">{isDarkMode ? 'Light' : 'Dark'}</span>
          </button>
        )}

        {!isFirebaseAuthenticated && onSignInGoogle && (
          <button
            onClick={onSignInGoogle}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg btn-sage text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}

        {/* Profile Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {userPhotoUrl ? (
              <img src={userPhotoUrl} alt={userName} className="w-7 h-7 rounded-full object-cover" />
            ) : (
              <div className="w-7 h-7 rounded-full btn-sage flex items-center justify-center font-semibold text-xs">
                {userInitials}
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-1.5 z-50">
              <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{userName}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {userEmail || (isFirebaseAuthenticated ? 'Cloud Synced' : 'Guest Session')}
                </p>
              </div>

              <div className="py-1 space-y-0.5 text-xs">
                {!isFirebaseAuthenticated && onSignInGoogle && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onSignInGoogle();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg btn-sage text-white font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Sign In with Google</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    if (onNavigateToTab) onNavigateToTab('settings');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Settings &amp; Profile</span>
                </button>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    if (onNavigateToTab) onNavigateToTab('admin');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>Admin Portal</span>
                </button>
                {isFirebaseAuthenticated && onSignOut && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-rose-600 dark:text-[#FF5A6E] hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <AllToolsDrawer
        isOpen={showAllTools}
        onClose={() => setShowAllTools(false)}
        onNavigateToTab={(tabId) => onNavigateToTab?.(tabId)}
      />
    </header>
  );
};
