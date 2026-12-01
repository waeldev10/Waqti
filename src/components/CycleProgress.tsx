interface CycleProgressProps {
  currentSession: number;
  totalSessions: number;
  longBreakInterval: number;
}

const MAX_DOTS = 24;

export function CycleProgress({
  currentSession,
  totalSessions,
  longBreakInterval,
}: CycleProgressProps) {
  if (totalSessions > MAX_DOTS) {
    const ratio = Math.min(1, currentSession / totalSessions);
    return (
      <div className="flex w-[min(220px,100%)] items-center justify-center gap-[9px] [direction:ltr]">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-ring-track"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={totalSessions}
          aria-valuenow={currentSession}
          aria-label={'الجلسة ' + currentSession + ' من ' + totalSessions}
        >
          <span className="block h-full rounded-[inherit] bg-brand" style={{ width: (ratio * 100) + '%' }} />
        </div>
        <span className="text-[.76rem] font-bold tabular-nums text-text-secondary">
          {currentSession} / {totalSessions}
        </span>
      </div>
    );
  }

  const dots = Array.from({ length: totalSessions }, (_, index) => index + 1);

  return (
    <div className="flex flex-wrap justify-center gap-[7px] [direction:ltr]" role="list" aria-label="تقدم الجلسات">
      {dots.map((dot) => {
        const isLongBreak = dot % longBreakInterval === 0;
        const isPast = dot < currentSession;
        const isCurrent = dot === currentSession;
        const stateClasses = isPast
          ? 'border-brand bg-brand text-white'
          : isCurrent
            ? 'border-brand bg-brand-soft text-brand'
            : 'border-border text-text-muted';
        return (
          <span
            key={dot}
            className={'inline-flex h-[27px] min-w-[27px] items-center justify-center rounded-[9px] border px-[7px] text-[.7rem] font-bold ' + stateClasses + (isLongBreak ? ' border-dashed' : '')}
            role="listitem"
            aria-label={'الجلسة ' + dot + (isCurrent ? ' الحالية' : isPast ? ' مكتملة' : '') + (isLongBreak ? '، بعدها راحة طويلة' : '')}
            title={isLongBreak ? 'جلسة ' + dot + ' ثم راحة طويلة' : 'جلسة ' + dot}
            aria-current={isCurrent ? 'step' : undefined}
          >
            {dot}
          </span>
        );
      })}
    </div>
  );
}