import {
  SubjectType,
  MCQQuestion,
  AiChatMessage,
  FormulaItem,
  ReactionItem,
  DefinitionItem,
  ConceptMindMap
} from '../types';

export type TopicMasteryStageId =
  | 'notes'
  | 'core_aids'
  | 'mindmap_traps'
  | 'flashcards_tutor'
  | 'mcqs_weak_areas'
  | 'final_test'
  // Legacy aliases kept for backward compatibility with older saved sessions
  | 'tutor'
  | 'mindmap'
  | 'mnemonics'
  | 'formulas'
  | 'reactions'
  | 'definitions'
  | 'traps'
  | 'flashcards'
  | 'mcqs'
  | 'weak_areas';

export type TopicMasteryChatMessage = AiChatMessage;

export interface TopicMasteryStageDefinition {
  id: TopicMasteryStageId;
  label: string;
  shortLabel: string;
  description: string;
  iconName: string;
  icon?: any;
  badge?: string;
}

export type TopicMasteryStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Practicing'
  | 'Strong'
  | 'Needs Review'
  | 'Mastered';

export interface TopicMasteryContext {
  subjectId: SubjectType | string;
  subjectName: string;
  chapterId: string;
  chapterName: string;
  topicId: string;
  topicName: string;
  sessionId: string;
}

export interface TopicMasteryMCQResult {
  questionId: string;
  questionText: string;
  selectedOption: number;
  correctIndex: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
  explanation?: string;
}

export interface TopicMasteryFlashcardResult {
  cardId: string;
  front: string;
  recalled: boolean;
}

export interface TopicMasteryFinalTestResult {
  attemptId: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeSpentSeconds: number;
  completedAt: string;
  userAnswers: Record<number, number>;
  questions: MCQQuestion[];
}

export interface TopicMasteryStageData {
  notes?: string[];
  formulas?: FormulaItem[];
  reactions?: ReactionItem[];
  definitions?: DefinitionItem[];
  mnemonics?: any[];
  traps?: any[];
  mindMap?: ConceptMindMap | null;
}

export interface TopicMasterySession {
  // Standardized canonical fields + legacy aliases kept in sync
  id: string;
  sessionId: string;
  userId: string;
  subject: SubjectType;
  subjectId: string;
  subjectName: string;
  chapter: string;
  chapterId: string;
  chapterName: string;
  topicId: string;
  topic: string;
  topicName: string;
  status: 'in_progress' | 'completed' | 'abandoned' | 'not_started';
  currentStage: TopicMasteryStageId;
  completedStages: TopicMasteryStageId[];
  progressPercentage: number;
  progress: number;
  masteryScore: number;
  masteryStatus: TopicMasteryStatus;
  tutorConversation: AiChatMessage[];
  mcqResults: TopicMasteryMCQResult[];
  mcqPerformance: TopicMasteryMCQResult[];
  flashcardResults: TopicMasteryFlashcardResult[];
  flashcardPerformance: TopicMasteryFlashcardResult[];
  weakAreas: string[];
  remediationHistory?: any[];
  stageData?: TopicMasteryStageData;
  finalTestResult?: TopicMasteryFinalTestResult;
  timeSpentMinutes: number;
  timeSpent: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  sessionNotes?: string;
}
