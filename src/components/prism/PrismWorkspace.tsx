import React, { useState, useEffect } from 'react';
import { 
  PrismKnowledgeLayer, 
  PrismGeneratedMaterials, 
  PrismSession, 
  SubjectType 
} from './prismTypes';
import { PrismSourceEvidenceView } from './PrismSourceEvidenceView';
import { PrismMaterialsView } from './PrismMaterialsView';
import { PrismQuizRunner } from './PrismQuizRunner';
import { PMDC_SYLLABUS_TOPICS } from '../../data/nmdcatData';
import { SavedMistake, ExamAttempt } from '../../types';
import { 
  Sparkles, 
  ShieldCheck, 
  BookOpen, 
  FileText, 
  Search, 
  Layers, 
  Brain, 
  CheckCircle2, 
  AlertTriangle, 
  Loader2, 
  FolderOpen, 
  Trash2, 
  Save, 
  RefreshCw, 
  ArrowRight,
  ChevronRight,
  Info
} from 'lucide-react';
import { aiFetch, getAiFriendlyMessage, isAiRequestCancelled } from '../../lib/aiRequest';
import { useAiRequestAction } from '../../lib/useAiRequestAction';
import { AiActionStatus } from '../AiActionStatus';
import {
  StudyScopeSelector,
  StudyScopeMode,
  KPClassLevel,
  isStudyScopeValid
} from '../shared/StudyScopeSelector';
import { 
  saveUserPrismSession, 
  subscribeToUserPrismSessions, 
  deleteUserPrismSession 
} from '../../lib/firestoreService';
import type { User } from '../../lib/firebase';

export interface PrismWorkspaceProps {
  firebaseUser?: User | null;
  onSignIn?: () => void;
  savedMistakes?: SavedMistake[];
  setSavedMistakes?: React.Dispatch<React.SetStateAction<SavedMistake[]>>;
  setExamHistory?: React.Dispatch<React.SetStateAction<ExamAttempt[]>>;
  selectedSubject?: SubjectType;
  onSubjectChange?: (subject: SubjectType) => void;
}

