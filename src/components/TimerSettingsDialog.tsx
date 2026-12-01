import { useEffect, useId, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { BellRing, Check, ChevronDown, LocateFixed, Moon, Palette, RotateCcw, Settings2, Sun, Timer, Volume2, X } from 'lucide-react'
import type { TimerSettings } from '../types/timer'
import type { PrayerSettings } from '../types/prayer'
import { CALCULATION_METHODS } from '../utils/prayer'
import { COUNTRIES, findCountry } from '../data/cities'
import type { ColorPreset } from '../utils/appearance'
import { COLOR_PRESETS } from '../utils/appearance'
import { ALERT_PREVIEWS } from '../services/audio'
import type { AlertSound } from '../services/audio'

type Theme = 'light' | 'dark'
interface TimerSettingsDialogProps {
  open: boolean
  settings: TimerSettings
  theme: Theme
  onThemeChange: (theme: Theme) => void
  colorPreset: ColorPreset
  customColor: string | null
  onColorPresetChange: (preset: ColorPreset) => void
  onCustomColorChange: (color: string | null) => void
  prayerSettings: PrayerSettings
  onPrayerSettingsChange: (patch: Partial<PrayerSettings>) => void
  locating: boolean
  locationError: string | null
  onLocate: () => void
  prayerAlertsEnabled: boolean
  notificationsSupported: boolean
  notificationPermission: NotificationPermission | 'unsupported'
  onTogglePrayerAlerts: () => void
  soundEnabled: boolean
  soundVolume: number
  timerNotificationsEnabled: boolean
  audioMessage: string
  onSoundEnabledChange: (enabled: boolean) => void
  onSoundVolumeChange: (volume: number) => void
  onToggleTimerNotifications: () => void
  onTestNotification: () => void
  onTestSound: (sound: AlertSound) => void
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
    <section className="flex flex-col overflow-hidden rounded-[18px] border border-border bg-surface">
      <button
        type="button"
        className="flex w-full cursor-pointer items-center gap-2.5 bg-transparent px-4 py-[14px] text-start text-text hover:bg-surface-2 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus"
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
        <button type="button" className="grid size-[30px] cursor-pointer place-items-center rounded-lg bg-transparent text-[1.05rem] font-bold leading-none text-text-secondary hover:bg-border disabled:cursor-not-allowed disabled:opacity-[.35] max-[390px]:size-[29px]" aria-label={'تقليل ' + label} onClick={() => onChange(clamp(value - 1))} disabled={value <= min}>−</button>
        <input className="w-[52px] appearance-none border-0 bg-transparent p-0 text-center text-[.92rem] font-bold tabular-nums text-text focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus max-[390px]:w-[42px]" type="number" inputMode="numeric" min={min} max={max} step={1} value={value} aria-label={label} onChange={(event) => onChange(clamp(Number(event.target.value) || min))} />
        {unit && <span className="pe-1 text-[.7rem] whitespace-nowrap text-text-muted">{unit}</span>}
        <button type="button" className="grid size-[30px] cursor-pointer place-items-center rounded-lg bg-transparent text-[1.05rem] font-bold leading-none text-text-secondary hover:bg-border disabled:cursor-not-allowed disabled:opacity-[.35] max-[390px]:size-[29px]" aria-label={'زيادة ' + label} onClick={() => onChange(clamp(value + 1))} disabled={value >= max}>+</button>
      </div>
    </div>
  )
}

