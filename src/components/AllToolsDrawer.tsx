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
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] bg-[#FFFFFF] dark:bg-[#16161A] border border-black/[0.08] dark:border-white/[0.10] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold tracking-[-0.02em] text-[#111113] dark:text-[#F5F5F7]">
              All Study Tools
            </h3>
            <p className="text-xs text-[#5C5C66] dark:text-[#9A9AA5]">
              Jump directly to any feature in one click
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5C5C66] dark:text-[#9A9AA5] hover:text-[#111113] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors duration-150 cursor-pointer"
            aria-label="Close All Tools"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {groups.map((group) => (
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
                      className="min-h-[64px] p-3 rounded-xl studio-card-interactive text-left flex items-start gap-2.5 cursor-pointer group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#F2F2EF] dark:bg-[#111114] border border-black/[0.06] dark:border-white/[0.07] text-[#5C5C66] dark:text-[#9A9AA5] group-hover:text-[#22C997] dark:group-hover:text-[#22C997] flex items-center justify-center shrink-0 mt-0.5 transition-colors duration-150">
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#111113] dark:text-[#F5F5F7] leading-tight">
                          {tile.label}
                        </p>
                        <p className="text-[11px] text-[#8A8A96] dark:text-[#64646F] mt-0.5 leading-snug">
                          {tile.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
