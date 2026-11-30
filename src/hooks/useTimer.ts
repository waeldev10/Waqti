import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  TimerMode,
  TimerSettings,
  TimerStatus,
} from '../types/timer';
import {
  getBreakModeAfterWork,
  getModeDurationMs,
  getModeLabel,
  getProgress,
  getTotalSessions,
} from '../utils/timer';

export interface TimerCallbacks {
  onModeChange: (mode: TimerMode, label: string) => void;
  onComplete: () => void;
}

interface TimerState {
  status: TimerStatus;
  mode: TimerMode;
  session: number;
  remainingMs: number;
  durationMs: number;
  deadline: number | null;
}

interface TimerSnapshot {
  version: 2;
  status: 'running' | 'paused';
  mode: TimerMode;
  session: number;
  deadline: number | null;
  remainingMs: number;
  durationMs?: number;
  savedAt: number;
}

interface PhaseResult {
  completed: boolean;
  mode: TimerMode;
  session: number;
  remainingMs: number;
  durationMs: number;
}

const SNAPSHOT_KEY = 'waqti:timer-snapshot';
const TICK_INTERVAL_MS = 250;
const MAX_PHASE_ITERATIONS = 500;

function isTimerMode(value: unknown): value is TimerMode {
  return value === 'work' || value === 'shortBreak' || value === 'longBreak';
}

function loadSnapshot(): TimerSnapshot | null {
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (data.version !== 2) return null;
    if (data.status !== 'running' && data.status !== 'paused') return null;
    if (!isTimerMode(data.mode)) return null;
    if (typeof data.session !== 'number' || data.session < 1) return null;
    if (data.deadline !== null && typeof data.deadline !== 'number') {
      return null;
    }
    if (typeof data.remainingMs !== 'number') return null;
    if (
      data.durationMs !== undefined &&
      (typeof data.durationMs !== 'number' || data.durationMs <= 0)
    ) {
      return null;
    }
    return data as unknown as TimerSnapshot;
  } catch {
    return null;
  }
}