function SelectField({
  label, value, options, onChange, disabled = false,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const [activeIndex, setActiveIndex] = useState(Math.max(0, options.findIndex((option) => option.value === value)))
  const wrapperRef = useRef<HTMLDivElement>(null)
  const selectId = useId()
  const selectedOption = options.find((option) => option.value === value)

  useEffect(() => {
    if (!expanded) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setExpanded(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [expanded])

  const openOptions = (index = Math.max(0, options.findIndex((option) => option.value === value))) => {
    if (disabled) return
    setActiveIndex(index)
    setExpanded(true)
    window.requestAnimationFrame(() => wrapperRef.current?.querySelector<HTMLButtonElement>('[data-option-index="' + index + '"]')?.focus())
  }

  const moveFocus = (index: number) => {
    const nextIndex = (index + options.length) % options.length
    setActiveIndex(nextIndex)
    wrapperRef.current?.querySelector<HTMLButtonElement>('[data-option-index="' + nextIndex + '"]')?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span id={selectId + '-label'} className="text-[.82rem] font-bold text-text">{label}</span>
      <div className="relative" ref={wrapperRef}>
        <button
          type="button"
          id={selectId}
          data-select-trigger
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3 text-start text-sm text-text shadow-none transition-[border-color,background-color] hover:border-brand/45 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50"
          aria-haspopup="listbox"
          aria-expanded={expanded}
          aria-labelledby={selectId + '-label'}
          disabled={disabled}
          onClick={() => expanded ? setExpanded(false) : openOptions()}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              openOptions()
            }
          }}
        >
          <span className={selectedOption ? 'truncate' : 'truncate text-text-muted'}>{selectedOption?.label ?? 'اختر ' + label}</span>
          <ChevronDown size={17} className={'shrink-0 text-text-muted transition-transform duration-150 ' + (expanded ? 'rotate-180 text-brand' : '')} aria-hidden="true" />
        </button>
        {expanded && (
          <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-60 overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-[0_12px_32px_rgba(15,23,42,.12)]" role="listbox" aria-labelledby={selectId + '-label'}>
            {options.map((option, index) => {
              const selected = option.value === value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-option-index={index}
                  tabIndex={activeIndex === index ? 0 : -1}
                  className={'flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-start text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus ' + (selected ? 'bg-brand-soft font-bold text-brand' : 'text-text-secondary hover:bg-surface-2 hover:text-text')}
                  onClick={() => { onChange(option.value); setExpanded(false) }}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(index + 1) }
                    if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(index - 1) }
                    if (event.key === 'Home') { event.preventDefault(); moveFocus(0) }
                    if (event.key === 'End') { event.preventDefault(); moveFocus(options.length - 1) }
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      setExpanded(false)
                      wrapperRef.current?.querySelector<HTMLButtonElement>('[data-select-trigger]')?.focus()
                    }
                  }}
                >
                  <span>{option.label}</span>
                  {selected && <Check size={15} aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export function TimerSettingsDialog({
  open,
  settings,
  theme,
  onThemeChange,
  colorPreset,
  customColor,
  onColorPresetChange,
  onCustomColorChange,
  prayerSettings,
  onPrayerSettingsChange,
  locating,
  locationError,
  onLocate,
  prayerAlertsEnabled,
  notificationsSupported,
  notificationPermission,
  onTogglePrayerAlerts,
  soundEnabled,
  soundVolume,
  timerNotificationsEnabled,
  audioMessage,
  onSoundEnabledChange,
  onSoundVolumeChange,
  onToggleTimerNotifications,
  onTestNotification,
  onTestSound,
  onClose,
  onChange,
  onReset,
}: TimerSettingsDialogProps) {
  const [openSection, setOpenSection] = useState<string | null>('timer')
  const modalRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement as HTMLElement | null
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const items = Array.from(modalRef.current?.querySelectorAll<HTMLElement>('button, input, select') ?? [])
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
    const frame = window.requestAnimationFrame(() => modalRef.current?.querySelector<HTMLElement>('button, input, select')?.focus())
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      window.cancelAnimationFrame(frame)
      previouslyFocused?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  const changeTimer = (patch: Partial<TimerSettings>) => onChange({ ...settings, ...patch })
  const changePrayer = (patch: Partial<PrayerSettings>) => onPrayerSettingsChange(patch)
  const closeOnBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  const currentCountry = findCountry(prayerSettings.country)
  const selectCountry = (countryName: string) => {
    const nextCountry = findCountry(countryName)
    changePrayer({
      country: countryName,
      city: '',
      latitude: null,
      longitude: null,
      timezone: '',
      locationSource: null,
      method: countryName === 'اليمن' ? 16 : prayerSettings.method === 16 ? 2 : prayerSettings.method,
    })
    if (!nextCountry) return
  }
  const selectCity = (cityName: string) => {
    const city = currentCountry?.cities.find((entry) => entry.name === cityName)
    if (!city || !currentCountry) return
    changePrayer({
      city: city.name,
      country: currentCountry.name,
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone,
      method: currentCountry.code === 'YE' ? 16 : prayerSettings.method === 16 ? 2 : prayerSettings.method,
      locationSource: 'manual',
    })
  }
  const setPreset = (preset: ColorPreset) => onColorPresetChange(preset)

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-[rgb(9_21_16_/_58%)] p-[18px] backdrop-blur-[3px] max-[390px]:p-[10px]" onMouseDown={closeOnBackdrop}>
      <div className="max-h-[92vh] w-full max-w-[620px] overflow-auto overscroll-contain rounded-[24px] border border-border bg-surface text-text max-[680px]:max-h-[calc(100dvh-20px)] max-[680px]:rounded-[19px] max-[390px]:max-h-[calc(100dvh-16px)] max-[390px]:rounded-2xl" role="dialog" aria-modal="true" aria-labelledby="settings-title" ref={modalRef}>
        <div className="sticky top-0 z-10 flex items-center justify-start gap-3 border-b border-border bg-surface px-[22px] py-[18px] max-[390px]:px-[15px] max-[390px]:py-[14px]">
          <div className="grid size-[38px] shrink-0 place-items-center rounded-[11px] border border-border bg-surface-2 text-brand">
            <Settings2 size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[1.18rem] font-extrabold leading-[1.3] text-text" id="settings-title">الإعدادات</h2>
            <p className="mt-0.5 mb-0 text-[.78rem] text-text-muted">خصص المؤقت والصلاة والمظهر بما يناسبك</p>
          </div>
          <button type="button" className={ghostButton + ' size-[42px] shrink-0 p-0'} onClick={onClose} aria-label="إغلاق الإعدادات">
            <X className="size-6 shrink-0 text-text" width={24} height={24} strokeWidth={1.6} absoluteStrokeWidth />
          </button>
        </div>

        <div className="flex flex-col gap-[14px] p-[18px_22px_24px] max-[680px]:p-4 max-[390px]:gap-2.5 max-[390px]:p-3">
          <CollapsibleSection
            id="timer"
            title="المؤقت"
            description="المدد بالدقائق، وتطبق على الجلسات القادمة"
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
            <p className="rounded-[11px] border border-border px-3 py-2.5 text-[.76rem] leading-[1.6] text-text-muted">تحفظ الإعدادات في هذا المتصفح، وتؤثر التغييرات الجديدة على الجلسات القادمة</p>
            <button type="button" className={ghostButton + ' w-full'} onClick={onReset}>
              <RotateCcw size={16} aria-hidden="true" /> استعادة إعدادات المؤقت الافتراضية
            </button>
          </CollapsibleSection>

          <CollapsibleSection
            id="prayer"
            title="الصلاة والموقع"
            description="حدد المدينة وطريقة الحساب والتنبيهات"
            icon={<LocateFixed size={17} />}
            open={openSection === 'prayer'}
            onToggle={() => setOpenSection(openSection === 'prayer' ? null : 'prayer')}
          >
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand bg-brand px-4 font-bold text-brand-contrast transition-colors hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-60"
              onClick={onLocate}
              disabled={locating}
            >
              {locating ? <span className="size-4 animate-spin rounded-full border-2 border-current border-e-transparent" /> : <LocateFixed size={17} />}
              {locating ? 'جار تحديد الموقع' : 'استخدم موقعي الحالي'}
            </button>

            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label="الدولة"
                value={prayerSettings.country}
                options={COUNTRIES.map((country) => ({ value: country.name, label: country.name }))}
                onChange={selectCountry}
              />
              <SelectField
                label="المدينة"
                value={prayerSettings.city}
                options={(currentCountry?.cities ?? []).map((city) => ({ value: city.name, label: city.name }))}
                onChange={selectCity}
                disabled={!currentCountry}
              />
            </div>

            {prayerSettings.city && (
              <p className="m-0 text-xs text-text-muted">
                الموقع الحالي: {prayerSettings.city}، {prayerSettings.country}
                {prayerSettings.locationSource === 'auto' ? ' (تلقائي)' : ' (يدوي)'}
              </p>
            )}
            {locationError && <p className="m-0 text-sm text-red-600" role="alert">{locationError}</p>}

            <SelectField
              label="طريقة حساب المواقيت"
              value={String(prayerSettings.method)}
              options={CALCULATION_METHODS.map((method) => ({ value: String(method.id), label: method.name }))}
              onChange={(value) => changePrayer({ method: Number(value) })}
            />
            <NumberField
              label="التنبيه قبل الصلاة"
              description="مدة التذكير قبل دخول الوقت"
              value={prayerSettings.warningMinutes}
              min={1}
              max={60}
              unit="دقيقة"
              onChange={(value) => changePrayer({ warningMinutes: value })}
            />

          </CollapsibleSection>

          <CollapsibleSection
            id="notifications"
            title="الإشعارات والصوت"
            description="تحكم في النطق العربي وتنبيهات الجلسات والصلاة"
            icon={<BellRing size={17} />}
            open={openSection === 'notifications'}
            onToggle={() => setOpenSection(openSection === 'notifications' ? null : 'notifications')}
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
                <input className="mt-1 size-4 accent-brand" type="checkbox" checked={soundEnabled} onChange={(event) => onSoundEnabledChange(event.target.checked)} />
                <span><span className="block text-sm font-bold text-text">النطق العربي</span><span className="mt-1 block text-xs leading-5 text-text-muted">صوت محلي بالعبارات نفسها الموجودة في FocusFlow.</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
                <input className="mt-1 size-4 accent-brand" type="checkbox" checked={timerNotificationsEnabled} onChange={onToggleTimerNotifications} disabled={!notificationsSupported} />
                <span><span className="block text-sm font-bold text-text">إشعارات المؤقت</span><span className="mt-1 block text-xs leading-5 text-text-muted">إشعار عند الانتقال بين العمل والاستراحة وانتهاء الجولة</span></span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 sm:col-span-2">
                <input className="mt-1 size-4 accent-brand" type="checkbox" checked={prayerAlertsEnabled} onChange={onTogglePrayerAlerts} disabled={!notificationsSupported} />
                <span><span className="block text-sm font-bold text-text">تنبيهات الصلاة</span><span className="mt-1 block text-xs leading-5 text-text-muted">تذكير قبل دخول الوقت وعند حلول الصلاة المحددة</span></span>
              </label>
            </div>

            <label className="flex flex-col gap-2 rounded-xl border border-border px-3 py-3">
              <span className="flex items-center justify-between gap-2 text-sm font-bold text-text"><span>مستوى الصوت</span><span className="text-xs tabular-nums text-text-muted">{soundVolume}%</span></span>
              <input className="w-full cursor-pointer accent-brand disabled:cursor-not-allowed disabled:opacity-50" type="range" min="0" max="100" step="1" value={soundVolume} aria-label="مستوى صوت التنبيه" disabled={!soundEnabled} onChange={(event) => onSoundVolumeChange(Number(event.target.value))} />
            </label>

            <div className="flex flex-col gap-2">
              <h3 className="m-0 text-sm font-bold text-text">جرب أصوات المؤقت</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ALERT_PREVIEWS.filter((preview) => preview.group === 'timer').map((preview) => (
                  <button key={preview.id} type="button" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 text-start text-xs font-semibold text-text-secondary transition-colors hover:border-brand/40 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onTestSound(preview.id)} disabled={!soundEnabled}>
                    <Volume2 size={15} className="shrink-0 text-brand" aria-hidden="true" />{preview.label}
                  </button>
                ))}
              </div>
              <h3 className="m-0 mt-2 text-sm font-bold text-text">جرب أصوات الصلوات</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ALERT_PREVIEWS.filter((preview) => preview.group === 'prayer').map((preview) => (
                  <button key={preview.id} type="button" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 text-start text-xs font-semibold text-text-secondary transition-colors hover:border-brand/40 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50" onClick={() => onTestSound(preview.id)} disabled={!soundEnabled}>
                    <Volume2 size={15} className="shrink-0 text-brand" aria-hidden="true" />{preview.label}
                  </button>
                ))}
              </div>
            </div>

            {audioMessage && <p className="m-0 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2.5 text-xs leading-6 text-text-secondary" role="status">{audioMessage}</p>}
            {!notificationsSupported ? (
              <p className="m-0 text-xs text-text-muted">إشعارات المتصفح غير مدعومة في هذا المتصفح</p>
            ) : notificationPermission === 'denied' ? (
              <p className="m-0 text-xs text-text-muted">إذن الإشعارات مرفوض غيره من إعدادات الموقع في المتصفح</p>
            ) : (
              <p className="m-0 text-xs leading-6 text-text-muted">النطق والتنبيهات المحلية يعملان أثناء تشغيل التطبيق وصول إشعار الصلاة بعد إغلاق التطبيق يتطلب خدمة Web Push وخادما لإرسال الإشعارات</p>
            )}
            {notificationsSupported && <button type="button" className="inline-flex min-h-10 w-fit cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-text-secondary transition-colors hover:border-brand/40 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-focus" onClick={onTestNotification}><BellRing size={15} className="text-brand" aria-hidden="true" />تجربة الإشعار</button>}
            <p className="m-0 rounded-xl border border-border px-3 py-2 text-xs leading-6 text-text-muted">تسجيلات التنبيه العربية مدمجة في التطبيق وتعمل دون إنترنت بعد تثبيته</p>
          </CollapsibleSection>
          <CollapsibleSection
            id="appearance"
            title="المظهر"
            description="اختر الوضع ولون الواجهة"
            icon={<Palette size={17} />}
            open={openSection === 'appearance'}
            onToggle={() => setOpenSection(openSection === 'appearance' ? null : 'appearance')}
          >
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface-2 p-1" role="group" aria-label="وضع الألوان">
              <button type="button" className={'inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-[7px] rounded-[9px] text-[.84rem] font-bold ' + (theme === 'light' ? 'bg-surface text-text' : 'bg-transparent text-text-muted')} aria-pressed={theme === 'light'} onClick={() => onThemeChange('light')}>
                <Sun size={16} aria-hidden="true" /> نهاري
              </button>
              <button type="button" className={'inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-[7px] rounded-[9px] text-[.84rem] font-bold ' + (theme === 'dark' ? 'bg-surface text-text' : 'bg-transparent text-text-muted')} aria-pressed={theme === 'dark'} onClick={() => onThemeChange('dark')}>
                <Moon size={16} aria-hidden="true" /> ليلي
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="ألوان الواجهة">
              {COLOR_PRESETS.map((preset) => {
                const active = !customColor && colorPreset === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={'flex min-h-[54px] items-center gap-2 rounded-xl border px-3 py-2 text-start transition-colors focus-visible:outline-3 focus-visible:outline-focus ' + (active ? 'border-brand bg-brand-soft text-text' : 'border-border bg-surface text-text-secondary hover:bg-surface-2')}
                    aria-pressed={active}
                    onClick={() => setPreset(preset.id)}
                  >
                    <span className="size-6 shrink-0 rounded-full border border-black/10" style={{ background: 'linear-gradient(135deg, ' + preset.light + ', ' + preset.dark + ')' }} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold">{preset.name}</span>
                    {active && <Check size={15} className="shrink-0 text-brand" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
              <span className="text-sm font-semibold text-text">لون مخصص</span>
              <span className="flex items-center gap-2">
                <input
                  type="color"
                  className="size-9 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  value={customColor ?? '#0C5548'}
                  onChange={(event) => onCustomColorChange(event.target.value)}
                  aria-label="اختيار لون مخصص"
                />
                <span className="text-xs tabular-nums text-text-muted" dir="ltr">{customColor ?? 'تلقائي'}</span>
              </span>
            </label>

            <button type="button" className={ghostButton + ' w-full'} onClick={() => { setPreset('waqti'); onCustomColorChange(null) }}>
              <RotateCcw size={16} aria-hidden="true" /> استعادة مظهر وقتي
            </button>
          </CollapsibleSection>
        </div>
      </div>
    </div>
  )
}
