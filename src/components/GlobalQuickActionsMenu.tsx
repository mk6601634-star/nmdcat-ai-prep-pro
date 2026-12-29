import React, { useState } from 'react';
import { Plus, X, BookMarked, FileQuestion } from 'lucide-react';
import { SnapBookPageButton } from './SnapBookPageButton';

interface GlobalQuickActionsMenuProps {
  onNavigateToTab: (tabId: string) => void;
}

export const GlobalQuickActionsMenu: React.FC<GlobalQuickActionsMenuProps> = ({
  onNavigateToTab
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 right-5 z-40 flex flex-col items-end gap-2">
      {isOpen && (
        <div className="w-56 p-1.5 rounded-xl bg-[#FFFFFF] dark:bg-[#16161A] border border-black/[0.08] dark:border-white/[0.10] shadow-xl space-y-0.5">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onNavigateToTab('book_tracker');
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-left text-xs font-medium text-[#111113] dark:text-[#F5F5F7] flex items-center gap-2.5 transition-colors duration-150 cursor-pointer"
          >
            <BookMarked className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" strokeWidth={1.5} />
            <span>Update Book Page</span>
          </button>

          <div className="w-full [&>button]:w-full [&>button]:min-h-[40px] [&>button]:justify-start [&>button]:px-3 [&>button]:py-2 [&>button]:rounded-lg [&>button]:bg-transparent [&>button]:hover:bg-black/[0.04] dark:[&>button]:hover:bg-white/[0.05] [&>button]:text-[#111113] dark:[&>button]:text-[#F5F5F7] [&>button]:shadow-none [&>button]:font-medium [&>button]:gap-2.5">
            <SnapBookPageButton
              subject="NMDCAT"
              buttonLabel="Snap a Book Doubt"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onNavigateToTab('simple_ai_quiz');
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-left text-xs font-medium text-[#111113] dark:text-[#F5F5F7] flex items-center gap-2.5 transition-colors duration-150 cursor-pointer"
          >
            <FileQuestion className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" strokeWidth={1.5} />
            <span>5-MCQ Quick Check</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Quick Actions' : 'Open Quick Actions'}
        title="Quick Actions"
        className="w-11 h-11 rounded-xl studio-btn-primary shadow-md flex items-center justify-center cursor-pointer"
      >
        {isOpen ? <X className="w-4 h-4" strokeWidth={1.75} /> : <Plus className="w-4 h-4" strokeWidth={1.75} />}
      </button>
    </div>
  );
};
