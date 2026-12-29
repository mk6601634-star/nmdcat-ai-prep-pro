import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';

interface NoCalcTrickBoxProps {
  subject?: string;
  questionText: string;
  explanation?: string;
}

/**
 * Detects whether a Physics or Chemistry MCQ involves numerical calculations
 */
export function isNumericalScienceQuestion(subject?: string, questionText = '', explanation = ''): boolean {
  const s = (subject || '').toLowerCase();
  if (s !== 'physics' && s !== 'chemistry') return false;
  const combined = `${questionText} ${explanation}`;
  // Look for digits alongside units, equations, scientific notation, or arithmetic operators
  return /\d+(\.\d+)?\s*(m\/s|m|cm|mm|km|kg|g|mg|s|ms|hz|n|j|kj|w|v|a|c|k|mol|dm|atm|pa|ev|%|x\s*10|×\s*10|10\^|°)/i.test(
    combined
  ) || (/\d+/.test(questionText) && /[=×÷/*^]|\bcalculate\b|\bfind\b|\bvalue\b|\bratio\b|\bmoles?\b|\bvelocity\b|\bforce\b|\benergy\b|\bph\b/i.test(combined));
}

export const NoCalcTrickBox: React.FC<NoCalcTrickBoxProps> = ({
  subject,
  questionText,
  explanation = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!isNumericalScienceQuestion(subject, questionText, explanation)) {
    return null;
  }

  // Extract numbers present in the question to build a targeted mental-math guide
  const extractedNums = Array.from(new Set((questionText.match(/\d+(?:\.\d+)?/g) || []).slice(0, 4)));

  return (
    <div className="mt-2.5 rounded-lg border border-amber-200 dark:border-[#FFB703]/30 bg-amber-50/70 dark:bg-amber-500/10 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-amber-800 dark:text-[#141416] dark:text-[#FFB703] hover:bg-amber-100/60 dark:hover:bg-amber-500/15 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Calculator className="w-3.5 h-3.5" />
          <span>Manual Calc Trick (No Calculator)</span>
        </span>
        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="px-3 pb-3 pt-1 text-xs text-slate-700 dark:text-slate-200 space-y-1.5 border-t border-amber-200/70 dark:border-[#FFB703]/20">
          <p>
            <strong>1. Convert to Scientific Notation:</strong> Rewrite{' '}
            {extractedNums.length > 0 ? (
              <span className="font-mono text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]">{extractedNums.join(', ')}</span>
            ) : (
              'given values'
            )}{' '}
            as <code>a × 10ⁿ</code> and separate mantissas from powers of 10 first.
          </p>
          <p>
            <strong>2. Smart Rounding:</strong> Use <code>g ≈ 10 m/s²</code>, <code>π ≈ 3.14 (or 22/7)</code>,{' '}
            <code>R ≈ 8.3 J/mol·K</code>, and round decimals to 1–2 significant figures to bracket the closest PMDC option.
          </p>
          <p>
            <strong>3. Unit &amp; Order-of-Magnitude Elimination:</strong> Match the final SI unit and exponent of <code>10ⁿ</code> first—this immediately eliminates 2–3 distractors without full long division.
          </p>
        </div>
      )}
    </div>
  );
};
