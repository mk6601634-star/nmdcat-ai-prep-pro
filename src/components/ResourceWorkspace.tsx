import React, { useState } from 'react';
import UiCard from './UiCard';
import { ConceptNotesExplorer } from './ConceptNotesExplorer';
import { FlashcardsView } from './FlashcardsView';
import { ReferenceLibraries } from './ReferenceLibraries';
import { PrismWorkspace } from './prism/PrismWorkspace';
import { SubjectSelector } from './SubjectSelector';
import {
  FileText,
  Layers,
  Calculator,
  FlaskConical,
  BookMarked,
  Network,
  Lightbulb,
  BrainCircuit,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import type { User } from '../lib/firebase';
import { SavedMistake, ExamAttempt, SubjectType } from '../types';

export interface ResourceWorkspaceProps {
  activeSubTab: string;
  onNavigateToTab: (tabId: string) => void;
  firebaseUser?: User | null;
  onSignInGoogle?: () => void;
  savedMistakes?: SavedMistake[];
  setSavedMistakes?: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  setExamHistory?: React.Dispatch<React.SetStateAction<ExamAttempt[]>>;
}

export const ResourceWorkspace: React.FC<ResourceWorkspaceProps> = ({
  activeSubTab,
  onNavigateToTab,
  firebaseUser,
  onSignInGoogle,
  savedMistakes = [],
  setSavedMistakes,
  setExamHistory
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectType>('Biology');

  const effectiveSubTab = [
    'prism',
    'notes',
    'flashcards',
    'formula_lib',
    'reaction_lib',
    'definitions',
    'mind_maps',
    'mnemonics',
    'knowledge_graph',
    'vault'
  ].includes(activeSubTab)
    ? activeSubTab
    : 'notes';

  return (
    <div className="space-y-5">
      {/* Vibrant Indigo-Teal Glass Banner */}
      <div className="aurora-banner relative overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 p-6 shadow-[0_20px_50px_-14px_rgba(99,102,241,0.48)] border border-white/30">
        <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-white/25 blur-3xl" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[10.5px] font-extrabold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Reference Vault &amp; Visual Libraries</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">Study Resources &amp; Libraries</h2>
          <p className="jewel-muted text-xs sm:text-sm mt-0.5">
            Explore curated notes, flashcards, Physics formulas, Chemistry reactions, mnemonics, and knowledge graphs.
          </p>
        </div>
      </div>

      {/* Subject Context Bar */}
      <SubjectSelector
        variant="bar"
        value={selectedSubject}
        onChange={setSelectedSubject}
        label="Subject"
        allowedSubjects={['Biology', 'Chemistry', 'Physics']}
      />

      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl studio-well overflow-x-auto no-scrollbar">
        {[
          { id: 'notes', label: 'Notes', icon: FileText },
          { id: 'flashcards', label: 'Flashcards', icon: Layers },
          { id: 'formula_lib', label: 'Formulas', icon: Calculator },
          { id: 'reaction_lib', label: 'Reactions', icon: FlaskConical },
          { id: 'definitions', label: 'Definitions', icon: BookMarked },
          { id: 'mind_maps', label: 'Mind Maps', icon: Network },
          { id: 'mnemonics', label: 'Mnemonics', icon: Lightbulb },
          { id: 'knowledge_graph', label: 'Knowledge Graph', icon: BrainCircuit }
        ].map(sub => {
          const Icon = sub.icon;
          const isActive = effectiveSubTab === sub.id;

          return (
            <button
              key={sub.id}
              onClick={() => onNavigateToTab(sub.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isActive
                  ? 'clay-lavender shadow-md'
                  : 'text-[#4B4870] dark:text-[#B4BEE0] hover:text-[#14122B] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* View Content Switching */}
      {effectiveSubTab === 'prism' && (
        <PrismWorkspace
          firebaseUser={firebaseUser}
          onSignIn={onSignInGoogle}
          savedMistakes={savedMistakes}
          setSavedMistakes={setSavedMistakes}
          setExamHistory={setExamHistory}
          selectedSubject={selectedSubject}
          onSubjectChange={setSelectedSubject}
        />
      )}

      {effectiveSubTab === 'notes' && (
        <ConceptNotesExplorer
          firebaseUser={firebaseUser}
          onSignIn={onSignInGoogle}
          selectedSubject={selectedSubject}
          onSubjectChange={setSelectedSubject}
        />
      )}

      {effectiveSubTab === 'flashcards' && (
        <FlashcardsView
          firebaseUser={firebaseUser}
          onSignIn={onSignInGoogle}
          selectedSubject={selectedSubject}
          onSubjectChange={setSelectedSubject}
        />
      )}

      {(effectiveSubTab === 'formula_lib' ||
        effectiveSubTab === 'reaction_lib' ||
        effectiveSubTab === 'definitions' ||
        effectiveSubTab === 'mind_maps' ||
        effectiveSubTab === 'mnemonics' ||
        effectiveSubTab === 'knowledge_graph' ||
        effectiveSubTab === 'vault') && (
        <ReferenceLibraries
          firebaseUser={firebaseUser}
          onSignIn={onSignInGoogle}
          activeSubTab={effectiveSubTab}
          selectedSubject={selectedSubject}
          onSubjectChange={setSelectedSubject}
        />
      )}
    </div>
  );
};