export const PrismWorkspace: React.FC<PrismWorkspaceProps> = ({
  firebaseUser,
  onSignIn,
  savedMistakes = [],
  setSavedMistakes,
  setExamHistory,
  selectedSubject,
  onSubjectChange
}) => {
  // Stepper & Active Stage state
  const [activeStage, setActiveStage] = useState<'input' | 'evidence' | 'materials' | 'quiz' | 'saved'>('input');
  
  // Inputs
  const [subject, setSubject] = useState<SubjectType>(selectedSubject || 'Biology');

  useEffect(() => {
    if (selectedSubject && selectedSubject !== subject) {
      setSubject(selectedSubject);
    }
  }, [selectedSubject]);

  const handleSubjectChange = (newSubject: SubjectType, preserveInputs = false) => {
    setSubject(newSubject);
    onSubjectChange?.(newSubject);
    if (!preserveInputs) {
      setTextbookContent('');
      setExamReferences('');
      setExternalSnippets('');
      setPrismError(null);
    }
  };
  const [topic, setTopic] = useState<string>('');
  const [chapterName, setChapterName] = useState<string>('');
  const [studyMode, setStudyMode] = useState<StudyScopeMode>('single_topic');
  const [classLevel, setClassLevel] = useState<KPClassLevel>('12th');
  const [textbookContent, setTextbookContent] = useState<string>('');
  const [examReferences, setExamReferences] = useState<string>('');
  const [externalSnippets, setExternalSnippets] = useState<string>('');
  const [generationMode, setGenerationMode] = useState<'SIMPLE' | 'ADVANCED' | 'ULTRA_ADVANCED'>('ADVANCED');
  const [prismError, setPrismError] = useState<string | null>(null);

  // Synthesized outputs
  const [currentSession, setCurrentSession] = useState<PrismSession | null>(null);
  const [knowledgeLayer, setKnowledgeLayer] = useState<PrismKnowledgeLayer | null>(null);
  const [materials, setMaterials] = useState<PrismGeneratedMaterials | null>(null);
  const [aiProvider, setAiProvider] = useState<string | null>(null);

  // Research queries
  const [researchQueries, setResearchQueries] = useState<string[]>([]);
  const [isLoadingQueries, setIsLoadingQueries] = useState(false);

  const [showOptionalReferences, setShowOptionalReferences] = useState(false);

  // Saved Sessions list
  const [savedSessions, setSavedSessions] = useState<PrismSession[]>(() => {
    try {
      const saved = localStorage.getItem('nmdcat_prism_sessions');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const prismAction = useAiRequestAction();

  // Sync saved sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('nmdcat_prism_sessions', JSON.stringify(savedSessions));
    } catch {}
  }, [savedSessions]);

  // Subscribe to Firestore for signed in users (Firestore is authoritative so deletions stay deleted)
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToUserPrismSessions(firebaseUser.uid, (sessions) => {
      setSavedSessions(sessions || []);
    });
    return () => unsubscribe();
  }, [firebaseUser]);

  // Pre-fill quick preset topics
  const handleSelectPreset = (presetSubject: SubjectType, presetTopic: string, presetText: string, presetExam: string, presetExternal = '') => {
    handleSubjectChange(presetSubject, true);
    setStudyMode('single_topic');
    setChapterName(presetTopic);
    setTopic(presetTopic);
    setTextbookContent(presetText);
    setExamReferences(presetExam);
    setExternalSnippets(presetExternal);
    setPrismError(null);
  };

  // Generate Supplementary Research Queries
  const handleFetchResearchQueries = async () => {
    if (isLoadingQueries || !topic) return;
    setIsLoadingQueries(true);

    try {
      const data = await aiFetch<{ success: boolean; queries: string[] }>('/api/prism/research-queries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, topic })
      });

      if (data && data.queries) {
        setResearchQueries(data.queries);
      }
    } catch (err) {
      console.warn('Failed to fetch research queries:', err);
    } finally {
      setIsLoadingQueries(false);
    }
  };

  // Run PRISM Synthesis
  const scopeValid = isStudyScopeValid({
    studyMode,
    subject,
    classLevel,
    chapterName,
    topicName: topic
  });

  const handleRunPrismSynthesis = async () => {
    const cleanChapter = chapterName.trim();
    const cleanTopic =
      studyMode === 'full_chapter'
        ? `${cleanChapter} (Full Chapter — ${classLevel} KP Board)`
        : topic.trim();
    if (prismAction.isLoading || !scopeValid || !cleanTopic) return;

    setPrismError(null);
    setKnowledgeLayer(null);
    setMaterials(null);

    try {
      const data = await prismAction.runRequest(
        async (signal) =>
          await aiFetch<{
            success: boolean;
            knowledgeLayer: PrismKnowledgeLayer;
            materials: PrismGeneratedMaterials;
            provider: string;
            error?: string;
          }>('/api/prism/synthesize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subject,
              topic: cleanTopic,
              chapterName: cleanChapter,
              studyMode,
              classLevel,
              excerpt: textbookContent.trim(),
              textbookContent: textbookContent.trim(),
              examReferences: examReferences.trim(),
              externalSnippets: externalSnippets.trim(),
              mode: generationMode,
              generationMode
            })
          }, { signal }),
        {
          pending: `Synthesizing verified ${subject} knowledge for "${cleanTopic}"...`,
          success: `PRISM Synthesis complete for ${subject}: ${cleanTopic}.`,
          cancelled: 'PRISM synthesis cancelled.',
          failure: 'PRISM synthesis failed. Please retry.'
        }
      );

      if (!data || !data.knowledgeLayer || !data.materials) {
        throw new Error(data?.error || 'AI returned an incomplete PRISM synthesis response. Please retry.');
      }

      setKnowledgeLayer(data.knowledgeLayer);
      setMaterials(data.materials);
      setAiProvider(data.provider);

      const newSession: PrismSession = {
        id: `prism_sess_${Date.now()}`,
        userId: firebaseUser ? firebaseUser.uid : 'local_student',
        subject,
        topic: cleanTopic,
        textbookInput: textbookContent.trim(),
        examReferenceInput: examReferences.trim(),
        externalSnippetsInput: externalSnippets.trim(),
        knowledgeLayer: data.knowledgeLayer,
        materials: data.materials,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        provider: data.provider
      };

      setCurrentSession(newSession);
      setSavedSessions(prev => [newSession, ...prev]);

      if (firebaseUser) {
        try {
          await saveUserPrismSession(firebaseUser.uid, newSession);
        } catch (e) {
          console.warn('Failed to background save PRISM session to Firestore', e);
        }
      }

      // Switch to Evidence View automatically
      setActiveStage('evidence');
    } catch (err) {
      if (isAiRequestCancelled(err)) return;
      const friendly = getAiFriendlyMessage(err) || 'PRISM synthesis failed or timed out. Please retry.';
      setPrismError(friendly);
      if (import.meta.env.DEV) console.error('PRISM synthesis failed:', err);
    }
  };

  const handleLoadSession = (session: PrismSession) => {
    setCurrentSession(session);
    setSubject(session.subject);
    setTopic(session.topic);
    setTextbookContent(session.textbookInput);
    setExamReferences(session.examReferenceInput || '');
    setExternalSnippets(session.externalSnippetsInput || '');
    setKnowledgeLayer(session.knowledgeLayer);
    setMaterials(session.materials);
    setAiProvider(session.provider || null);
    setActiveStage('evidence');
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to delete this PRISM session?')) return;
    setSavedSessions(prev => prev.filter(s => s.id !== sessionId));
    if (firebaseUser) {
      try {
        await deleteUserPrismSession(sessionId);
      } catch (e) {
        console.warn('Failed to delete PRISM session in Firestore', e);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* PRISM Top Navigation Banner */}
      <div className="aurora-banner relative overflow-hidden bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 border border-white/30 rounded-3xl p-6 shadow-[0_20px_50px_-14px_rgba(99,102,241,0.52)] space-y-4 text-white">
        <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-white/20 blur-3xl" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>PRISM Engine &bull; Source-Verified Synthesis</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">Source-Audited Knowledge Synthesis</h2>
            <p className="jewel-muted text-xs max-w-2xl leading-relaxed">
              Synthesizes KP Textbook Board &amp; PMDC standards with zero hallucinations and explicit conflict preservation.
            </p>
          </div>

          {/* Saved Sessions Counter & Switcher */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveStage('saved')}
              className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md"
            >
              <FolderOpen className="w-4 h-4 text-[#141416] dark:text-[#22C997]" />
              <span>Saved Sessions ({savedSessions.length})</span>
            </button>
          </div>
        </div>

        {/* Stepper Tabs */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80 overflow-x-auto no-scrollbar">
          {[
            { id: 'input', label: '1. Input & Sources', icon: FileText },
            { id: 'evidence', label: '2. Audited Evidence & Conflicts', icon: ShieldCheck, disabled: !knowledgeLayer },
            { id: 'materials', label: '3. Generated Materials', icon: Layers, disabled: !materials },
            { id: 'quiz', label: '4. Practice Drill & Mistake Vault', icon: Brain, disabled: !materials?.mcqs?.length },
            { id: 'saved', label: '5. Session Vault', icon: FolderOpen }
          ].map(stg => {
            const Icon = stg.icon;
            const isActive = activeStage === stg.id;

            return (
              <button
                key={stg.id}
                onClick={() => !stg.disabled && setActiveStage(stg.id as any)}
                disabled={stg.disabled}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-[#22C997] text-slate-950 shadow-lg shadow-[#22C997] font-extrabold'
                    : stg.disabled
                      ? 'bg-slate-950/40 text-slate-600 border border-slate-900 cursor-not-allowed'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{stg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Status Banner */}
      <AiActionStatus
        statusMessage={prismAction.statusMessage}
        errorMessage={prismAction.errorMessage}
        isLoading={prismAction.isLoading}
      />

      {/* Real Error Banner with Retry (Zero Fake Fallback Data) */}
      {prismError && !prismAction.isLoading && (
        <div className="p-4 rounded-2xl bg-[#FF5A6E]/15 border-2 border-[#FF5A6E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#141416] dark:text-[#F5F2EB]">
            <AlertTriangle className="w-5 h-5 text-[#FF5A6E] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#FF5A6E]">PRISM Synthesis Error</p>
              <p className="mt-0.5">{prismError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRunPrismSynthesis}
            className="px-4 py-2 rounded-full clay-coral text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Synthesis</span>
          </button>
        </div>
      )}

      {/* STAGE 1: INPUT WORKSPACE */}
      {activeStage === 'input' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Input Form */}
          <div className="lg:col-span-8 space-y-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#22C997]" />
                Study Scope & Source Excerpts
              </h3>
            </div>

            {/* Shared 2-Mode Study Scope Selector */}
            <StudyScopeSelector
              value={{
                studyMode,
                subject,
                classLevel,
                chapterName,
                topicName: topic
              }}
              onChange={(next) => {
                if (next.subject !== subject) {
                  handleSubjectChange(next.subject);
                }
                setStudyMode(next.studyMode);
                setClassLevel(next.classLevel);
                setChapterName(next.chapterName);
                setTopic(next.topicName);
              }}
              subjects={['Biology', 'Chemistry', 'Physics']}
              accent="lavender"
              helperHint={
                studyMode === 'full_chapter'
                  ? `PRISM will synthesize the entire ${classLevel} KP Board chapter in exact sequence (Claims/Exceptions, Mind Map, Flashcards, Mnemonics, Formulas & Reactions).`
                  : 'PRISM will audit and synthesize verified claims strictly for this topic within the given chapter.'
              }
            />

            {/* Optional Reference Paste Toggle (Simplified from 3 large boxes) */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowOptionalReferences(prev => !prev)}
                className="text-xs font-medium text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{showOptionalReferences ? 'Hide optional textbook / syllabus excerpt' : 'Add optional textbook or syllabus excerpt'}</span>
              </button>

              {showOptionalReferences && (
                <div className="space-y-3 pt-1">
                  <textarea
                    rows={4}
                    value={textbookContent}
                    onChange={(e) => setTextbookContent(e.target.value)}
                    placeholder="Paste optional textbook sentences, formulas, or syllabus notes..."
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#BCA7FF] leading-relaxed"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={examReferences}
                      onChange={(e) => setExamReferences(e.target.value)}
                      placeholder="Optional PMDC exam reference..."
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#BCA7FF]"
                    />
                    <input
                      type="text"
                      value={externalSnippets}
                      onChange={(e) => setExternalSnippets(e.target.value)}
                      placeholder="Optional scientific literature note..."
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#BCA7FF]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Mode:</span>
                {(['SIMPLE', 'ADVANCED', 'ULTRA_ADVANCED'] as const).map(m => (
                  <button
                    key={m}
                    onClick={() => setGenerationMode(m)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                      generationMode === m ? 'bg-[#BCA7FF]/25 text-[#141416] dark:text-[#BCA7FF] border border-[#BCA7FF]/40' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <button
                onClick={handleRunPrismSynthesis}
                disabled={prismAction.isLoading || !scopeValid}
                className="px-6 py-3 bg-gradient-to-r from-[#22C997] via-teal-400 to-emerald-400 hover:scale-105 text-slate-950 font-black rounded-xl text-xs shadow-xl shadow-[#22C997] flex items-center justify-center gap-2 transition-transform disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {prismAction.isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{prismAction.isLoading ? 'Synthesizing Knowledge...' : 'Execute PRISM Synthesis'}</span>
              </button>
            </div>
          </div>

          {/* Sidebar: Presets & Research Queries Generator */}
          <div className="lg:col-span-4 space-y-4">
            {/* Quick Presets */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <h4 className="text-xs font-bold text-white flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#141416] dark:text-[#22C997]" />
                Quick NMDCAT Benchmark Presets
              </h4>

              <div className="space-y-2">
                <button
                  onClick={() => handleSelectPreset(
                    'Biology',
                    'Cell Membrane & Fluid Mosaic Model',
                    'The cell membrane follows the Fluid Mosaic Model (Singer & Nicolson 1972). Composed of phospholipid bilayer with hydrophobic nonpolar tails and hydrophilic polar heads. Glycoproteins on outer surface form glycocalyx. Cholesterol regulates fluidity.',
                    'PMDC Syllabus: Cell Biology - Structure and Function of Biological Membranes.'
                  )}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-[#22C997]/50 transition-all text-xs space-y-1"
                >
                  <span className="font-bold text-[#141416] dark:text-[#22C997] block">Biology: Fluid Mosaic Model</span>
                  <p className="text-[11px] text-slate-400 line-clamp-1">Lipid bilayer, cholesterol, membrane proteins</p>
                </button>

                <button
                  onClick={() => handleSelectPreset(
                    'Chemistry',
                    'Chemical Equilibrium & Le Chatelier Principle',
                    'At chemical equilibrium, the rate of forward reaction equals the rate of reverse reaction. Dynamic in nature. Kc depends ONLY on temperature. Adding catalyst increases rate but does NOT shift equilibrium or change Kc. According to Le Chatelier, shifting conditions causes the system to counteract change.',
                    'PMDC Syllabus: Chemical Equilibrium - Equilibrium Constant and Factors Affecting Equilibrium.'
                  )}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-[#22C997]/50 transition-all text-xs space-y-1"
                >
                  <span className="font-bold text-[#141416] dark:text-[#22C997] block">Chemistry: Le Chatelier & Kc</span>
                  <p className="text-[11px] text-slate-400 line-clamp-1">Equilibrium constants, temperature effects, catalyst role</p>
                </button>

                <button
                  onClick={() => handleSelectPreset(
                    'Physics',
                    'Work and Energy / Gravitational Potential Energy',
                    'Work is scalar product of Force and Displacement (W = F.d = Fd cos theta). Work is zero when force is perpendicular to displacement. Gravitational potential energy U = mgh near Earth surface, but absolute gravitational PE = -GMm/r. Work-energy theorem states total work equals change in kinetic energy.',
                    'PMDC Syllabus: Work & Energy - Work done by constant and variable force, conservative forces.'
                  )}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-[#22C997]/50 transition-all text-xs space-y-1"
                >
                  <span className="font-bold text-[#141416] dark:text-[#BCA7FF] block">Physics: Work & Energy</span>
                  <p className="text-[11px] text-slate-400 line-clamp-1">Dot product, conservative forces, PE derivations</p>
                </button>
              </div>
            </div>

            {/* Targeted Supplementary Research Queries Generator */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[#141416] dark:text-[#FFB703]" />
                  Supplementary Inquiries
                </h4>
                <button
                  onClick={handleFetchResearchQueries}
                  disabled={isLoadingQueries}
                  className="text-[10px] text-[#141416] dark:text-[#22C997] hover:text-[#141416] dark:text-[#22C997] font-bold flex items-center gap-1"
                >
                  {isLoadingQueries ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  <span>Generate</span>
                </button>
              </div>

              {researchQueries.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  Generate 6-10 targeted inquiries to uncover historical exceptions, distractor traps, and numerical constants for this topic.
                </p>
              ) : (
                <ul className="space-y-1.5 text-[11px] text-slate-300">
                  {researchQueries.map((q, idx) => (
                    <li key={idx} className="p-2 rounded-lg bg-slate-950 border border-slate-800/80 flex items-start gap-2">
                      <span className="text-[#141416] dark:text-[#22C997] font-bold shrink-0">&bull;</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: EVIDENCE & CONFLICT MATRIX VIEW */}
      {activeStage === 'evidence' && knowledgeLayer && (
        <div className="space-y-6">
          <PrismSourceEvidenceView knowledgeLayer={knowledgeLayer} />
          
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              onClick={() => setActiveStage('materials')}
              className="px-6 py-2.5 bg-[#22C997] hover:bg-[#22C997]/20 text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 shadow-lg transition-all"
            >
              <span>Proceed to Study Materials</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: GENERATED STUDY MATERIALS VIEW */}
      {activeStage === 'materials' && materials && (
        <div className="space-y-6">
          <PrismMaterialsView
            materials={materials}
            topic={topic}
            subject={subject}
            firebaseUser={firebaseUser}
            onSignIn={onSignIn}
          />

          <div className="flex justify-between items-center gap-3 pt-4 border-t border-slate-800">
            <button
              onClick={() => setActiveStage('evidence')}
              className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold"
            >
              Back to Evidence View
            </button>

            {materials.mcqs?.length > 0 && (
              <button
                onClick={() => setActiveStage('quiz')}
                className="px-6 py-2.5 bg-gradient-to-r from-[#BCA7FF] to-[#22C997] hover:scale-105 text-white font-black rounded-xl text-xs flex items-center gap-2 shadow-lg transition-transform"
              >
                <Brain className="w-4 h-4" />
                <span>Start Interactive PRISM Quiz</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE 4: QUIZ RUNNER & MISTAKE VAULT INTEGRATION */}
      {activeStage === 'quiz' && materials?.mcqs && (
        <div className="space-y-6">
          <PrismQuizRunner
            questions={materials.mcqs}
            topic={topic}
            subject={subject}
            savedMistakes={savedMistakes}
            setSavedMistakes={setSavedMistakes}
            firebaseUser={firebaseUser}
            setExamHistory={setExamHistory}
            onSignIn={onSignIn}
            onResetQuiz={() => {}}
          />

          <div className="flex justify-start pt-4 border-t border-slate-800">
            <button
              onClick={() => setActiveStage('materials')}
              className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold"
            >
              Back to Study Materials
            </button>
          </div>
        </div>
      )}

      {/* STAGE 5: SAVED SESSIONS VAULT */}
      {activeStage === 'saved' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-[#141416] dark:text-[#22C997]" />
              Saved PRISM Syntheses Vault
            </h3>
            <span className="text-xs text-slate-400">{savedSessions.length} total saved</span>
          </div>

          {savedSessions.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 space-y-2">
              <ShieldCheck className="w-8 h-8 mx-auto text-slate-600" />
              <p>No saved PRISM sessions yet. Synthesize any topic to record verified study material.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedSessions.map((sess) => (
                <div
                  key={sess.id}
                  className="bg-slate-950 border border-slate-800 hover:border-[#22C997]/40 rounded-2xl p-5 space-y-3 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#22C997]/15 text-[#141416] dark:text-[#22C997] border border-[#22C997]/30 uppercase">
                        {sess.subject}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(sess.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="font-bold text-white text-sm">{sess.topic}</h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{sess.knowledgeLayer?.verifiedSummary}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-900 text-xs">
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span>{sess.materials?.mcqs?.length || 0} MCQs</span>
                      <span>&bull;</span>
                      <span>{sess.materials?.flashcards?.length || 0} Cards</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDeleteSession(sess.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-[#FF5A6E] transition-all"
                        title="Delete Session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleLoadSession(sess)}
                        className="px-3 py-1.5 bg-[#22C997] hover:bg-[#22C997]/20 text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1 transition-all"
                      >
                        <span>Open</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
