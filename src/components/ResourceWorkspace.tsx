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
      {/* Subject Context Bar */}
      <SubjectSelector
        variant="bar"
        value={selectedSubject}
        onChange={setSelectedSubject}
        label="Subject"
        allowedSubjects={['Biology', 'Chemistry', 'Physics']}
      />

      <div className="flex items-center gap-1.5 pb-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto no-scrollbar">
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
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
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


