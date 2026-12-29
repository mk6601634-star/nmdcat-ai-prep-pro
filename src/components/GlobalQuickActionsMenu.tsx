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
    <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] lg:bottom-6 right-5 z-40 flex flex-col items-end gap-2.5">
      {isOpen && (
        <div className="w-56 p-2 rounded-2xl glass-panel space-y-1">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onNavigateToTab('book_tracker');
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl hover:bg-[#2D5A4C]/10 dark:hover:bg-[#6BA38E]/15 text-left text-xs font-semibold text-[#231F1A] dark:text-[#F4EDE4] flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <BookMarked className="w-4 h-4 text-[#2D5A4C] dark:text-[#6BA38E] shrink-0" />
            <span>Update Book Page</span>
          </button>

          <div className="w-full [&>button]:w-full [&>button]:min-h-[44px] [&>button]:justify-start [&>button]:px-3 [&>button]:py-2 [&>button]:rounded-xl [&>button]:bg-transparent [&>button]:hover:bg-[#2D5A4C]/10 dark:[&>button]:hover:bg-[#6BA38E]/15 [&>button]:text-[#231F1A] dark:[&>button]:text-[#F4EDE4] [&>button]:shadow-none [&>button]:gap-2.5">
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
            className="w-full min-h-[44px] px-3 py-2 rounded-xl hover:bg-[#2D5A4C]/10 dark:hover:bg-[#6BA38E]/15 text-left text-xs font-semibold text-[#231F1A] dark:text-[#F4EDE4] flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <FileQuestion className="w-4 h-4 text-[#C2703E] dark:text-[#D99B52] shrink-0" />
            <span>5-MCQ Quick Check</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Quick Actions' : 'Open Quick Actions'}
        title="Quick Actions"
        className="w-12 h-12 rounded-2xl btn-sage flex items-center justify-center cursor-pointer"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
      </button>
    </div>
  );
};
