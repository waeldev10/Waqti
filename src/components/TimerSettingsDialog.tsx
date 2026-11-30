import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { ChevronDown, Moon, Palette, RotateCcw, Settings2, Sun, Timer, X } from 'lucide-react'
import type { TimerSettings } from '../types/timer'

type Theme = 'light' | 'dark'
interface TimerSettingsDialogProps {
  open: boolean
  settings: TimerSettings
  theme: Theme
  onThemeChange: (theme: Theme) => void
  onClose: () => void
  onChange: (settings: TimerSettings) => void
  onReset: () => void
}

interface CollapsibleSectionProps {
  id: string
  title: string
  description: string
  icon: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
}

const buttonBase = 'inline-flex min-h-[42px] items-center justify-center gap-[9px] rounded-xl border px-4 text-[.89rem] font-bold cursor-pointer transition-[background-color,border-color,transform] duration-[160ms] active:translate-y-px focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus'
const ghostButton = buttonBase + ' border-transparent bg-transparent text-text-secondary hover:border-border hover:bg-surface'

function CollapsibleSection({ id, title, description, icon, open, onToggle, children }: CollapsibleSectionProps) {
  const contentId = 'settings-' + id + '-content'

  return (

    <>

      <section className="flex flex-col overflow-hidden rounded-[18px] border border-border bg-surface">

        <button
          type="button"
          className="flex w-full items-center gap-2.5 bg-transparent px-4 py-[14px] text-start text-text cursor-pointer hover:bg-surface-2 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={onToggle}
        >
          <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand" aria-hidden="true">{icon}</span>
          <span className="flex min-w-0 flex-1 flex-col text-start">
            <span className="text-[.96rem] font-extrabold leading-[1.35] text-text">{title}</span>
            <span className="mt-px text-[.76rem] text-text-muted">{description}</span>
          </span>
          <ChevronDown size={18} className={'shrink-0 text-text-muted transition-transform duration-150' + (open ? ' rotate-180' : '')} aria-hidden="true" />
        </button>

        <div
          id={contentId}
          className={open ? 'flex flex-col gap-3 border-t border-border p-4 max-[680px]:p-3 max-[390px]:p-[10px]' : 'hidden'}
          hidden={!open}
        >
          {children}
        </div>
        
      </section>
      
    </>  

  )

}

function NumberField({
  label, description, value, min, max, unit, onChange,
}: {
  label: string
  description: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (value: number) => void
}) {
  const clamp = (next: number) => Math.min(max, Math.max(min, next))
  return (

    <div className="flex items-center justify-between gap-[14px] py-[7px] max-[390px]:gap-2">
      
      <span className="flex min-w-0 flex-col gap-px">
        <span className="text-[.89rem] font-semibold text-text">{label}</span>
        <span className="text-[.75rem] leading-[1.5] text-text-muted">{description}</span>
      </span>
      <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-border bg-surface-2 p-[3px]">
        <button
          type="button"
          className="grid size-[30px] place-items-center rounded-lg bg-transparent text-[1.05rem] font-bold leading-none text-text-secondary cursor-pointer hover:bg-border disabled:cursor-not-allowed disabled:opacity-[.35] max-[390px]:size-[29px]"
          aria-label={'تقليل ' + label}
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
        >
          −
        </button>
        <input
          className="w-[52px] appearance-none border-0 bg-transparent p-0 text-center text-[.92rem] font-bold tabular-nums text-text focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus max-[390px]:w-[42px]"
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-label={label}
          onChange={(event) => onChange(clamp(Number(event.target.value) || min))}
        />
        {unit && <span className="pe-1 text-[.7rem] whitespace-nowrap text-text-muted">{unit}</span>}
        <button
          type="button"
          className="grid size-[30px] place-items-center rounded-lg bg-transparent text-[1.05rem] font-bold leading-none text-text-secondary cursor-pointer hover:bg-border disabled:cursor-not-allowed disabled:opacity-[.35] max-[390px]:size-[29px]"
          aria-label={'زيادة ' + label}
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
        >
          +
        </button>
      </div>

    </div>

  )

}

