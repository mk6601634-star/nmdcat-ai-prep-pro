import {
  SubjectType,
  MCQQuestion
} from '../types';
import {
  TopicMasteryStageId,
  TopicMasteryStageDefinition,
  TopicMasterySession,
  TopicMasteryStatus,
  TopicMasteryMCQResult,
  TopicMasteryFlashcardResult
} from '../types/topicMastery';
import { filterCanonicalMCQs } from '../lib/mcqRetrievalService';
import {
  Bot,
  Network,
  FileText,
  Calculator,
  AlertTriangle,
  FlaskConical,
  Brain,
  BookOpen,
  Layers,
  CheckCircle2,
  Zap,
  Trophy
} from 'lucide-react';

const STAGE_ICON_MAP: Record<string, any> = {
  Bot,
  Network,
  FileText,
  Calculator,
  AlertTriangle,
  FlaskConical,
  Brain,
  BookOpen,
  Layers,
  CheckCircle2,
  Zap,
  Trophy
};

/**
 * Maps any legacy stage ID to its canonical 6-step stage ID
 */
export function normalizeStageId(stageId?: string | null): TopicMasteryStageId {
  switch (stageId) {
    case 'notes':
      return 'notes';
    case 'core_aids':
    case 'formulas':
    case 'reactions':
    case 'definitions':
    case 'mnemonics':
      return 'core_aids';
    case 'mindmap_traps':
    case 'mindmap':
    case 'traps':
      return 'mindmap_traps';
    case 'flashcards_tutor':
    case 'flashcards':
    case 'tutor':
      return 'flashcards_tutor';
    case 'mcqs_weak_areas':
    case 'mcqs':
    case 'weak_areas':
      return 'mcqs_weak_areas';
    case 'final_test':
      return 'final_test';
    default:
      return 'notes';
  }
}

/**
 * Returns the clean, logical 6-step learning progression across all subjects.
 * Relevant subject-specific sub-tools are grouped inside each step.
 */
export function getRelevantStagesForSubject(
  subject: SubjectType | string,
  _topicName?: string
): TopicMasteryStageDefinition[] {
  const s = (subject || 'Biology').toLowerCase();

  const coreAidsDescription =
    s === 'physics'
      ? 'Equations, SI units, dimensions, and key derivations'
      : s === 'chemistry'
      ? 'Chemical reactions, physical formulas, core definitions & mnemonics'
      : s === 'biology'
      ? 'Key textbook definitions, organelles, pathways & biology mnemonics'
      : s === 'english'
      ? 'Grammar rules, high-yield vocabulary & memory mnemonics'
      : 'Core logical deduction patterns & analytical frameworks';

  const coreAidsIcon =
    s === 'physics'
      ? 'Calculator'
      : s === 'chemistry'
      ? 'FlaskConical'
      : 'BookOpen';

  const stages: TopicMasteryStageDefinition[] = [
    {
      id: 'notes',
      label: 'Notes & Concepts',
      shortLabel: 'Notes & Concepts',
      description: 'Core PMDC explanation, high-yield takeaways, and revision checklist',
      iconName: 'FileText'
    },
    {
      id: 'core_aids',
      label: 'Core Aids',
      shortLabel: 'Core Aids',
      description: coreAidsDescription,
      iconName: coreAidsIcon
    },
    {
      id: 'mindmap_traps',
      label: 'Mind Map & Traps',
      shortLabel: 'Mind Map & Traps',
      description: 'Visual concept architecture + common PMDC exam traps & applications',
      iconName: 'Network'
    },
    {
      id: 'flashcards_tutor',
      label: 'Flashcards & AI Tutor',
      shortLabel: 'Flashcards & Tutor',
      description: 'Active recall flashcards + targeted AI Tutor Q&A before testing',
      iconName: 'Layers'
    },
    {
      id: 'mcqs_weak_areas',
      label: 'Practice MCQs & Weak Areas',
      shortLabel: 'MCQs & Repair',
      description: 'Guided PMDC practice MCQs + immediate weak-area diagnostic repair',
      iconName: 'CheckCircle2'
    },
    {
      id: 'final_test',
      label: 'Final Test',
      shortLabel: 'Final Test',
      description: 'Timed mastery assessment with score breakdown and certification',
      iconName: 'Trophy'
    }
  ];

  return stages.map(stage => ({
    ...stage,
    icon: STAGE_ICON_MAP[stage.iconName] || BookOpen
  }));
}

/**
 * Single authoritative helper to get the next stage in the 6-step sequence
 */
