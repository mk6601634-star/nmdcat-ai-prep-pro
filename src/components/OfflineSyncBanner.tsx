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
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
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
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30"
        title="Reconnected — syncing local progress to cloud"
      >
        <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
        <span>Syncing&hellip;</span>
      </div>
    );
  }

  return (
    <div
      className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-500/12 dark:bg-cyan-500/15 text-teal-700 dark:text-cyan-300 border border-teal-500/25 dark:border-cyan-400/25"
      title="Connected — progress synced across devices"
    >
      <Cloud className="w-3 h-3 shrink-0" />
      <span>Synced</span>
    </div>
  );
};