export function TimerSettingsDialog({ open, settings, theme, onThemeChange, onClose, onChange, onReset }: TimerSettingsDialogProps) {
  const [openSection, setOpenSection] = useState<string | null>('timer')
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement as HTMLElement | null
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const items = Array.from(modalRef.current?.querySelectorAll<HTMLElement>('button, input') ?? [])
        .filter((item) => !item.closest('[hidden]'))
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    const frame = window.requestAnimationFrame(() => modalRef.current?.querySelector<HTMLElement>('button, input')?.focus())
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      window.cancelAnimationFrame(frame)
      previouslyFocused?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  const changeTimer = (patch: Partial<TimerSettings>) => onChange({ ...settings, ...patch })
  const closeOnBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  return (

    <div className="fixed inset-0 z-30 grid place-items-center bg-[rgb(9_21_16_/_58%)] p-[18px] backdrop-blur-[3px] max-[390px]:p-[10px]" onMouseDown={closeOnBackdrop}>
      <div className="max-h-[92vh] w-full max-w-[620px] overflow-auto overscroll-contain rounded-[24px] border border-border bg-surface text-text max-[680px]:max-h-[calc(100dvh-20px)] max-[680px]:rounded-[19px] max-[390px]:max-h-[calc(100dvh-16px)] max-[390px]:rounded-2xl" role="dialog" aria-modal="true" aria-labelledby="settings-title" ref={modalRef}>
        <div className="sticky top-0 z-10 flex items-center justify-start gap-3 border-b border-border bg-surface px-[22px] py-[18px] max-[390px]:px-[15px] max-[390px]:py-[14px]">
          <div className="grid size-[38px] shrink-0 place-items-center rounded-[11px] border border-border bg-surface-2 text-brand">
            <Settings2 size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[1.18rem] font-extrabold leading-[1.3] text-text" id="settings-title">الإعدادات</h2>
            <p className="mt-0.5 mb-0 text-[.78rem] text-text-muted">خصص المؤقت والمظهر بما يناسبك</p>
          </div>
          <button type="button" className={ghostButton + ' size-[42px] shrink-0 p-0'} onClick={onClose} aria-label="إغلاق الإعدادات">
            <X className="size-6 shrink-0 text-text" width={24} height={24} strokeWidth={1.6} absoluteStrokeWidth />
          </button>
        </div>

        <div className="flex flex-col gap-[14px] p-[18px_22px_24px] max-[680px]:p-4 max-[390px]:gap-2.5 max-[390px]:p-3">
          <CollapsibleSection
            id="timer"
            title="المؤقت"
            description="المدد بالدقائق، وتطبق على الجلسات القادمة."
            icon={<Timer size={17} />}
            open={openSection === 'timer'}
            onToggle={() => setOpenSection(openSection === 'timer' ? null : 'timer')}
          >
            <div className="flex flex-col gap-0.5">
              <NumberField label="مدة التركيز" description="طول جلسة العمل الواحدة" value={settings.workDuration} min={1} max={120} unit="دقيقة" onChange={(value) => changeTimer({ workDuration: value })} />
              <NumberField label="مدة الراحة القصيرة" description="راحة بين جلسات التركيز" value={settings.shortBreakDuration} min={1} max={60} unit="دقيقة" onChange={(value) => changeTimer({ shortBreakDuration: value })} />
              <NumberField label="مدة الراحة الطويلة" description="بعد اكتمال مجموعة جلسات" value={settings.longBreakDuration} min={1} max={120} unit="دقيقة" onChange={(value) => changeTimer({ longBreakDuration: value })} />
              <NumberField label="جلسات قبل الراحة الطويلة" description="عدد جلسات التركيز في المجموعة" value={settings.longBreakInterval} min={2} max={12} onChange={(value) => changeTimer({ longBreakInterval: value })} />
              <NumberField label="عدد المجموعات" description="إجمالي مجموعات التركيز في الجولة" value={settings.totalCycles} min={1} max={20} onChange={(value) => changeTimer({ totalCycles: value })} />
            </div>
            <p className="rounded-[11px] border border-border px-3 py-2.5 text-[.76rem] leading-[1.6] text-text-muted">تحفظ الإعدادات في هذا المتصفح، وتؤثر التغييرات الجديدة على الجلسات القادمة.</p>
            <button type="button" className={ghostButton + ' w-full'} onClick={onReset}>
              <RotateCcw size={16} aria-hidden="true" /> استعادة إعدادات المؤقت الافتراضية
            </button>
          </CollapsibleSection>

          <CollapsibleSection
            id="appearance"
            title="المظهر"
            description="اختر الوضع الذي يناسبك."
            icon={<Palette size={17} />}
            open={openSection === 'appearance'}
            onToggle={() => setOpenSection(openSection === 'appearance' ? null : 'appearance')}
          >
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface-2 p-1" role="group" aria-label="وضع الألوان">
              <button
                type="button"
                className={'inline-flex min-h-[38px] items-center justify-center gap-[7px] rounded-[9px] text-[.84rem] font-bold cursor-pointer ' + (theme === 'light' ? 'bg-surface text-text' : 'bg-transparent text-text-muted')}
                aria-pressed={theme === 'light'}
                onClick={() => onThemeChange('light')}
              >
                <Sun size={16} aria-hidden="true" /> نهاري
              </button>
              <button
                type="button"
                className={'inline-flex min-h-[38px] items-center justify-center gap-[7px] rounded-[9px] text-[.84rem] font-bold cursor-pointer ' + (theme === 'dark' ? 'bg-surface text-text' : 'bg-transparent text-text-muted')}
                aria-pressed={theme === 'dark'}
                onClick={() => onThemeChange('dark')}
              >
                <Moon size={16} aria-hidden="true" /> ليلي
              </button>
            </div>
          </CollapsibleSection>
        </div>
      </div>
    </div>

  )
  
}