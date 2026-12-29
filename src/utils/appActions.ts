export type AppActionType =
  | 'open_constants'
  | 'open_snap_doubt'
  | 'open_timer'
  | 'open_export_sheet'
  | 'open_traps_mode'
  | 'open_saved_mcqs'
  | 'open_session_history'
  | 'ask_ai_tutor_prompt'
  | 'quiz_topic'
  | 'open_topic_mastery_subject';

export interface AppActionEventDetail {
  type: AppActionType;
  payload?: Record<string, any>;
}

const PENDING_KEY = 'nmdcat_pending_app_action';

export function dispatchAppAction(type: AppActionType, payload?: Record<string, any>) {
  const detail: AppActionEventDetail = { type, payload };
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ ...detail, ts: Date.now() }));
  } catch {}
  window.dispatchEvent(new CustomEvent<AppActionEventDetail>('nmdcat:action', { detail }));
}

export function consumePendingAppAction(expectedTypes: AppActionType[]): AppActionEventDetail | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Ignore stale pending actions older than 10 seconds
    if (Date.now() - (parsed.ts || 0) > 10000) {
      sessionStorage.removeItem(PENDING_KEY);
      return null;
    }
    if (expectedTypes.includes(parsed.type)) {
      sessionStorage.removeItem(PENDING_KEY);
      return { type: parsed.type, payload: parsed.payload };
    }
  } catch {}
  return null;
}
