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
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-[#141416] dark:text-[#FFB703] border border-[#FFB703]/20"
        title="No internet connection — all changes are saved locally and will sync when you reconnect"
      >
        <WifiOff className="w-3 h-3 shrink-0" strokeWidth={1.5} />
        <span className="hidden sm:inline">Offline — saved locally</span>
        <span className="sm:hidden">Offline</span>
      </div>
    );
  }

  if (status === 'syncing') {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#FFFFFF] dark:bg-[#16161A] text-[#5C5C66] dark:text-[#9A9AA5] border border-black/[0.07] dark:border-white/[0.08]"
        title="Reconnected — syncing local progress to cloud"
      >
        <RefreshCw className="w-3 h-3 animate-spin shrink-0 text-[#22C997] dark:text-[#22C997]" strokeWidth={1.5} />
        <span>Syncing…</span>
      </div>
    );
  }

  return (
    <div
      className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#FFFFFF] dark:bg-[#16161A] text-[#5C5C66] dark:text-[#9A9AA5] border border-black/[0.07] dark:border-white/[0.08]"
      title="Connected — progress synced across devices"
    >
      <Cloud className="w-3 h-3 shrink-0 text-[#22C997] dark:text-[#22C997]" strokeWidth={1.5} />
      <span>Synced</span>
    </div>
  );
};
