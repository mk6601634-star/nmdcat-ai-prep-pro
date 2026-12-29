import React, { useState, useRef, useEffect } from 'react';
import { Camera, Loader2, X, BookmarkPlus, Check, Sparkles } from 'lucide-react';
import { aiFetch, getAiFriendlyMessage } from '../lib/aiRequest';
import { FormattedMathContent } from './FormattedMathContent';

interface SnapBookPageButtonProps {
  subject: string;
  topic?: string;
  buttonLabel?: string;
  compact?: boolean;
  headless?: boolean;
  onSaveToNotes?: (formattedNote: string, pageNumber: string) => void;
  onExplained?: (explanation: string, pageNumber: string, note: string) => void;
}

async function compressImageToBase64(file: File, maxDim = 1400): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => {
        const clean = dataUrl.split(',')[1] || '';
        resolve({ base64: clean, mimeType: file.type || 'image/jpeg' });
      };
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: dataUrl.split(',')[1] || '', mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ base64: compressed.split(',')[1] || '', mimeType: 'image/jpeg' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const SnapBookPageButton: React.FC<SnapBookPageButtonProps> = ({
  subject,
  topic = '',
  buttonLabel = 'Snap a Confusing Page',
  compact = false,
  headless = false,
  onSaveToNotes,
  onExplained
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!headless) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.type === 'open_snap_doubt') {
        fileInputRef.current?.click();
      }
    };
    window.addEventListener('nmdcat:action', handler);
    return () => window.removeEventListener('nmdcat:action', handler);
  }, [headless]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pageNumber, setPageNumber] = useState('');
  const [studentNote, setStudentNote] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [savedToNotes, setSavedToNotes] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setError(null);
    setExplanation(null);
    setSavedToNotes(false);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setIsOpen(true);
    e.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setIsAnalyzing(true);
    setError(null);
    setExplanation(null);
    setSavedToNotes(false);

    try {
      const { base64, mimeType } = await compressImageToBase64(selectedFile);
      const data = await aiFetch<{ explanation?: string }>('/api/explain-book-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          subject,
          topic,
          pageNumber: pageNumber.trim(),
          note: studentNote.trim()
        })
      });

      const resultText = (data.explanation || '').trim();
      if (!resultText) {
        throw new Error('Could not read the textbook photo. Try a brighter, closer shot.');
      }
      setExplanation(resultText);
      onExplained?.(resultText, pageNumber.trim(), studentNote.trim());
    } catch (err: any) {
      setError(getAiFriendlyMessage(err) || 'Failed to analyze textbook page photo.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!explanation || !onSaveToNotes) return;
    const tag = pageNumber.trim() ? `[Book Doubt • p. ${pageNumber.trim()}]` : '[Book Doubt]';
    const compactText = explanation.replace(/\n{3,}/g, '\n\n').trim();
    onSaveToNotes(`${tag} ${compactText}`, pageNumber.trim());
    setSavedToNotes(true);
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {!headless && (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={
            compact
              ? 'shrink-0 px-3 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[#141416] dark:text-[#BCA7FF] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer'
              : 'px-3.5 py-2 rounded-xl clay-pill-marigold text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer'
          }
          title="Snap a photo of a confusing paragraph, diagram, or numerical from your physical textbook"
        >
          <Camera className="w-4 h-4" />
          <span className={compact ? 'hidden sm:inline' : ''}>{buttonLabel}</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-2xl max-h-[90vh] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Snap a Confusing Page &bull; First-Time Learner Mode
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
              {previewUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 max-h-56 flex items-center justify-center">
                  <img
                    src={previewUrl}
                    alt="Photographed textbook page"
                    className="max-h-56 w-auto object-contain"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                <div className="sm:col-span-4 space-y-1">
                  <label className="font-semibold text-slate-600 dark:text-slate-300">Book Page # (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g., 14"
                    value={pageNumber}
                    onChange={(e) => setPageNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-8 space-y-1">
                  <label className="font-semibold text-slate-600 dark:text-slate-300">What part is confusing? (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g., Why does the sign flip in step 2?"
                    value={studentNote}
                    onChange={(e) => setStudentNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !selectedFile}
                  className="px-4 py-2 rounded-lg bg-[#BCA7FF]/20 hover:bg-[#BCA7FF]/20 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{isAnalyzing ? 'Analyzing Page...' : 'Explain in First-Time Learner Mode'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Retake / Pick Another Photo
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-[#FF5A6E]/30 text-xs text-rose-700 dark:text-[#FF5A6E]">
                  {error}
                </div>
              )}

              {explanation && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]">
                      Analogy &rarr; Simple Example &rarr; Exact Definition
                    </span>
                    {onSaveToNotes && (
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={savedToNotes}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          savedToNotes
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-[#141416] dark:text-[#22C997]'
                            : 'clay-pill-marigold'
                        }`}
                      >
                        {savedToNotes ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                        <span>
                          {savedToNotes
                            ? 'Saved to Book Doubts'
                            : `Save to Book Doubts${pageNumber.trim() ? ` (p. ${pageNumber.trim()})` : ''}`}
                        </span>
                      </button>
                    )}
                  </div>
                  <FormattedMathContent content={explanation} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
