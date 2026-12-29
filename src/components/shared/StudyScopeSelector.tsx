import React from 'react';
import { BookOpen, Layers, Sparkles, GraduationCap, Loader2 } from 'lucide-react';
import { SubjectType } from '../../types';

export type StudyScopeMode = 'single_topic' | 'full_chapter';
export type KPClassLevel = '11th' | '12th';

export interface StudyScopeValue {
  studyMode: StudyScopeMode;
  subject: SubjectType;
  classLevel: KPClassLevel;
  chapterName: string;
  topicName: string;
}

export const ALL_NMDCAT_SUBJECTS: SubjectType[] = [
  'Biology',
  'Chemistry',
  'Physics',
  'English',
  'Logical Reasoning'
];

export function isStudyScopeValid(value: StudyScopeValue): boolean {
  if (value.studyMode === 'full_chapter') {
    return Boolean(value.chapterName.trim());
  }
  return Boolean(value.chapterName.trim() && value.topicName.trim());
}

const SUBJECT_JEWEL_GRADIENTS: Record<SubjectType, string> = {
  Biology: 'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)',
  Chemistry: 'linear-gradient(135deg, #F59E0B 0%, #EC4899 100%)',
  Physics: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
  English: 'linear-gradient(135deg, #F43F5E 0%, #F97316 100%)',
  'Logical Reasoning': 'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)'
};

interface StudyScopeSelectorProps {
  value: StudyScopeValue;
  onChange: (next: StudyScopeValue) => void;
  subjects?: SubjectType[];
  submitLabel?: string;
  onSubmit?: () => void;
  isSubmitting?: boolean;
  accent?: 'mint' | 'marigold' | 'lavender';
  helperHint?: string;
}

export const StudyScopeSelector: React.FC<StudyScopeSelectorProps> = ({
  value,
  onChange,
  subjects = ALL_NMDCAT_SUBJECTS,
  submitLabel,
  onSubmit,
  isSubmitting = false,
  accent = 'mint',
  helperHint
}) => {
  const valid = isStudyScopeValid(value);

  const activePillClass =
    accent === 'lavender'
      ? 'clay-lavender'
      : accent === 'marigold'
      ? 'clay-pill-marigold'
      : 'clay-mint';

  const update = (patch: Partial<StudyScopeValue>) => {
    onChange({ ...value, ...patch });
  };

  return (
    <div className="space-y-4">
      {/* 2-Mode Tactile Pill Switcher */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A5854] dark:text-[#9A968E] block">
          Study Scope
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-2xl studio-well">
          <button
            type="button"
            onClick={() => update({ studyMode: 'single_topic' })}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
              value.studyMode === 'single_topic'
                ? `${activePillClass} shadow-md`
                : 'text-[#5A5854] dark:text-[#9A968E] hover:text-[#141416] dark:hover:text-[#F5F2EB]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Specific Topic / Subtopic</span>
          </button>
          <button
            type="button"
            onClick={() => update({ studyMode: 'full_chapter' })}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
              value.studyMode === 'full_chapter'
                ? `${activePillClass} shadow-md`
                : 'text-[#5A5854] dark:text-[#9A968E] hover:text-[#141416] dark:hover:text-[#F5F2EB]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Full Chapter (KP Board Sequence)</span>
          </button>
        </div>
      </div>

      {/* Subject Selector Pills */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-[#141416] dark:text-[#F5F2EB] block">
          Subject
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {subjects.map((sub) => {
            const isSelected = value.subject === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => update({ subject: sub })}
                style={isSelected ? { background: SUBJECT_JEWEL_GRADIENTS[sub] } : undefined}
                className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all active:scale-[0.98] cursor-pointer ${
                  isSelected
                    ? 'text-white border border-white/25 shadow-md -translate-y-0.5'
                    : 'studio-btn-secondary text-[#495954] dark:text-[#98AAA3]'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Fields by Mode */}
      {value.studyMode === 'single_topic' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#141416] dark:text-[#F5F2EB] block">
              Chapter Name <span className="text-[#FF5A6E]">*</span>
            </label>
            <input
              type="text"
              required
              value={value.chapterName}
              onChange={(e) => update({ chapterName: e.target.value })}
              placeholder="e.g., Electrostatics, Cell Structure, Chemical Bonding"
              className="w-full px-3.5 py-2.5 rounded-xl studio-well border border-black/10 dark:border-white/10 text-sm text-[#141416] dark:text-[#F5F2EB] placeholder-[#7C7871] focus:outline-none focus:border-[#22C997]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#141416] dark:text-[#F5F2EB] block">
              Topic / Subtopic <span className="text-[#FF5A6E]">*</span>
            </label>
            <input
              type="text"
              required
              value={value.topicName}
              onChange={(e) => update({ topicName: e.target.value })}
              placeholder="e.g., Coulomb's Law, Action Potential, SN1 vs SN2"
              className="w-full px-3.5 py-2.5 rounded-xl studio-well border border-black/10 dark:border-white/10 text-sm text-[#141416] dark:text-[#F5F2EB] placeholder-[#7C7871] focus:outline-none focus:border-[#22C997]"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 space-y-1.5">
            <label className="text-xs font-bold text-[#141416] dark:text-[#F5F2EB] flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#FFB703]" />
              <span>Class (KP Board / BISE Swat)</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['11th', '12th'] as KPClassLevel[]).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => update({ classLevel: cls })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all active:scale-[0.98] cursor-pointer ${
                    value.classLevel === cls
                      ? 'clay-pill-marigold shadow-sm'
                      : 'studio-btn-secondary text-[#5A5854] dark:text-[#9A968E]'
                  }`}
                >
                  {cls} FSc (KP)
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-7 space-y-1.5">
            <label className="text-xs font-bold text-[#141416] dark:text-[#F5F2EB] block">
              Chapter / Big Topic Name <span className="text-[#FF5A6E]">*</span>
            </label>
            <input
              type="text"
              required
              value={value.chapterName}
              onChange={(e) => update({ chapterName: e.target.value })}
              placeholder="e.g., Electrostatics, Bioenergetics, Aldehydes & Ketones"
              className="w-full px-3.5 py-2.5 rounded-xl studio-well border border-black/10 dark:border-white/10 text-sm text-[#141416] dark:text-[#F5F2EB] placeholder-[#7C7871] focus:outline-none focus:border-[#FFB703]"
            />
          </div>
        </div>
      )}

      {/* Optional Helper Hint & Submit Button */}
      {(helperHint || (submitLabel && onSubmit)) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[#5A5854] dark:text-[#9A968E]">
            {helperHint ||
              (value.studyMode === 'full_chapter'
                ? `Covers the complete ${value.classLevel} KP Textbook Board (BISE Swat) sequence for this chapter.`
                : 'Focuses strictly on this exact subtopic within the context of the specified chapter.')}
          </p>
          {submitLabel && onSubmit && (
            <button
              type="button"
              disabled={!valid || isSubmitting}
              onClick={onSubmit}
              className={`px-5 py-2.5 rounded-full ${activePillClass} disabled:opacity-40 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] shrink-0 cursor-pointer`}
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{submitLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
