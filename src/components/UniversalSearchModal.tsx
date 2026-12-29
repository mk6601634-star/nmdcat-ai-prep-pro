import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  BookOpen,
  MessageSquare,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  CornerDownLeft,
  FileQuestion
} from 'lucide-react';
import { SyllabusTopic, SavedMistake, AiConversation } from '../types';
import type { PrismSession } from './prism/prismTypes';
import type { User } from '../lib/firebase';
import {
  subscribeToAiConversations,
  subscribeToUserPrismSessions
} from '../lib/firestoreService';

export interface UniversalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResult: (tabId: string, payload?: any) => void;
  topics?: SyllabusTopic[];
  savedMistakes?: SavedMistake[];
  firebaseUser?: User | null;
}

interface CommandItem {
  id: string;
  category: 'Topics' | 'AI Chats' | 'PRISM' | 'Mistake Book' | 'Quick Jump';
  title: string;
  subtitle: string;
  targetTab: string;
  icon: React.ElementType;
  badge?: string;
}

export const UniversalSearchModal: React.FC<UniversalSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectResult,
  topics = [],
  savedMistakes = [],
  firebaseUser
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [prismSessions, setPrismSessions] = useState<PrismSession[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 40);

    const uid = firebaseUser?.uid;
    if (!uid) {
      try {
        const localPrisms = JSON.parse(localStorage.getItem('nmdcat_prism_sessions') || '[]');
        if (Array.isArray(localPrisms)) setPrismSessions(localPrisms);
      } catch {}
      return;
    }

    const unsubChats = subscribeToAiConversations(uid, setConversations);
    const unsubPrism = subscribeToUserPrismSessions(uid, setPrismSessions);
    return () => {
      unsubChats();
      unsubPrism();
    };
  }, [isOpen, firebaseUser?.uid]);

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [
      {
        id: 'jump-study',
        category: 'Quick Jump',
        title: 'Study — Topic Mastery Browser',
        subtitle: 'Open 6-step Topic Mastery & Syllabus',
        targetTab: 'topic_mastery',
        icon: BookOpen
      },
      {
        id: 'jump-quiz',
        category: 'Quick Jump',
        title: 'Quiz & MCQ Bank',
        subtitle: 'AI Quiz Generator, Saved Bank & Mock Exams',
        targetTab: 'simple_ai_quiz',
        icon: FileQuestion
      },
      {
        id: 'jump-mistakes',
        category: 'Quick Jump',
        title: 'Mistake Book & Spaced Repetition',
        subtitle: `${savedMistakes.filter(m => !m.isResolved).length} unresolved mistakes`,
        targetTab: 'review',
        icon: AlertTriangle
      },
      {
        id: 'jump-ai',
        category: 'Quick Jump',
        title: 'AI Tutor & PRISM Synthesis',
        subtitle: 'Doubt resolution & source-audited knowledge',
        targetTab: 'ai',
        icon: MessageSquare
      }
    ];

    topics.forEach(t => {
      items.push({
        id: `topic-${t.id}`,
        category: 'Topics',
        title: t.topic,
        subtitle: `${t.subject} • ${t.unit}`,
        targetTab: 'topic_mastery',
        icon: BookOpen,
        badge: t.subject
      });
    });

    conversations.forEach(c => {
      items.push({
        id: `chat-${c.id}`,
        category: 'AI Chats',
        title: c.title || 'AI Tutor Conversation',
        subtitle: `${c.subject || 'General'} • ${c.messages?.length || 0} messages`,
        targetTab: 'ai_chat',
        icon: MessageSquare,
        badge: 'Chat'
      });
    });

    prismSessions.forEach(p => {
      items.push({
        id: `prism-${p.id}`,
        category: 'PRISM',
        title: p.topic,
        subtitle: `${p.subject} • ${p.materials?.mcqs?.length || 0} MCQs`,
        targetTab: 'prism',
        icon: ShieldCheck,
        badge: 'PRISM'
      });
    });

    savedMistakes.forEach((m, idx) => {
      items.push({
        id: `mistake-${m.questionId || idx}`,
        category: 'Mistake Book',
        title: m.question?.question?.slice(0, 90) || 'Saved Mistake',
        subtitle: `${m.question?.subject || 'General'} • ${m.question?.topic || m.question?.chapter || 'Review'}`,
        targetTab: 'mistake_book',
        icon: AlertTriangle,
        badge: m.isResolved ? 'Resolved' : 'Open'
      });
    });

    return items;
  }, [topics, conversations, prismSessions, savedMistakes]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 10);
    return allItems
      .filter(
        item =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [query, allItems]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(i => Math.min(Math.max(0, filteredResults.length - 1), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(i => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filteredResults[selectedIndex]) {
        e.preventDefault();
        onSelectResult(filteredResults[selectedIndex].targetTab);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredResults, selectedIndex, onClose, onSelectResult]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start justify-center pt-[10vh] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search topics, saved AI chats, PRISM sessions, or mistakes..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {filteredResults.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No matches found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredResults.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onSelectResult(item.targetTab);
                    onClose();
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.category} &bull; {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" /> Enter to open &bull; &uarr;/&darr; to navigate
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