function saveSnapshot(snapshot: TimerSnapshot | null): void {
  try {
    if (snapshot) {
      window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
    } else {
      window.localStorage.removeItem(SNAPSHOT_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode); the timer still works in memory.
  }
}

function persistState(state: TimerState): void {
  if (state.status !== 'running' && state.status !== 'paused') {
    saveSnapshot(null);
    return;
  }
  saveSnapshot({
    version: 2,
    status: state.status,
    mode: state.mode,
    session: state.session,
    deadline: state.deadline,
    remainingMs: state.remainingMs,
    durationMs: state.durationMs,
    savedAt: Date.now(),
  });
}

function advancePhase(
  mode: TimerMode,
  session: number,
  elapsedMs: number,
  settings: TimerSettings,
): PhaseResult {
  const totalSessions = getTotalSessions(settings);
  let currentMode = mode;
  let currentSession = Math.min(Math.max(1, session), totalSessions);
  let remainingElapsed = Math.max(0, elapsedMs);

  for (let i = 0; i < MAX_PHASE_ITERATIONS; i += 1) {
    if (currentMode === 'work') {
      currentMode = getBreakModeAfterWork(currentSession, settings);
    } else {
      if (currentSession >= totalSessions) {
        return {
          completed: true,
          mode: 'work',
          session: totalSessions,
          remainingMs: 0,
          durationMs: 0,
        };
      }
      currentSession += 1;
      currentMode = 'work';
    }

    const durationMs = getModeDurationMs(currentMode, settings);
    if (remainingElapsed < durationMs) {
      return {
        completed: false,
        mode: currentMode,
        session: currentSession,
        remainingMs: durationMs - remainingElapsed,
        durationMs,
      };
    }
    remainingElapsed -= durationMs;
  }

  return {
    completed: true,
    mode: 'work',
    session: totalSessions,
    remainingMs: 0,
    durationMs: 0,
  };
}

function resolveInitialState(settings: TimerSettings): TimerState {
  const workMs = getModeDurationMs('work', settings);
  const snapshot = loadSnapshot();

  if (!snapshot) {
    return {
      status: 'idle',
      mode: 'work',
      session: 1,
      remainingMs: workMs,
      durationMs: workMs,
      deadline: null,
    };
  }

  const totalSessions = getTotalSessions(settings);
  const session = Math.min(Math.max(1, snapshot.session), totalSessions);
  const modeDuration =
    typeof snapshot.durationMs === 'number' && snapshot.durationMs > 0
      ? snapshot.durationMs
      : getModeDurationMs(snapshot.mode, settings);

  if (snapshot.status === 'paused') {
    return {
      status: 'paused',
      mode: snapshot.mode,
      session,
      remainingMs: Math.min(
        Math.max(1, snapshot.remainingMs),
        modeDuration,
      ),
      durationMs: modeDuration,
      deadline: null,
    };
  }

  if (snapshot.deadline === null) {
    return {
      status: 'paused',
      mode: snapshot.mode,
      session,
      remainingMs: Math.min(
        Math.max(1, snapshot.remainingMs),
        modeDuration,
      ),
      durationMs: modeDuration,
      deadline: null,
    };
  }

  const now = Date.now();
  const remaining = snapshot.deadline - now;

  if (remaining > 0) {
    return {
      status: 'running',
      mode: snapshot.mode,
      session,
      remainingMs: remaining,
      durationMs: modeDuration,
      deadline: snapshot.deadline,
    };
  }

  const result = advancePhase(
    snapshot.mode,
    session,
    now - snapshot.deadline,
    settings,
  );

  if (result.completed) {
    saveSnapshot(null);
    return {
      status: 'completed',
      mode: 'work',
      session: totalSessions,
      remainingMs: 0,
      durationMs: 0,
      deadline: null,
    };
  }

  const next: TimerState = {
    status: 'running',
    mode: result.mode,
    session: result.session,
    remainingMs: result.remainingMs,
    durationMs: result.durationMs,
    deadline: now + result.remainingMs,
  };
  persistState(next);
  return next;
}

export function useTimer(settings: TimerSettings, callbacks: TimerCallbacks) {
  const [initialState] = useState(() => resolveInitialState(settings));
  const [timer, setTimer] = useState<TimerState>(initialState);

  const timerRef = useRef<TimerState>(initialState);
  const settingsRef = useRef(settings);
  const callbacksRef = useRef(callbacks);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  const applyState = useCallback((next: TimerState) => {
    timerRef.current = next;
    setTimer(next);
  }, []);

  const stopInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const finish = useCallback(
    (announce: boolean) => {
      stopInterval();
      const totalSessions = getTotalSessions(settingsRef.current);
      const next: TimerState = {
        status: 'completed',
        mode: 'work',
        session: totalSessions,
        remainingMs: 0,
        durationMs: 0,
        deadline: null,
      };
      applyState(next);
      saveSnapshot(null);
      if (announce) {
        callbacksRef.current.onComplete();
      }
    },
    [applyState, stopInterval],
  );

  const tick = useCallback(() => {
    const current = timerRef.current;
    if (current.status !== 'running' || current.deadline === null) return;

    const now = Date.now();
    const remaining = current.deadline - now;

    if (remaining > 0) {
      const previousSecond = Math.ceil(current.remainingMs / 1000);
      const nextSecond = Math.ceil(remaining / 1000);
      if (nextSecond !== previousSecond) {
        const next: TimerState = { ...current, remainingMs: remaining };
        applyState(next);
      }
      return;
    }

    const result = advancePhase(
      current.mode,
      current.session,
      now - current.deadline,
      settingsRef.current,
    );

    if (result.completed) {
      finish(true);
      return;
    }

    const next: TimerState = {
      status: 'running',
      mode: result.mode,
      session: result.session,
      remainingMs: result.remainingMs,
      durationMs: result.durationMs,
      deadline: now + result.remainingMs,
    };
    applyState(next);
    persistState(next);
    callbacksRef.current.onModeChange(
      result.mode,
      getModeLabel(result.mode),
    );
  }, [applyState, finish]);

  const startInterval = useCallback(() => {
    if (intervalRef.current !== null) return;
    tick();
    intervalRef.current = window.setInterval(tick, TICK_INTERVAL_MS);
  }, [tick]);

  useEffect(() => {
    if (timerRef.current.status === 'running') {
      startInterval();
    }
    return () => stopInterval();
  }, [startInterval, stopInterval]);

  useEffect(() => {
    settingsRef.current = settings;
    const current = timerRef.current;
    if (current.status === 'idle') {
      const remainingMs = getModeDurationMs('work', settings);
      if (remainingMs !== current.remainingMs) {
        applyState({ ...current, remainingMs, durationMs: remainingMs });
      }
    }
  }, [settings, applyState]);

  useEffect(() => {
    const resync = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', resync);
    window.addEventListener('focus', resync);
    window.addEventListener('pageshow', resync);
    return () => {
      document.removeEventListener('visibilitychange', resync);
      window.removeEventListener('focus', resync);
      window.removeEventListener('pageshow', resync);
    };
  }, [tick]);

  const begin = useCallback(() => {
    const workMs = getModeDurationMs('work', settingsRef.current);
    const next: TimerState = {
      status: 'running',
      mode: 'work',
      session: 1,
      remainingMs: workMs,
      durationMs: workMs,
      deadline: Date.now() + workMs,
    };
    applyState(next);
    persistState(next);
    startInterval();
  }, [applyState, startInterval]);

  const pause = useCallback(() => {
    tick();
    const current = timerRef.current;
    if (current.status !== 'running' || current.deadline === null) return;

    const remainingMs = Math.max(0, current.deadline - Date.now());
    const next: TimerState = {
      ...current,
      status: 'paused',
      remainingMs,
      deadline: null,
    };
    stopInterval();
    applyState(next);
    persistState(next);
  }, [applyState, stopInterval, tick]);

  const resume = useCallback(() => {
    const current = timerRef.current;
    if (current.status !== 'paused') return;

    const remainingMs =
      current.remainingMs > 0
        ? current.remainingMs
        : getModeDurationMs(current.mode, settingsRef.current);

    const next: TimerState = {
      status: 'running',
      mode: current.mode,
      session: current.session,
      remainingMs,
      durationMs: current.durationMs,
      deadline: Date.now() + remainingMs,
    };
    applyState(next);
    persistState(next);
    startInterval();
  }, [applyState, startInterval]);

  const reset = useCallback(() => {
    stopInterval();
    const next: TimerState = {
      status: 'idle',
      mode: 'work',
      session: 1,
      remainingMs: getModeDurationMs('work', settingsRef.current),
      durationMs: getModeDurationMs('work', settingsRef.current),
      deadline: null,
    };
    applyState(next);
    saveSnapshot(null);
  }, [applyState, stopInterval]);

  const progress = useMemo(
    () => getProgress(timer.session, settings),
    [timer.session, settings],
  );

  const totalSeconds = useMemo(
    () => Math.round(timer.durationMs / 1000),
    [timer.durationMs],
  );

  return {
    status: timer.status,
    mode: timer.mode,
    remainingMs: timer.remainingMs,
    remainingSeconds: Math.max(0, Math.ceil(timer.remainingMs / 1000)),
    totalSeconds,
    progress,
    begin,
    pause,
    resume,
    reset,
  };
}
