import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, X } from 'lucide-react'
import type { TimerStatus } from '../types/timer'

interface TimerControlsProps {
  status: TimerStatus;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

type ConfirmationAction = 'pause' | 'reset';

const buttonBase = 'inline-flex min-h-[42px] items-center justify-center gap-[9px] rounded-xl border px-4 text-[.89rem] font-bold cursor-pointer transition-[background-color,border-color,transform] duration-[160ms] active:translate-y-px focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus';
const primaryButton = buttonBase + ' border-brand bg-brand text-brand-contrast hover:border-brand-hover hover:bg-brand-hover';
const secondaryButton = buttonBase + ' border-border bg-surface-2 text-text hover:border-border-strong hover:bg-surface';
const ghostButton = buttonBase + ' border-transparent bg-transparent text-text-secondary hover:border-border hover:bg-surface';

export function TimerControls({
  status,
  onStart,
  onPause,
  onResume,
  onReset,
}: TimerControlsProps) {
  const isIdle = status === 'idle';
  const isRunning = status === 'running';
  const isPaused = status === 'paused';
  const [confirmation, setConfirmation] = useState<ConfirmationAction | null>(null);
  const modalRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!confirmation) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const frame = window.requestAnimationFrame(() => {
      modalRef.current?.querySelector<HTMLElement>('.confirm-cancel')?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirmation(null);
      if (event.key === 'Tab') {
        const items = modalRef.current?.querySelectorAll<HTMLElement>('button');
        if (!items?.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.cancelAnimationFrame(frame);
      previouslyFocused?.focus();
    };
  }, [confirmation]);

  const confirmAction = () => {
    if (confirmation === 'pause') onPause();
    if (confirmation === 'reset') onReset();
    setConfirmation(null);
  };

  const isReset = confirmation === 'reset';

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {isIdle && (
          <button type="button" className={primaryButton + ' min-h-12 px-[22px]'} onClick={onStart}>
            <Play size={20} aria-hidden="true" />
            <span>ابدأ التركيز</span>
          </button>
        )}

        {isRunning && (
          <button type="button" className={secondaryButton + ' min-h-12 px-[22px]'} onClick={() => setConfirmation('pause')}>
            <Pause size={19} aria-hidden="true" />
            <span>إيقاف مؤقت</span>
          </button>
        )}

        {isPaused && (
          <button type="button" className={primaryButton + ' min-h-12 px-[22px]'} onClick={onResume}>
            <Play size={20} aria-hidden="true" />
            <span>متابعة</span>
          </button>
        )}

        {!isIdle && (
          <button type="button" className={ghostButton} onClick={() => setConfirmation('reset')}>
            <RotateCcw size={17} aria-hidden="true" />
            <span>إعادة تعيين</span>
          </button>
        )}
      </div>

      {confirmation && (
        <div
          className="fixed inset-0 z-[30] grid place-items-center bg-[rgb(9_21_16_/_58%)] p-[18px] backdrop-blur-[3px]"
          onClick={() => setConfirmation(null)}
        >
          <section
            ref={modalRef}
            className="max-h-[min(90vh,780px)] w-[min(100%,420px)] overflow-auto rounded-[20px] border border-border bg-surface text-text"
            role="dialog"
            aria-modal="true"
            aria-labelledby="timer-confirm-title"
            aria-describedby="timer-confirm-description"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-center gap-[13px] border-b border-border px-[22px] pt-[21px] pb-[18px]">
              <div className="min-w-0 flex-1">
                <h2 className="m-0 text-[1.1rem] font-bold text-text" id="timer-confirm-title">
                  {isReset ? 'إعادة تعيين المؤقت؟' : 'إيقاف الجلسة مؤقتا؟'}
                </h2>
                <p className="mt-[3px] mb-0 text-[.82rem] text-text-muted" id="timer-confirm-description">
                  {isReset
                    ? 'سيعود المؤقت إلى بداية الجلسة الحالية'
                    : 'ستحفظ المدة المتبقية ويمكنك متابعة الجلسة لاحقا'}
                </p>
              </div>
              <button
                type="button"
                className={ghostButton + ' size-[42px] shrink-0 p-0'}
                onClick={() => setConfirmation(null)}
                aria-label="إغلاق"
              >
                <X className="size-6 shrink-0 text-text" width={24} height={24} strokeWidth={1.6} absoluteStrokeWidth />
              </button>
            </header>
            <div className="flex flex-row justify-end gap-2 p-[18px_22px_24px]">
              <button type="button" className={ghostButton + ' confirm-cancel'} onClick={() => setConfirmation(null)}>
                إلغاء
              </button>
              <button type="button" className={primaryButton} onClick={confirmAction}>
                {isReset ? <RotateCcw size={17} /> : <Pause size={17} />}
                {isReset ? 'إعادة التعيين' : 'إيقاف مؤقت'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
