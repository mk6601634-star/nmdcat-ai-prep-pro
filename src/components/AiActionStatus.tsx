import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface AiActionLike {
  statusMessage?: string;
  errorMessage?: string | null;
  isLoading?: boolean;
  loading?: boolean;
  error?: string | null;
  status?: string;
}

interface AiActionStatusProps {
  statusMessage?: string;
  message?: string;
  errorMessage?: string | null;
  isLoading?: boolean;
  action?: AiActionLike;
  status?: AiActionLike | string;
  state?: AiActionLike | string;
  onRetry?: () => void;
  onCancel?: () => void;
}

export const AiActionStatus: React.FC<AiActionStatusProps> = ({
  statusMessage,
  message,
  errorMessage,
  isLoading,
  action,
  status,
  state
}) => {
  const source = action || (typeof state === 'object' ? state : undefined) || (typeof status === 'object' ? status : undefined);
  const resolvedMessage = statusMessage ?? message ?? source?.statusMessage ?? (typeof status === 'string' && status !== 'idle' ? status : '');
  const resolvedError = errorMessage ?? source?.errorMessage ?? source?.error ?? null;
  const resolvedLoading = Boolean(isLoading ?? source?.isLoading ?? source?.loading ?? status === 'loading' ?? state === 'loading');

  if (!resolvedMessage && !resolvedError && !resolvedLoading) return null;

  const isError = Boolean(resolvedError);
  const icon = isError ? (
    <AlertCircle className="w-4 h-4 text-rose-500" />
  ) : resolvedLoading ? (
    <Loader2 className="w-4 h-4 animate-spin text-[#141416] dark:text-[#BCA7FF]" />
  ) : (
    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
  );
  const bannerClass = isError
    ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-[#FF5A6E]/20 text-rose-800 dark:text-rose-100'
    : resolvedLoading
    ? 'bg-slate-50 dark:bg-slate-900 border-[#BCA7FF] dark:border-[#BCA7FF]/30 text-slate-700 dark:text-slate-200'
    : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-[#22C997]/20 text-emerald-800 dark:text-emerald-100';

  return (
    <div className={`rounded-xl border p-3.5 text-xs font-medium flex items-center gap-3 ${bannerClass}`}>
      <div className="flex items-center justify-center rounded-full bg-white/80 dark:bg-slate-950/40 w-8 h-8 shrink-0">
        {icon}
      </div>
      <div className="space-y-0.5">
        <p>{resolvedError || resolvedMessage}</p>
        {isError && <p className="text-[11px] opacity-80">Please retry the action or refresh the page.</p>}
      </div>
    </div>
  );
};
