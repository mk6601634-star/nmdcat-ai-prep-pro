import React, { useState, useEffect } from 'react';
import { Cloud, WifiOff, RefreshCw } from 'lucide-react';

export const OfflineSyncBanner: React.FC = () => {
  const [status, setStatus] = useState<'synced' | 'syncing' | 'offline'>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced'
  );

  useEffect(() => {
    let timer: number | undefined;

    const handleOffline = () => {
      if (timer) window.clearTimeout(timer);
      setStatus('offline');
    };

    const handleOnline = () => {
      setStatus('syncing');
      timer = window.setTimeout(() => {
        setStatus('synced');
      }, 2500);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (status === 'offline') {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30"
        title="No internet connection — all changes are saved locally and will sync when you reconnect"
      >
        <WifiOff className="w-3 h-3 shrink-0" />
        <span className="hidden sm:inline">Offline &mdash; saved locally</span>
        <span className="sm:hidden">Offline</span>
      </div>
    );
  }

  if (status === 'syncing') {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30"
        title="Reconnected — syncing local progress to cloud"
      >
        <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
        <span>Syncing&hellip;</span>
      </div>
    );
  }

  return (
    <div
      className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50/80 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/20"
      title="Connected — progress synced across devices"
    >
      <Cloud className="w-3 h-3 shrink-0" />
      <span>Synced</span>
    </div>
  );
};
