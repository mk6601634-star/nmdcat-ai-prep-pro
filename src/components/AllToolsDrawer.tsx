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
          label: 'Topic Mastery ★',
          subtitle: 'Topic or Full KP Board chapter',
          icon: Target,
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
      className="fixed inset-0 z-50 bg-[#0A0F24]/55 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] studio-card rounded-[1.75rem] shadow-2xl flex flex-col overflow-hidden page-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aurora-banner px-6 py-4 bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 flex items-center justify-between gap-2 text-white">
          <div className="relative z-10">
            <h3 className="font-display text-lg font-bold tracking-tight">
              All Study Tools
            </h3>
            <p className="jewel-muted text-xs">
              Jump directly to any feature in one click
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="relative z-10 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors duration-150 cursor-pointer"
            aria-label="Close All Tools"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {groups.map((group) => {
            const badgeGrad =
              group.title === 'Learn'
                ? 'from-emerald-500 to-cyan-500'
                : group.title === 'Practice'
                ? 'from-amber-500 to-pink-500'
                : group.title === 'Review'
                ? 'from-rose-500 to-fuchsia-600'
                : 'from-violet-600 to-cyan-500';
            return (
              <div key={group.title} className="space-y-2.5">
                <h4 className="studio-eyebrow">{group.title}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {group.tiles.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.label}
                        type="button"
                        onClick={tile.onClick}
                        className="min-h-[68px] p-3 rounded-2xl studio-card-interactive text-left flex items-start gap-2.5 cursor-pointer group"
                      >
                        <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${badgeGrad} text-white shadow-md flex items-center justify-center shrink-0 mt-0.5 transition-transform duration-200 group-hover:scale-110`}>
                          <Icon className="w-4 h-4" strokeWidth={1.9} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#14122B] dark:text-[#F5F7FF] leading-tight">
                            {tile.label}
                          </p>
                          <p className="text-[11px] text-[#76729A] dark:text-[#7F8BB5] mt-0.5 leading-snug">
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
