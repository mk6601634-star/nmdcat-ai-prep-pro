import React, { useState, useEffect } from 'react';
import { BookMarked, Plus, Trash2, Check, Edit3, BookOpen, Minus } from 'lucide-react';
import { SubjectType, TextbookBookmark } from '../types';
import {
  saveUserTextbookBookmarks,
  subscribeToUserTextbookBookmarks
} from '../lib/firestoreService';
import { auth, onAuthStateChanged } from '../lib/firebase';
import type { User } from '../lib/firebase';

const SUBJECTS: SubjectType[] = ['Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning'];

interface PhysicalBookTrackerProps {
  firebaseUser?: User | null;
  daysRemaining: number;
  compact?: boolean;
  onOpenFullTracker?: () => void;
}

export const PhysicalBookTracker: React.FC<PhysicalBookTrackerProps> = ({
  firebaseUser,
  daysRemaining,
  compact = false,
  onOpenFullTracker
}) => {
  const [resolvedUid, setResolvedUid] = useState<string | undefined>(
    () => firebaseUser?.uid || auth.currentUser?.uid
  );
  const [bookmarks, setBookmarks] = useState<TextbookBookmark[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPageVal, setEditPageVal] = useState<string>('');

  // Add form state
  const [subject, setSubject] = useState<SubjectType>('Physics');
  const [chapter, setChapter] = useState('');
  const [currentPage, setCurrentPage] = useState('1');
  const [totalPages, setTotalPages] = useState('30');

  useEffect(() => {
    if (firebaseUser?.uid) setResolvedUid(firebaseUser.uid);
    const unsub = onAuthStateChanged(auth, (usr) => {
      if (usr?.uid) setResolvedUid(usr.uid);
    });
    return () => unsub();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    const unsub = subscribeToUserTextbookBookmarks(resolvedUid, (items) => {
      setBookmarks(items || []);
    });
    return () => unsub();
  }, [resolvedUid]);

  const persist = (next: TextbookBookmark[]) => {
    setBookmarks(next);
    saveUserTextbookBookmarks(resolvedUid, next);
  };

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanChapter = chapter.trim();
    if (!cleanChapter) return;
    const total = Math.max(1, parseInt(totalPages, 10) || 1);
    const current = Math.min(total, Math.max(0, parseInt(currentPage, 10) || 0));

    const item: TextbookBookmark = {
      id: `tb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subject,
      chapter: cleanChapter,
      currentPage: current,
      totalPages: total,
      updatedAt: new Date().toISOString()
    };

    persist([item, ...bookmarks]);
    setChapter('');
    setCurrentPage('1');
    setTotalPages('30');
    setShowAddForm(false);
  };

  const handleUpdatePage = (id: string, nextPage: number) => {
    const updated = bookmarks.map((b) => {
      if (b.id !== id) return b;
      const clamped = Math.min(b.totalPages, Math.max(0, nextPage));
      return { ...b, currentPage: clamped, updatedAt: new Date().toISOString() };
    });
    persist(updated);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    persist(bookmarks.filter((b) => b.id !== id));
  };

  // Calculate remaining pages across all tracked chapters and daily page target
  const totalRemainingPages = bookmarks.reduce(
    (sum, b) => sum + Math.max(0, (b.totalPages || 0) - (b.currentPage || 0)),
    0
  );
  const safeDays = Math.max(1, daysRemaining || 1);
  const pagesPerDay = totalRemainingPages > 0 ? Math.max(1, Math.ceil(totalRemainingPages / safeDays)) : 0;

  const sortedBookmarks = [...bookmarks].sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  );

  // COMPACT HOME DASHBOARD VIEW
  if (compact) {
    const activeBook = sortedBookmarks.find((b) => b.currentPage < b.totalPages) || sortedBookmarks[0];

    return (
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Physical Textbook Bookmark
            </h3>
            {pagesPerDay > 0 && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                Read Today: {pagesPerDay} {pagesPerDay === 1 ? 'page' : 'pages'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Book</span>
            </button>
            {onOpenFullTracker && (
              <button
                type="button"
                onClick={onOpenFullTracker}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                All Chapters ({bookmarks.length})
              </button>
            )}
          </div>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddBookmark}
            className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs"
          >
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value as SubjectType)}
              className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Chapter (e.g., Ch. 1 Measurements)"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="sm:col-span-4 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              min={0}
              placeholder="Page"
              value={currentPage}
              onChange={(e) => setCurrentPage(e.target.value)}
              className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              title="Current Page"
            />
            <input
              type="number"
              min={1}
              placeholder="Total"
              value={totalPages}
              onChange={(e) => setTotalPages(e.target.value)}
              className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              title="Total Pages in Chapter"
            />
            <button
              type="submit"
              className="sm:col-span-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
            >
              Save
            </button>
          </form>
        )}

        {activeBook ? (
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {activeBook.subject} &bull; {activeBook.chapter}
                </p>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                  Page {activeBook.currentPage} / {activeBook.totalPages}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((activeBook.currentPage / Math.max(1, activeBook.totalPages)) * 100))}%`
                  }}
                />
              </div>
            </div>

            {editingId === activeBook.id ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  type="number"
                  min={0}
                  max={activeBook.totalPages}
                  value={editPageVal}
                  onChange={(e) => setEditPageVal(e.target.value)}
                  className="w-16 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-indigo-400 text-xs font-bold text-slate-900 dark:text-white"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => handleUpdatePage(activeBook.id, parseInt(editPageVal, 10) || 0)}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleUpdatePage(activeBook.id, activeBook.currentPage + 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-200/80 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                  title="Advance 1 page"
                >
                  +1 p
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(activeBook.id);
                    setEditPageVal(String(activeBook.currentPage));
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Update Page</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Track your physical hard-copy textbooks by chapter &amp; page number (synced across devices).</span>
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shrink-0 cursor-pointer"
            >
              Add First Chapter
            </button>
          </div>
        )}
      </div>
    );
  }

  // FULL TRACKER VIEW (LearnWorkspace)
  return (
    <div className="space-y-5">
      {/* Header Summary Card */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Physical Textbook Page-Number Tracker
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Keep your hard-copy Punjab, Sindh, KPK, or Federal textbooks synced across iPhone &amp; laptop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs">
            <span className="text-emerald-700 dark:text-emerald-300 font-bold">
              Read Today: {pagesPerDay} {pagesPerDay === 1 ? 'page' : 'pages'}
            </span>
            <span className="text-emerald-600/80 dark:text-emerald-400/80 ml-1.5">
              ({totalRemainingPages} left &bull; {safeDays}d)
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Chapter</span>
          </button>
        </div>
      </div>

      {/* Add Chapter Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddBookmark}
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-5 space-y-4"
        >
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Bookmark a Physical Textbook Chapter
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <div className="sm:col-span-3 space-y-1">
              <label className="font-medium text-slate-600 dark:text-slate-300">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectType)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5 space-y-1">
              <label className="font-medium text-slate-600 dark:text-slate-300">Chapter Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Physics Ch. 1 — Measurements"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="font-medium text-slate-600 dark:text-slate-300">Current Page</label>
              <input
                type="number"
                min={0}
                value={currentPage}
                onChange={(e) => setCurrentPage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="font-medium text-slate-600 dark:text-slate-300">Total Pages</label>
              <input
                type="number"
                min={1}
                value={totalPages}
                onChange={(e) => setTotalPages(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Save Bookmark
            </button>
          </div>
        </form>
      )}

      {/* Bookmarks Grid */}
      {sortedBookmarks.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-8 text-center space-y-3">
          <BookMarked className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">No physical chapters tracked yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Add your hard-copy textbook chapters with total page counts to see your daily reading target and pick up right where you left off.
          </p>
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            Add First Chapter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedBookmarks.map((b) => {
            const pct = Math.min(100, Math.round((b.currentPage / Math.max(1, b.totalPages)) * 100));
            const isDone = b.currentPage >= b.totalPages;
            return (
              <div
                key={b.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {b.subject}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{b.chapter}</h4>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        isDone
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      Page {b.currentPage} / {b.totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Remove chapter"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${isDone ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{pct}% read</span>
                    <span>{Math.max(0, b.totalPages - b.currentPage)} pages remaining</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-700/60">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleUpdatePage(b.id, b.currentPage - 1)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      title="-1 page"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdatePage(b.id, b.currentPage + 1)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      +1 p
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdatePage(b.id, b.currentPage + 5)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      +5 p
                    </button>
                  </div>

                  {editingId === b.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={b.totalPages}
                        value={editPageVal}
                        onChange={(e) => setEditPageVal(e.target.value)}
                        className="w-16 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-indigo-400 text-xs font-bold text-slate-900 dark:text-white"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdatePage(b.id, parseInt(editPageVal, 10) || 0)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(b.id);
                        setEditPageVal(String(b.currentPage));
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                    >
                      Set Page
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
