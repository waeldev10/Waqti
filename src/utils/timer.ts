import type { TimerMode, TimerProgress, TimerSettings } from '../types/timer';
import { DEFAULT_TIMER_SETTINGS, TIMER_MODE_LABELS } from '../types/timer';

export const MINUTE = 60;
export const HOUR = 60 * MINUTE;

export function getTotalSessions(settings: TimerSettings): number {
  return Math.max(1, settings.totalCycles * settings.longBreakInterval);
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / HOUR);
  const minutes = Math.floor((safe % HOUR) / MINUTE);
  const seconds = safe % MINUTE;

  if (hours > 0) {
    const h = String(hours).padStart(2, '0');
    const m = String(minutes).padStart(2, '0');
    const s = String(seconds).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  const m = String(minutes).padStart(2, '0');
  const s = String(seconds).padStart(2, '0');
  return `${m}:${s}`;
}

export function getModeDuration(
  mode: TimerMode,
  settings: TimerSettings,
): number {
  switch (mode) {
    case 'work':
      return settings.workDuration * MINUTE;
    case 'shortBreak':
      return settings.shortBreakDuration * MINUTE;
    case 'longBreak':
      return settings.longBreakDuration * MINUTE;
  }
}

export function getModeDurationMs(
  mode: TimerMode,
  settings: TimerSettings,
): number {
  return getModeDuration(mode, settings) * 1000;
}

export function getModeLabel(mode: TimerMode): string {
  return TIMER_MODE_LABELS[mode];
}

export function getBreakModeAfterWork(
  session: number,
  settings: TimerSettings,
): TimerMode {
  return session % settings.longBreakInterval === 0
    ? 'longBreak'
    : 'shortBreak';
}

export function getInitialProgress(settings: TimerSettings): TimerProgress {
  return {
    currentSession: 1,
    totalSessions: getTotalSessions(settings),
    currentCycle: 1,
    totalCycles: settings.totalCycles,
  };
}

export function getProgress(
  session: number,
  settings: TimerSettings,
): TimerProgress {
  const totalSessions = getTotalSessions(settings);
  const safeSession = Math.min(Math.max(1, session), totalSessions);
  return {
    currentSession: safeSession,
    totalSessions,
    currentCycle: Math.min(
      settings.totalCycles,
      Math.ceil(safeSession / settings.longBreakInterval),
    ),
    totalCycles: settings.totalCycles,
  };
}

export function getDefaultSettings(): TimerSettings {
  return { ...DEFAULT_TIMER_SETTINGS };
}
