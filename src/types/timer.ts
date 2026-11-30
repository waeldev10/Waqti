export type TimerMode = 'work' | 'shortBreak' | 'longBreak';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface TimerSettings {
  workDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  longBreakInterval: number;
  totalCycles: number;
}

export interface TimerProgress {
  currentSession: number;
  totalSessions: number;
  currentCycle: number;
  totalCycles: number;
}

export interface TimerContext {
  status: TimerStatus;
  mode: TimerMode;
  remainingSeconds: number;
  totalSeconds: number;
  progress: TimerProgress;
  settings: TimerSettings;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 20,
  longBreakInterval: 4,
  totalCycles: 1,
};

export const TIMER_MODE_LABELS: Record<TimerMode, string> = {
  work: 'وقت التركيز',
  shortBreak: 'راحة قصيرة',
  longBreak: 'راحة طويلة',
};

export const TIMER_STATUS_LABELS: Record<TimerStatus, string> = {
  idle: 'جاهز',
  running: 'قيد التشغيل',
  paused: 'متوقف مؤقتا',
  completed: 'تم الانتهاء',
};
