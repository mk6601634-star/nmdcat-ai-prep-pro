import React, { useState, useEffect } from 'react';
import { Printer, X, FileText, Columns2, Square } from 'lucide-react';
import { TopicMasterySession } from '../../types/topicMastery';
import { PMDC_SYLLABUS_TOPICS, FORMULA_DATABASE, REACTION_DATABASE, DEFINITION_DATABASE } from '../../data/nmdcatData';
import { FormattedMathContent } from '../FormattedMathContent';

interface StudySheetExportModalProps {
  session: TopicMasterySession;
  allSessions?: TopicMasterySession[];
  onClose: () => void;
}

export const StudySheetExportModal: React.FC<StudySheetExportModalProps> = ({
  session,
  allSessions = [],
  onClose
}) => {
  const [paperSize, setPaperSize] = useState<'A5' | 'A4'>('A4');
  const [twoColumnA4, setTwoColumnA4] = useState<boolean>(true);
  const [sheetMode, setSheetMode] = useState<'full' | 'pocket_formulas_traps'>('full');

  const subject = session.subjectName || session.subject;
  const topic = session.topicName || session.topic;
  const chapter = session.chapterName || session.chapter;
  const stageData = session.stageData || {};

  // Build available chapters for multi-chapter Formulas & Traps pocket sheet
  const availableChapters = React.useMemo(() => {
    const map = new Map<string, { chapter: string; subject: string }>();
    map.set(`${subject}::${chapter}`, { chapter, subject });
    allSessions.forEach((s) => {
      const ch = s.chapterName || s.chapter;
      const sub = s.subjectName || s.subject;
      if (ch && sub) map.set(`${sub}::${ch}`, { chapter: ch, subject: sub });
    });
    FORMULA_DATABASE.forEach((f) => {
      if (f.chapter && f.subject) map.set(`${f.subject}::${f.chapter}`, { chapter: f.chapter, subject: f.subject });
    });
    REACTION_DATABASE.forEach((r) => {
      if (r.chapter) map.set(`Chemistry::${r.chapter}`, { chapter: r.chapter, subject: 'Chemistry' });
    });
    return Array.from(map.entries()).map(([key, val]) => ({ key, ...val }));
  }, [allSessions, subject, chapter]);

  const [selectedChapterKeys, setSelectedChapterKeys] = useState<string[]>([`${subject}::${chapter}`]);

  const toggleChapterKey = (key: string) => {
    setSelectedChapterKeys((prev) =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key]
    );
  };

  // Multi-chapter aggregated Formulas, Reactions & Traps for Pocket Sheet mode
  const multiChapterBlocks = React.useMemo(() => {
    return selectedChapterKeys.map((key) => {
      const [sub, ch] = key.split('::');
      const matchingSessions = allSessions.filter(
        (s) => (s.subjectName || s.subject) === sub && (s.chapterName || s.chapter) === ch
      );
      const sessionFormulas = matchingSessions.flatMap((s) => s.stageData?.formulas || []);
      const dbFormulas = FORMULA_DATABASE.filter(
        (f) => f.subject === sub && f.chapter.toLowerCase() === ch.toLowerCase()
      );
      const mergedFormulas = sessionFormulas.length > 0 ? sessionFormulas : dbFormulas.slice(0, 6);

      const sessionReactions = matchingSessions.flatMap((s) => s.stageData?.reactions || []);
      const dbReactions =
        sub === 'Chemistry'
          ? REACTION_DATABASE.filter((r) => r.chapter.toLowerCase() === ch.toLowerCase())
          : [];
      const mergedReactions = sessionReactions.length > 0 ? sessionReactions : dbReactions.slice(0, 6);

      const chapterTraps = [
        `Check SI unit conversions & sign conventions before substituting in ${ch}.`,
        `Watch for EXCEPT / NOT / anomalous-trend distractors in ${ch} PMDC stems.`
      ];
      return { key, subject: sub, chapter: ch, formulas: mergedFormulas, reactions: mergedReactions, traps: chapterTraps };
    });
  }, [selectedChapterKeys, allSessions]);

  // Gather notes, formulas, reactions, definitions, mnemonics, traps with local fallbacks
  const syllabusEntry = PMDC_SYLLABUS_TOPICS.find(
    t => t.subject === subject && (t.topic.toLowerCase().includes(topic.toLowerCase()) || topic.toLowerCase().includes(t.topic.toLowerCase()))
  );

  const notes: string[] =
    stageData.notes && stageData.notes.length > 0
      ? stageData.notes
      : syllabusEntry?.keyPoints && syllabusEntry.keyPoints.length > 0
      ? syllabusEntry.keyPoints
      : [
          `Core PMDC concept overview for ${topic} (${chapter}).`,
          `Focus on high-yield definitions, mechanism steps, and exam edge cases.`
        ];

  const formulas =
    stageData.formulas && stageData.formulas.length > 0
      ? stageData.formulas
      : FORMULA_DATABASE.filter(
          f =>
            f.subject === subject &&
            (f.chapter.toLowerCase().includes(chapter.toLowerCase()) ||
              f.title.toLowerCase().includes(topic.toLowerCase()))
        ).slice(0, 6);

  const reactions =
    stageData.reactions && stageData.reactions.length > 0
      ? stageData.reactions
      : subject === 'Chemistry'
      ? REACTION_DATABASE.filter(
          r =>
            r.chapter.toLowerCase().includes(chapter.toLowerCase()) ||
            r.reactionName.toLowerCase().includes(topic.toLowerCase())
        ).slice(0, 6)
      : [];

  const definitions =
    stageData.definitions && stageData.definitions.length > 0
      ? stageData.definitions
      : DEFINITION_DATABASE.filter(
          d =>
            d.subject === subject &&
            (d.chapter.toLowerCase().includes(chapter.toLowerCase()) ||
              d.term.toLowerCase().includes(topic.toLowerCase()))
        ).slice(0, 6);

  const mnemonics = stageData.mnemonics || [];

  const examTraps = [
    {
      title: 'Conceptual Confusion Trap',
      rule: `Distinguish structural vs. functional roles and exact compartments/conditions in ${topic}.`
    },
    {
      title: 'Units & Sign Conventions',
      rule: 'Convert all values to SI units before substitution; verify sign conventions (+ vs −).'
    },
    {
      title: 'Negative Stem Words (EXCEPT / NOT)',
      rule: 'Underline EXCEPT, NOT, or INCORRECT in PMDC stems before eliminating options.'
    }
  ];

  // Dynamically inject @page rules and print isolation CSS
  useEffect(() => {
    const styleId = 'nmdcat-study-sheet-print-css';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    const margin = paperSize === 'A5' ? '10mm' : '12mm';
    const fontSize = paperSize === 'A5' ? '9.5pt' : '10.5pt';

    styleEl.textContent = `
      @media print {
        @page {
          size: ${paperSize} portrait;
          margin: ${margin};
        }
        body * {
          visibility: hidden !important;
        }
        #printable-study-sheet,
        #printable-study-sheet * {
          visibility: visible !important;
        }
        #printable-study-sheet {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          color: #0f172a !important;
          font-size: ${fontSize} !important;
          box-shadow: none !important;
          border: none !important;
        }
        .print-avoid-break {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
      }
    `;

    return () => {
      styleEl?.remove();
    };
  }, [paperSize, twoColumnA4]);

  const useTwoColumns = paperSize === 'A4' && twoColumnA4;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl flex flex-col overflow-hidden">
        {/* Modal Controls Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Export Printable Study Sheet
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Sheet Mode Toggle: Full Topic vs Multi-Chapter Formulas & Traps Pocket Sheet */}
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
              <button
                onClick={() => setSheetMode('full')}
                className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  sheetMode === 'full'
                    ? 'bg-white dark:bg-slate-800 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Full Topic Sheet
              </button>
              <button
                onClick={() => setSheetMode('pocket_formulas_traps')}
                className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  sheetMode === 'pocket_formulas_traps'
                    ? 'bg-white dark:bg-slate-800 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Formulas &amp; Traps Only
              </button>
            </div>

            {/* Paper Size Toggle */}
            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
              <button
                onClick={() => setPaperSize('A5')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  paperSize === 'A5'
                    ? 'bg-white dark:bg-slate-800 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                A5 Booklet
              </button>
              <button
                onClick={() => setPaperSize('A4')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  paperSize === 'A4'
                    ? 'bg-white dark:bg-slate-800 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                A4 Desk Sheet
              </button>
            </div>

            {paperSize === 'A4' && (
              <button
                onClick={() => setTwoColumnA4(prev => !prev)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                title="Toggle 1-column vs 2-column A4 density"
              >
                {twoColumnA4 ? <Columns2 className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                <span>{twoColumnA4 ? '2-Col Compact' : '1-Col Standard'}</span>
              </button>
            )}

            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 rounded-lg clay-pill-marigold text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Multi-Chapter Selector Bar when in Formulas & Traps Only mode */}
        {sheetMode === 'pocket_formulas_traps' && (
          <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mr-1">
              Select Chapters ({selectedChapterKeys.length}):
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto custom-scrollbar">
              {availableChapters.slice(0, 18).map((chItem) => {
                const active = selectedChapterKeys.includes(chItem.key);
                return (
                  <button
                    key={chItem.key}
                    type="button"
                    onClick={() => toggleChapterKey(chItem.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'clay-lavender border-[#BCA7FF]'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#BCA7FF]'
                    }`}
                  >
                    {chItem.chapter}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Live Paper Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-900/80 p-4 sm:p-6 custom-scrollbar">
          <div
            id="printable-study-sheet"
            className={`mx-auto bg-white text-slate-900 border border-slate-200 shadow-sm rounded-lg ${
              paperSize === 'A5' ? 'max-w-[560px] p-6 text-[12px]' : 'max-w-[820px] p-8 text-[13px]'
            }`}
          >
            {/* Sheet Header */}
            <header className="pb-3 mb-4 border-b-2 border-slate-900 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#141416] dark:text-[#BCA7FF]">
                  {sheetMode === 'pocket_formulas_traps'
                    ? `Multi-Chapter Pocket Cheat Sheet (${selectedChapterKeys.length} ${selectedChapterKeys.length === 1 ? 'Chapter' : 'Chapters'})`
                    : `${subject} • ${chapter}`}
                </p>
                <h1 className={`${paperSize === 'A5' ? 'text-lg' : 'text-xl'} font-bold text-slate-900 mt-0.5`}>
                  {sheetMode === 'pocket_formulas_traps' ? 'Formulas, Reactions & Exam Traps' : topic}
                </h1>
              </div>
              <div className="text-right text-[10px] text-slate-500 shrink-0">
                <p className="font-semibold text-slate-700">Mehran&apos;s NMDCAT PRO</p>
                <p>
                  {paperSize} {sheetMode === 'pocket_formulas_traps' ? 'Pocket Sheet' : 'Study Sheet'} &bull; {new Date().toLocaleDateString()}
                </p>
              </div>
            </header>

            {sheetMode === 'pocket_formulas_traps' ? (
              <div className={useTwoColumns ? 'columns-1 md:columns-2 gap-6 space-y-4' : 'space-y-4'}>
                {multiChapterBlocks.map((blk) => (
                  <section key={blk.key} className="print-avoid-break mb-4 pb-3 border-b border-slate-200">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] mb-2">
                      {blk.subject} &bull; {blk.chapter}
                    </h2>

                    {blk.formulas.length > 0 && (
                      <div className="space-y-1.5 mb-2.5">
                        {blk.formulas.map((f: any, idx: number) => (
                          <div key={f.id || idx} className="print-avoid-break p-2 rounded border border-slate-200 bg-slate-50">
                            <p className="font-bold text-slate-900 text-[11px]">{f.title}</p>
                            <div className="my-0.5 font-mono text-[#141416] dark:text-[#BCA7FF]">
                              <FormattedMathContent content={`$${f.formula}$`} />
                            </div>
                            {f.unitsAndDimensions && (
                              <p className="text-[10px] text-slate-600">{f.unitsAndDimensions}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {blk.reactions.length > 0 && (
                      <div className="space-y-1.5 mb-2.5">
                        {blk.reactions.map((r: any, idx: number) => (
                          <div key={r.id || idx} className="print-avoid-break p-2 rounded border border-slate-200 bg-slate-50">
                            <p className="font-bold text-slate-900 text-[11px]">{r.reactionName}</p>
                            <p className="font-mono text-[11px] text-slate-800 my-0.5">{r.chemicalEquation}</p>
                            <p className="text-[10px] text-slate-600">{r.conditions}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <ul className="space-y-1 text-[11px] text-rose-900 bg-rose-50/70 p-2 rounded border border-rose-200">
                      {blk.traps.map((trap, tIdx) => (
                        <li key={tIdx}>
                          <strong>Trap:</strong> {trap}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
            /* Body Grid (1-col for A5, optional 2-col for A4) */
            <div className={useTwoColumns ? 'columns-1 md:columns-2 gap-6 space-y-4' : 'space-y-4'}>
              {/* 1. High-Yield Notes */}
              <section className="print-avoid-break mb-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] border-b border-slate-200 pb-1 mb-2">
                  1. High-Yield Notes &amp; Concepts
                </h2>
                <ul className="space-y-1.5 list-disc pl-4 text-slate-800 leading-relaxed">
                  {notes.map((pt, idx) => (
                    <li key={idx}>
                      <FormattedMathContent content={pt} />
                    </li>
                  ))}
                </ul>
              </section>

              {/* 2. Formulas */}
              {formulas.length > 0 && (
                <section className="print-avoid-break mb-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] border-b border-slate-200 pb-1 mb-2">
                    2. Key Formulas &amp; Units
                  </h2>
                  <div className="space-y-2">
                    {formulas.map((f, idx) => (
                      <div key={f.id || idx} className="print-avoid-break p-2.5 rounded border border-slate-200 bg-slate-50">
                        <p className="font-bold text-slate-900">{f.title}</p>
                        <div className="my-1 font-mono text-[#141416] dark:text-[#BCA7FF]">
                          <FormattedMathContent content={`$${f.formula}$`} />
                        </div>
                        {f.unitsAndDimensions && (
                          <p className="text-[11px] text-slate-600">{f.unitsAndDimensions}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 3. Reactions */}
              {reactions.length > 0 && (
                <section className="print-avoid-break mb-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] border-b border-slate-200 pb-1 mb-2">
                    Reactions &amp; Conditions
                  </h2>
                  <div className="space-y-2">
                    {reactions.map((r, idx) => (
                      <div key={r.id || idx} className="print-avoid-break p-2.5 rounded border border-slate-200 bg-slate-50">
                        <p className="font-bold text-slate-900">{r.reactionName}</p>
                        <p className="font-mono text-xs text-slate-800 my-1">{r.chemicalEquation}</p>
                        <p className="text-[11px] text-slate-600">
                          Conditions: {r.conditions} {r.catalysts ? `| Catalyst: ${r.catalysts}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. Definitions */}
              {definitions.length > 0 && (
                <section className="print-avoid-break mb-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] border-b border-slate-200 pb-1 mb-2">
                    Core Definitions
                  </h2>
                  <div className="space-y-1.5">
                    {definitions.map((d, idx) => (
                      <div key={d.id || idx} className="print-avoid-break">
                        <strong className="text-slate-900">{d.term}:</strong>{' '}
                        <span className="text-slate-700">{d.nmdcatShortDefinition || d.textbookDefinition}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 5. Mnemonics */}
              {mnemonics.length > 0 && (
                <section className="print-avoid-break mb-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] border-b border-slate-200 pb-1 mb-2">
                    Memory Hooks &amp; Mnemonics
                  </h2>
                  <div className="space-y-2">
                    {mnemonics.map((m: any, idx: number) => (
                      <div key={idx} className="print-avoid-break p-2 rounded border border-slate-200 bg-slate-50">
                        <p className="font-bold text-slate-900">{m.mnemonic || m.title}</p>
                        <p className="text-[11px] text-slate-700">{m.explanation}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 6. Exam Traps */}
              <section className="print-avoid-break mb-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-rose-700 border-b border-slate-200 pb-1 mb-2">
                  PMDC Exam Traps &amp; Checklist
                </h2>
                <ul className="space-y-1.5 text-slate-800">
                  {examTraps.map((t, idx) => (
                    <li key={idx} className="print-avoid-break">
                      <strong className="text-slate-900">{t.title}:</strong> {t.rule}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
            )}

            {/* Subtle Watermark Footer */}
            <footer className="mt-6 pt-2.5 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
              <span>Mehran&apos;s NMDCAT PRO &bull; High-Yield Revision Sheet</span>
              <span>Mastery Score: {session.masteryScore || 0}%</span>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
};