export function getNextStage(
  subject: SubjectType | string,
  currentStage: TopicMasteryStageId | string
): TopicMasteryStageId | null {
  const stages = getRelevantStagesForSubject(subject);
  const normalized = normalizeStageId(currentStage);
  const idx = stages.findIndex(s => s.id === normalized);
  if (idx < 0 || idx >= stages.length - 1) return null;
  return stages[idx + 1].id;
}

/**
 * Helper to get the previous stage in the 6-step sequence
 */
export function getPreviousStage(
  subject: SubjectType | string,
  currentStage: TopicMasteryStageId | string
): TopicMasteryStageId | null {
  const stages = getRelevantStagesForSubject(subject);
  const normalized = normalizeStageId(currentStage);
  const idx = stages.findIndex(s => s.id === normalized);
  if (idx <= 0) return null;
  return stages[idx - 1].id;
}

/**
 * Filter database MCQs strictly matching Subject and Topic/Chapter
 */
export function filterDatabaseMCQsForTopic(
  allMcqs: MCQQuestion[],
  subject: SubjectType | string,
  chapter: string,
  topic: string
): MCQQuestion[] {
  if (!allMcqs || allMcqs.length === 0) return [];

  const result = filterCanonicalMCQs(allMcqs, {
    subjectId: subject as SubjectType,
    chapterId: chapter,
    topicId: topic,
    count: 50,
    allowShuffle: false
  });

  return result.questions;
}

/**
 * Determines recommended next uncompleted stage
 */
export function getRecommendedNextStage(
  subject: SubjectType | string,
  completedStages: TopicMasteryStageId[]
): TopicMasteryStageId | null {
  const stages = getRelevantStagesForSubject(subject || 'Biology');
  const normalizedCompleted = new Set((completedStages || []).map(normalizeStageId));
  for (const s of stages) {
    if (!normalizedCompleted.has(s.id)) {
      return s.id;
    }
  }
  return null;
}

/**
 * Deterministic Mastery Score Calculation (0-100)
 */
export function calculateTopicMasteryScore(session: Partial<TopicMasterySession> | any): number {
  if (!session) return 0;
  const subject = (session.subjectName || session.subject || 'Biology') as SubjectType;
  const relevantStages = getRelevantStagesForSubject(subject);
  const validStageIds = new Set(relevantStages.map(s => s.id));
  const completedSet = new Set(
    ((session.completedStages || []) as string[])
      .map(normalizeStageId)
      .filter(id => validStageIds.has(id))
  );
  const totalStages = relevantStages.length || 6;

  // 1. Stage Progress (Max 20 points)
  const stageRatio = Math.min(1, completedSet.size / totalStages);
  const stageProgressPoints = Math.round(stageRatio * 20);

  // 2. Practice MCQ Accuracy (Max 30 points)
  const mcqResults = session.mcqResults || session.mcqPerformance || [];
  let mcqAccuracyPoints = 0;
  if (mcqResults.length > 0) {
    const correctCount = mcqResults.filter((r: any) => r.isCorrect).length;
    mcqAccuracyPoints = Math.round((correctCount / mcqResults.length) * 30);
  }

  // 3. Flashcard Retention (Max 20 points)
  const flashcardResults = session.flashcardResults || session.flashcardPerformance || [];
  let flashcardPoints = 0;
  if (flashcardResults.length > 0) {
    const recalledCount = flashcardResults.filter((r: any) => r.recalled).length;
    flashcardPoints = Math.round((recalledCount / flashcardResults.length) * 20);
  }

  // 4. Final Test Score (Max 30 points)
  let finalTestPoints = 0;
  if (session.finalTestResult) {
    const percentage = session.finalTestResult.percentage || 0;
    finalTestPoints = Math.round((percentage / 100) * 30);
  }

  return Math.min(100, Math.max(0, stageProgressPoints + mcqAccuracyPoints + flashcardPoints + finalTestPoints));
}

/**
 * Computes canonical TopicMasteryStatus from session metrics
 */
export function computeTopicMasteryStatus(session: Partial<TopicMasterySession> | any): TopicMasteryStatus {
  const score = calculateTopicMasteryScore(session);
  const finalPct = session?.finalTestResult?.percentage;

  if (session?.status === 'completed') {
    if ((typeof finalPct === 'number' && finalPct >= 80) || score >= 80) {
      return 'Mastered';
    }
    return 'Needs Review';
  }

  if (score >= 85) return 'Mastered';
  if (score >= 70) return 'Strong';
  if (score >= 40) return 'Practicing';
  if ((session?.completedStages || []).length > 0 || (session?.mcqResults || session?.mcqPerformance || []).length > 0) {
    return 'In Progress';
  }
  return 'Not Started';
}

