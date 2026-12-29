import React, { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { auth, onAuthStateChanged } from '../lib/firebase';
import type { User } from '../lib/firebase';
import {
  logStudyMinutesToFirestore,
  subscribeToDailyStudyMinutes
} from '../lib/firestoreService';

interface PomodoroTimerBarProps {
  firebaseUser?: User | null;
  sessionLabel?: string;
  onLogMinutes?: (minutes: number) => void;
  variant?: 'bar' | 'card';
}

type PresetKey = '25_5' | '50_10';

const PRESETS: Record<PresetKey, { label: string; focusMin: number; breakMin: number }> = {
  '25_5': { label: '25 / 5', focusMin: 25, breakMin: 5 },
  '50_10': { label: '50 / 10', focusMin: 50, breakMin: 10 }
};

export const PomodoroTimerBar: React.FC<PomodoroTimerBarProps> = ({
  firebaseUser,
  sessionLabel,
  onLogMinutes,
  variant = 'bar'
}) => {
  const [resolvedUid, setResolvedUid] = useState<string | undefined>(
    () => firebaseUser?.uid || auth.currentUser?.uid
  );
  const [expanded, setExpanded] = useState(false);
  const [preset, setPreset] = useState<PresetKey>('25_5');
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [todayMinutes, setTodayMinutes] = useState<number>(0);
  const [justLoggedMsg, setJustLoggedMsg] = useState<string | null>(null);
  const elapsedFocusSecRef = useRef<number>(0);

  useEffect(() => {
    if (firebaseUser?.uid) setResolvedUid(firebaseUser.uid);
    const unsub = onAuthStateChanged(auth, (usr) => {
      if (usr?.uid) setResolvedUid(usr.uid);
    });
    return () => unsub();
  }, [firebaseUser?.uid]);

  useEffect(() => {
    const unsub = subscribeToDailyStudyMinutes(resolvedUid, (mins) => {
      setTodayMinutes(mins);
    });
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.type === 'open_timer') {
        setExpanded(true);
      }
    };
    window.addEventListener('nmdcat:action', handler);
    return () => {
      unsub();
      window.removeEventListener('nmdcat:action', handler);
    };
  }, [resolvedUid]);

  const commitStudyMinutes = (mins: number) => {
    if (mins <= 0) return;
    logStudyMinutesToFirestore(resolvedUid, mins);
    onLogMinutes?.(mins);
    setJustLoggedMsg(`+${mins}m logged`);
    setTimeout(() => setJustLoggedMsg(null), 3500);
  };

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (phase === 'focus') {
          elapsedFocusSecRef.current += 1;
        }
        if (prev <= 1) {
          setIsRunning(false);
          if (phase === 'focus') {
            const completedMins = Math.max(1, Math.round(elapsedFocusSecRef.current / 60));
            elapsedFocusSecRef.current = 0;
            commitStudyMinutes(completedMins);
            setPhase('break');
            return PRESETS[preset].breakMin * 60;
          } else {
            setPhase('focus');
            return PRESETS[preset].focusMin * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, phase, preset, resolvedUid]);

  const handleSelectPreset = (next: PresetKey) => {
    setIsRunning(false);
    setPreset(next);
    setPhase('focus');
    elapsedFocusSecRef.current = 0;
    setSecondsLeft(PRESETS[next].focusMin * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    elapsedFocusSecRef.current = 0;
    setSecondsLeft((phase === 'focus' ? PRESETS[preset].focusMin : PRESETS[preset].breakMin) * 60);
  };

  const handleLogPartial = () => {
    const mins = Math.floor(elapsedFocusSecRef.current / 60);
    if (mins >= 1) {
      elapsedFocusSecRef.current -= mins * 60;
      commitStudyMinutes(mins);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  if (variant === 'card') {
    return (
      <div className="studio-card p-5 flex flex-col justify-between gap-4 h-full">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" strokeWidth={1.5} />
            <span className="studio-eyebrow">Focus Timer</span>
          </div>
          <span className="text-[11px] font-medium tabular-nums text-[#5C5C66] dark:text-[#9A9AA5]">
            Today: {todayMinutes}m
          </span>
        </div>

        <div className="p-3 rounded-lg studio-well flex items-center justify-between gap-2">
          <span className="text-3xl font-semibold tracking-[-0.03em] text-[#111113] dark:text-[#F5F5F7] tabular-nums">
            {formatted}
          </span>
          <div className="flex items-center gap-1">
            {(['25_5', '50_10'] as PresetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                className={`px-2 py-1 rounded text-[11px] font-medium tabular-nums transition-colors duration-150 cursor-pointer ${
                  preset === key
                    ? 'bg-black/[0.08] dark:bg-white/[0.10] text-[#111113] dark:text-[#F5F5F7]'
                    : 'text-[#8A8A96] dark:text-[#64646F] hover:text-[#111113] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            className={`flex-1 py-2 px-3.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 ${
              isRunning
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'studio-btn-primary'
            }`}
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" strokeWidth={1.5} /> : <Play className="w-3.5 h-3.5" strokeWidth={1.5} />}
            <span>{isRunning ? 'Pause Focus' : 'Start Focus'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-lg studio-btn-secondary text-[#5C5C66] dark:text-[#9A9AA5] cursor-pointer"
            title="Reset Timer"
            aria-label="Reset Timer"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {justLoggedMsg && (
          <p className="text-[11px] font-medium text-[#059669] dark:text-[#10B981] inline-flex items-center gap-1 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            {justLoggedMsg}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="studio-card rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
        >
          <Timer className={`w-4 h-4 ${isRunning ? 'text-[#059669] dark:text-[#10B981]' : 'text-[#059669] dark:text-[#10B981]'}`} />
          <span>Study Timer</span>
          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white px-2 py-0.5 rounded studio-well border border-slate-200/70 dark:border-white/10">
            {formatted}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {phase === 'focus' ? 'Focus' : 'Break'}
          </span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
        </button>

        <div className="flex items-center gap-2">
          {justLoggedMsg && (
            <span className="text-[11px] font-semibold text-[#059669] dark:text-[#10B981] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {justLoggedMsg}
            </span>
          )}
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#059669]/10 dark:bg-[#10B981]/12 text-[#059669] dark:text-[#10B981]">
            Today: {todayMinutes}m
          </span>
          <button
            type="button"
            onClick={() => setIsRunning((prev) => !prev)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'studio-btn-primary'
            }`}
          >
            {isRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isRunning ? 'Pause' : 'Start'}</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 py-3 border-t border-slate-200/70 dark:border-white/10 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Preset:</span>
            {(['25_5', '50_10'] as PresetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  preset === key
                    ? 'studio-btn-primary'
                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-white/10'
                }`}
              >
                {PRESETS[key].label}
              </button>
            ))}
            {sessionLabel && (
              <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                &bull; {sessionLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {elapsedFocusSecRef.current >= 60 && (
              <button
                type="button"
                onClick={handleLogPartial}
                className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                Log {Math.floor(elapsedFocusSecRef.current / 60)}m Now
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1 rounded-md border border-slate-200/70 dark:border-white/10 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
