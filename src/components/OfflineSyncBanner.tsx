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
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C88A3B]/15 dark:bg-[#E0A85B]/15 text-[#9C651E] dark:text-[#E0A85B] border border-[#C88A3B]/30"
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
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C2703E]/12 dark:bg-[#D99B52]/15 text-[#C2703E] dark:text-[#D99B52] border border-[#C2703E]/25"
        title="Reconnected — syncing local progress to cloud"
      >
        <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
        <span>Syncing&hellip;</span>
      </div>
    );
  }

  return (
    <div
      className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#3D7A5A]/10 dark:bg-[#6BA38E]/14 text-[#2D5A4C] dark:text-[#6BA38E] border border-[#3D7A5A]/22"
      title="Connected — progress synced across devices"
    >
      <Cloud className="w-3 h-3 shrink-0" />
      <span>Synced</span>
    </div>
  );
};