/**
 * Normalizes any raw/legacy session object so both canonical and alias fields are always present
 */
export function normalizeTopicMasterySession(raw: Partial<TopicMasterySession> | any): TopicMasterySession {
  const sessionId = raw.sessionId || raw.id || `tms_${Date.now()}`;
  const subjectName = (raw.subjectName || raw.subject || 'Biology') as SubjectType;
  const chapterName = raw.chapterName || raw.chapter || 'General Unit';
  const topicName = raw.topicName || raw.topic || 'Untitled Topic';
  const relevantStages = getRelevantStagesForSubject(subjectName);
  const validStageIds = new Set(relevantStages.map(s => s.id));

  const normalizedCompleted = Array.from(
    new Set(
      ((raw.completedStages || []) as string[])
        .map(normalizeStageId)
        .filter(id => validStageIds.has(id))
    )
  );

  const progressPercentage = Math.min(
    100,
    Math.round((normalizedCompleted.length / (relevantStages.length || 6)) * 100)
  );

  const mcqList: TopicMasteryMCQResult[] = raw.mcqResults || raw.mcqPerformance || [];
  const flashcardList: TopicMasteryFlashcardResult[] = raw.flashcardResults || raw.flashcardPerformance || [];
  const weakAreas: string[] =
    Array.isArray(raw.weakAreas) && raw.weakAreas.length > 0
      ? raw.weakAreas
      : identifyWeakAreasFromResults(mcqList, flashcardList);

  const timeSpentMinutes =
    typeof raw.timeSpentMinutes === 'number'
      ? raw.timeSpentMinutes
      : typeof raw.timeSpent === 'number'
      ? raw.timeSpent
      : 0;

  const base: TopicMasterySession = {
    id: sessionId,
    sessionId,
    userId: raw.userId || '',
    subject: subjectName,
    subjectId: (raw.subjectId || subjectName).toLowerCase(),
    subjectName,
    chapter: chapterName,
    chapterId: raw.chapterId || chapterName.toLowerCase().replace(/\s+/g, '-'),
    chapterName,
    topicId: raw.topicId || topicName.toLowerCase().replace(/[^a-z0-9]/g, '_'),
    topic: topicName,
    topicName,
    studyMode: raw.studyMode === 'full_chapter' ? 'full_chapter' : 'single_topic',
    classLevel: raw.classLevel === '11th' || raw.classLevel === '12th' ? raw.classLevel : undefined,
    status: raw.status === 'completed' ? 'completed' : raw.status === 'abandoned' ? 'abandoned' : 'in_progress',
    currentStage: normalizeStageId(raw.currentStage),
    completedStages: normalizedCompleted,
    progressPercentage,
    progress: progressPercentage,
    masteryScore: 0,
    masteryStatus: 'In Progress',
    tutorConversation: Array.isArray(raw.tutorConversation) ? raw.tutorConversation : [],
    mcqResults: mcqList,
    mcqPerformance: mcqList,
    flashcardResults: flashcardList,
    flashcardPerformance: flashcardList,
    weakAreas,
    remediationHistory: Array.isArray(raw.remediationHistory) ? raw.remediationHistory : [],
    stageData: raw.stageData || {},
    finalTestResult: raw.finalTestResult,
    timeSpentMinutes,
    timeSpent: timeSpentMinutes,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    completedAt: raw.completedAt,
    sessionNotes: raw.sessionNotes
  };

  base.masteryScore = calculateTopicMasteryScore(base);
  base.masteryStatus = computeTopicMasteryStatus(base);
  return base;
}

/**
 * Identifies distinct conceptual weak areas from wrong MCQ choices and unrecalled flashcards
 */
export function identifyWeakAreasFromResults(
  mcqResults: TopicMasteryMCQResult[],
  flashcardResults: TopicMasteryFlashcardResult[]
): string[] {
  const weakAreas: Set<string> = new Set();

  for (const mcq of mcqResults || []) {
    if (!mcq.isCorrect && mcq.questionText) {
      const clean = mcq.questionText
        .replace(/^(which of the following|what is the|how does|why is|in which|identify the|all of the following are true except)/i, '')
        .replace(/[?.:]/g, '')
        .trim();
      if (clean.length > 8) {
        weakAreas.add(clean.slice(0, 60));
      }
    }
  }

  for (const card of flashcardResults || []) {
    if (!card.recalled && card.front) {
      weakAreas.add(card.front.replace(/[?.:]/g, '').trim().slice(0, 60));
    }
  }

  return Array.from(weakAreas).slice(0, 8);
}
