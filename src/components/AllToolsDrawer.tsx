import React from 'react';
import {
  X,
  BookOpen,
  BookMarked,
  FileText,
  Bot,
  Sparkles,
  FolderOpen,
  AlertTriangle,
  ClipboardCheck,
  RotateCcw,
  Clock,
  History,
  Target,
  Printer,
  ShieldCheck,
  Atom,
  Timer
} from 'lucide-react';
import { dispatchAppAction } from '../utils/appActions';

interface ToolTile {
  label: string;
  subtitle: string;
  icon: React.ElementType;
  onClick: () => void;
}

interface AllToolsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToTab: (tabId: string) => void;
}

export const AllToolsDrawer: React.FC<AllToolsDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateToTab
}) => {
  if (!isOpen) return null;

  const go = (tabId: string, action?: () => void) => {
    onClose();
    if (tabId) onNavigateToTab(tabId);
    if (action) {
      window.setTimeout(action, 40);
    }
  };

  const groups: { title: string; tiles: ToolTile[] }[] = [
    {
      title: 'Learn',
      tiles: [
        {
          label: 'Topic Mastery',
          subtitle: '6-step guided mastery flow',
          icon: BookOpen,
          onClick: () => go('topic_mastery')
        },
        {
          label: 'Physical Book Tracker',
          subtitle: 'Track hard-copy pages daily',
          icon: BookMarked,
          onClick: () => go('book_tracker')
        },
        {
          label: 'Notes & Doubts',
          subtitle: 'High-yield notes & book doubts',
          icon: FileText,
          onClick: () => go('topic_mastery')
        },
        {
          label: 'AI Tutor',
          subtitle: 'Voice, Feynman & step-by-step',
          icon: Bot,
          onClick: () => go('ai_chat')
        }
      ]
    },
    {
      title: 'Practice',
      tiles: [
        {
          label: 'AI Quiz Generator',
          subtitle: 'Instant custom NMDCAT MCQs',
          icon: Sparkles,
          onClick: () => go('simple_ai_quiz')
        },
        {
          label: 'Saved MCQ Bank',
          subtitle: 'Browse & retry saved quizzes',
          icon: FolderOpen,
          onClick: () => go('simple_ai_quiz', () => dispatchAppAction('open_saved_mcqs'))
        },
        {
          label: '5-Min Traps Mode',
          subtitle: 'High-difficulty exceptions & traps',
          icon: AlertTriangle,
          onClick: () => go('simple_ai_quiz', () => dispatchAppAction('open_traps_mode'))
        },
        {
          label: 'Mock Exam',
          subtitle: 'Timed PMDC exam simulator',
          icon: ClipboardCheck,
          onClick: () => go('practice')
        }
      ]
    },
    {
      title: 'Review',
      tiles: [
        {
          label: 'Mistake Book',
          subtitle: 'Tagged errors & explanations',
          icon: RotateCcw,
          onClick: () => go('mistake_book')
        },
        {
          label: 'Spaced Repetition Due',
          subtitle: '1d → 3d → 7d → 14d queue',
          icon: Clock,
          onClick: () => go('srs_review')
        },
        {
          label: 'Session History',
          subtitle: 'Past Topic Mastery sessions',
          icon: History,
          onClick: () => go('topic_mastery', () => dispatchAppAction('open_session_history'))
        },
        {
          label: 'Weak Areas',
          subtitle: 'High-priority gap repair',
          icon: Target,
          onClick: () => go('weak_topics')
        }
      ]
    },
    {
      title: 'Tools',
      tiles: [
        {
          label: 'Export A5/A4 Sheet',
          subtitle: 'Printable study & pocket sheets',
          icon: Printer,
          onClick: () => go('topic_mastery', () => dispatchAppAction('open_export_sheet'))
        },
        {
          label: 'PRISM Synthesis',
          subtitle: 'Source-audited knowledge packs',
          icon: ShieldCheck,
          onClick: () => go('prism')
        },
        {
          label: 'Constants & Units',
          subtitle: 'SI units, formulas & conversions',
          icon: Atom,
          onClick: () => {
            onClose();
            dispatchAppAction('open_constants');
          }
        },
        {
          label: 'Pomodoro Timer',
          subtitle: '25/5 & 50/10 focus logger',
          icon: Timer,
          onClick: () => go('dashboard', () => dispatchAppAction('open_timer'))
        }
      ]
    }
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] glass-surface rounded-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">All Study Tools</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jump directly to any feature in 1 click
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-violet-500/10 cursor-pointer"
            aria-label="Close All Tools"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 custom-scrollbar">
          {groups.map((group) => {
            const grad =
              group.title === 'Learn'
                ? 'from-teal-500 to-cyan-500'
                : group.title === 'Practice'
                ? 'from-amber-500 to-rose-500'
                : group.title === 'Review'
                ? 'from-rose-600 to-fuchsia-600'
                : 'from-violet-600 to-indigo-600';
            return (
              <div key={group.title} className="space-y-2.5">
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  {group.title}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {group.tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.label}
                        type="button"
                        onClick={tile.onClick}
                        className="min-h-[68px] p-3.5 rounded-2xl clay-card text-left flex items-start gap-2.5 cursor-pointer group"
                      >
                        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${grad} text-white flex items-center justify-center shrink-0 mt-0.5 shadow-md`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                            {tile.label}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                            {tile.subtitle}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
