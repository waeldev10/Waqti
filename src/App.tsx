import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, Coffee, Focus, Info, Moon, MoonStar, RotateCcw, Settings2, Sun, Timer } from 'lucide-react'
import { AboutDialog } from './components/AboutDialog'
import { AnalogClock } from './components/AnalogClock'
import { CycleProgress } from './components/CycleProgress'
import { PrayerTimesPanel } from './components/PrayerTimesPanel'
import { TimerControls } from './components/TimerControls'
import { TimerSettingsDialog } from './components/TimerSettingsDialog'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePrayerTimes } from './hooks/usePrayerTimes'
import { useTimer } from './hooks/useTimer'
import type { PrayerSettings } from './types/prayer'
import { DEFAULT_PRAYER_SETTINGS } from './types/prayer'
import type { TimerMode, TimerSettings, TimerStatus } from './types/timer'
import { DEFAULT_TIMER_SETTINGS, TIMER_MODE_LABELS } from './types/timer'
import { applyAppearance, COLOR_PRESETS } from './utils/appearance'
import type { ColorPreset } from './utils/appearance'
import { getCalculationMethod } from './utils/prayer'
import { isValidTimeZone } from './utils/time'
import { formatTime } from './utils/timer'

type Theme = 'light' | 'dark'
interface AppearanceSettings {
  colorPreset: ColorPreset
  customColor: string | null
}
const TIMER_SETTINGS_KEY = 'waqti:timer-settings'
const PRAYER_SETTINGS_KEY = 'waqti:prayer-settings'
const APPEARANCE_SETTINGS_KEY = 'waqti:appearance'

function clampSetting(value: unknown, fallback: number, minimum: number, maximum: number) {
  const number = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback
  return Math.min(maximum, Math.max(minimum, number))
}

function normalizeSettings(value: TimerSettings): TimerSettings {
  return {
    workDuration: clampSetting(value?.workDuration, DEFAULT_TIMER_SETTINGS.workDuration, 1, 120),
    shortBreakDuration: clampSetting(value?.shortBreakDuration, DEFAULT_TIMER_SETTINGS.shortBreakDuration, 1, 60),
    longBreakDuration: clampSetting(value?.longBreakDuration, DEFAULT_TIMER_SETTINGS.longBreakDuration, 1, 120),
    longBreakInterval: clampSetting(value?.longBreakInterval, DEFAULT_TIMER_SETTINGS.longBreakInterval, 2, 12),
    totalCycles: clampSetting(value?.totalCycles, DEFAULT_TIMER_SETTINGS.totalCycles, 1, 20),
  }
}

function normalizePrayerSettings(value: PrayerSettings | null | undefined): PrayerSettings {
  const latitude = typeof value?.latitude === 'number' && Number.isFinite(value.latitude) ? value.latitude : null
  const longitude = typeof value?.longitude === 'number' && Number.isFinite(value.longitude) ? value.longitude : null
  return {
    warningMinutes: clampSetting(value?.warningMinutes, DEFAULT_PRAYER_SETTINGS.warningMinutes, 1, 60),
    latitude,
    longitude,
    city: typeof value?.city === 'string' ? value.city : '',
    country: typeof value?.country === 'string' ? value.country : '',
    timezone: typeof value?.timezone === 'string' && isValidTimeZone(value.timezone) ? value.timezone : '',
    method: typeof value?.method === 'number' && Number.isFinite(value.method) ? value.method : DEFAULT_PRAYER_SETTINGS.method,
    locationSource: value?.locationSource === 'auto' || value?.locationSource === 'manual' ? value.locationSource : null,
  }
}

function normalizeAppearance(value: AppearanceSettings | null | undefined): AppearanceSettings {
  const colorPreset = COLOR_PRESETS.some((preset) => preset.id === value?.colorPreset)
    ? value!.colorPreset
    : 'waqti'
  const customColor = typeof value?.customColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.customColor)
    ? value.customColor
    : null
  return { colorPreset, customColor }
}

function readTheme(): Theme {
  try {
    return window.localStorage.getItem('waqti:theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function getModeHint(status: TimerStatus, mode: TimerMode) {
  if (status === 'completed') return 'انتهيت من جميع الجلسات. أحسنت'
  if (status === 'paused') return 'الجلسة متوقفة مؤقتا، ويمكنك المتابعة متى شئت'
  if (status === 'idle') return 'اختر مهمة واحدة وابدأ عندما تكون مستعدا'
  if (mode === 'work') return 'ركز على مهمة واحدة، واترك الباقي لوقت لاحق'
  return 'خذ استراحة قصيرة، ثم عد بنشاط'
}

function formatGregorianDate(timestamp: number) {
  return new Intl.DateTimeFormat('ar', {
    day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory', numberingSystem: 'latn',
  }).format(new Date(timestamp))
}

function formatHijriDate(timestamp: number) {
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' }
  try {
    return new Intl.DateTimeFormat('ar', { ...options, calendar: 'islamic-umalqura' }).format(new Date(timestamp))
  } catch {
    return new Intl.DateTimeFormat('ar', { ...options, calendar: 'islamic' }).format(new Date(timestamp))
  }
}

function App() {
  const [storedSettings, setStoredSettings] = useLocalStorage<TimerSettings>(TIMER_SETTINGS_KEY, DEFAULT_TIMER_SETTINGS)
  const settings = useMemo(() => normalizeSettings(storedSettings), [storedSettings])
  const [storedPrayerSettings, setStoredPrayerSettings] = useLocalStorage<PrayerSettings>(PRAYER_SETTINGS_KEY, DEFAULT_PRAYER_SETTINGS)
  const prayerSettings = useMemo(() => normalizePrayerSettings(storedPrayerSettings), [storedPrayerSettings])
  const [storedAppearance, setStoredAppearance] = useLocalStorage<AppearanceSettings>(APPEARANCE_SETTINGS_KEY, { colorPreset: 'waqti', customColor: null })
  const appearance = useMemo(() => normalizeAppearance(storedAppearance), [storedAppearance])
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [prayerAlertsEnabled, setPrayerAlertsEnabled] = useLocalStorage<boolean>('waqti:prayer-alerts', false)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() => typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [today, setToday] = useState(() => Date.now())
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const closeAbout = useCallback(() => setAboutOpen(false), [])
  const callbacks = useMemo(() => ({ onModeChange: () => undefined, onComplete: () => undefined }), [])
  const timer = useTimer(settings, callbacks)

  const handlePrayerSettingsChange = useCallback((patch: Partial<PrayerSettings>) => {
    setStoredPrayerSettings((previous) => normalizePrayerSettings({ ...previous, ...patch }))
  }, [setStoredPrayerSettings])

  const handlePrayerAlert = useCallback((alert: { type: 'upcoming' | 'started'; prayer: { name: string; arabicName: string; time: string; dateKey: string } }) => {
    if (!prayerAlertsEnabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const isStarted = alert.type === 'started'
    const title = isStarted ? 'حان وقت صلاة ' + alert.prayer.arabicName : 'اقترب موعد صلاة ' + alert.prayer.arabicName
    const body = alert.prayer.arabicName + ': ' + alert.prayer.time
    try {
      new Notification(title, {
        body,
        icon: import.meta.env.BASE_URL + 'icons.svg',
        tag: 'waqti-prayer-' + alert.prayer.dateKey + '-' + alert.prayer.name,
      })
    } catch {
      // Notification is unavailable in some installed-browser contexts.
    }
  }, [prayerAlertsEnabled])

  const prayer = usePrayerTimes(prayerSettings, handlePrayerSettingsChange, handlePrayerAlert, online)
  const notificationsSupported = typeof Notification !== 'undefined'

  const handleTogglePrayerAlerts = useCallback(async () => {
    if (prayerAlertsEnabled) {
      setPrayerAlertsEnabled(false)
      return
    }
    if (!notificationsSupported) return
    try {
      const permission = Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()
      setNotificationPermission(permission)
      if (permission === 'granted') setPrayerAlertsEnabled(true)
    } catch {
      setNotificationPermission(Notification.permission)
    }
  }, [notificationsSupported, prayerAlertsEnabled, setPrayerAlertsEnabled])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    applyAppearance(theme, appearance.colorPreset, appearance.customColor)
    try {
      window.localStorage.setItem('waqti:theme', theme)
    } catch {
      // Keep the selected appearance for this page if storage is unavailable.
    }
  }, [theme, appearance.colorPreset, appearance.customColor])

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  useEffect(() => {
    const interval = window.setInterval(() => setToday(Date.now()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  const remainingSeconds = timer.status === 'idle' ? settings.workDuration * 60 : timer.remainingSeconds
  const totalSeconds = timer.status === 'idle' ? settings.workDuration * 60 : timer.totalSeconds
  const progress = timer.status === 'completed'
    ? 1
    : totalSeconds > 0
      ? Math.min(1, Math.max(0, 1 - remainingSeconds / totalSeconds))
      : 0
  const modeLabel = timer.status === 'completed'
    ? 'اكتملت الجلسات'
    : timer.status === 'paused'
      ? 'متوقف مؤقتا'
      : TIMER_MODE_LABELS[timer.mode]
  const ModeIcon = timer.mode === 'work' ? Focus : Coffee
  const gregorianDate = useMemo(() => formatGregorianDate(today), [today])
  const hijriDate = useMemo(() => formatHijriDate(today), [today])
  const methodName = getCalculationMethod(prayerSettings.method).name

  return (
    <div className="mx-auto flex min-h-screen w-[calc(100%-48px)] max-w-[1080px] flex-col max-[680px]:w-[calc(100%-30px)] max-[680px]:max-w-[540px] max-[390px]:w-[calc(100%-22px)]">
      <header className="mx-auto flex min-h-[84px] w-full max-w-[820px] items-center justify-between max-[680px]:min-h-[70px]">
        <a className="inline-flex items-center gap-[10px] text-[1.2rem] font-extrabold text-text no-underline max-[680px]:text-[1.08rem]" href="#main" aria-label="وقتي، المؤقت الرئيسي">
          <svg className="block size-10 shrink-0 rounded-[13px] max-[680px]:size-9" viewBox="0 0 512 512" aria-hidden="true">
            <defs>
              <linearGradient id="waqti-header-brand" x1="64" y1="38" x2="448" y2="478" gradientUnits="userSpaceOnUse">
                <stop stopColor="var(--brand)" />
                <stop offset="1" stopColor="var(--brand-hover)" />
              </linearGradient>
              <linearGradient id="waqti-header-face" x1="155" y1="143" x2="356" y2="376" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fff" />
                <stop offset="1" stopColor="#D9EEE6" />
              </linearGradient>
            </defs>
            <rect width="512" height="512" rx="128" fill="url(#waqti-header-brand)" />
            <circle cx="256" cy="256" r="151" fill="#fff" fillOpacity=".09" />
            <circle cx="256" cy="256" r="120" fill="none" stroke="#fff" strokeOpacity=".72" strokeWidth="15" />
            <path d="M256 170v88l63 39" fill="none" stroke="url(#waqti-header-face)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="25" />
            <circle cx="256" cy="258" r="13" fill="#fff" />
            <path d="M173 372h166" stroke="var(--brand-soft)" strokeLinecap="round" strokeWidth="15" />
            <circle cx="383" cy="133" r="15" fill="var(--brand-soft)" />
          </svg>
          <span>وقتي</span>
        </a>

        <div className="flex items-center gap-2 max-[680px]:gap-0.5" aria-label="إجراءات التطبيق">
          <button
            className="flex size-[42px] items-center justify-center rounded-[13px] border border-transparent bg-transparent p-0 text-text-secondary transition-colors duration-150 hover:border-border hover:bg-surface hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus max-[680px]:size-[39px]"
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
          >
            {theme === 'dark' ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
          <button
            className="flex size-[42px] items-center justify-center rounded-[13px] border border-transparent bg-transparent p-0 text-text-secondary transition-colors duration-150 hover:border-border hover:bg-surface hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus max-[680px]:size-[39px]"
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="الإعدادات"
            title="الإعدادات"
          >
            <Settings2 size={19} aria-hidden="true" />
          </button>
          <button
            className="flex size-[42px] items-center justify-center rounded-[13px] border border-transparent bg-transparent p-0 text-text-secondary transition-colors duration-150 hover:border-border hover:bg-surface hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus max-[680px]:size-[39px]"
            type="button"
            onClick={() => setAboutOpen(true)}
            aria-label="معلومات عن التطبيق"
            title="معلومات عن التطبيق"
          >
            <Info size={19} aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[820px] flex-1 pt-[clamp(30px,6vh,58px)] pb-12 max-[680px]:pt-[27px] max-[680px]:pb-9" id="main">
        <section className="mx-auto mb-[22px] flex w-fit max-w-full flex-wrap items-center justify-center gap-x-[14px] gap-y-[5px] rounded-full border border-border bg-surface px-4 py-[7px] text-[.78rem] font-semibold text-text-muted max-[680px]:mb-4 max-[680px]:gap-x-[10px] max-[680px]:text-[.72rem]" aria-label="تاريخ اليوم">
          <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <MoonStar className="shrink-0 text-[#BD8741]" size={15} aria-hidden="true" />
            <span>{hijriDate}</span>
          </span>
          <span className="h-[14px] w-px bg-border" aria-hidden="true" />
          <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <CalendarDays className="shrink-0 text-brand" size={15} aria-hidden="true" />
            <span>{gregorianDate}</span>
          </span>
        </section>

        <section className="overflow-hidden rounded-[24px] border border-border bg-surface max-[680px]:rounded-[19px]" aria-labelledby="timer-title">
          <div className="flex min-h-[58px] items-center justify-between gap-[14px] border-b border-border px-6 max-[680px]:min-h-[52px] max-[680px]:px-4">
            <span className="inline-flex items-center gap-2 text-[.86rem] font-bold text-text-secondary">
              <Timer className="text-brand" size={16} aria-hidden="true" /> مؤقت بومودورو
            </span>
            <span className="inline-flex items-center gap-[7px] text-[.78rem] text-text-muted max-[680px]:text-[.7rem] max-[390px]:gap-[5px] max-[390px]:text-[.64rem]">
              <span className="size-[7px] rounded-full bg-[#4b9a76]" /> إعداداتك محفوظة
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(250px,310px)] items-center gap-8 p-[clamp(28px,5vw,50px)] max-[680px]:grid-cols-1 max-[680px]:gap-[25px] max-[680px]:px-[18px] max-[680px]:py-[23px] max-[680px]:pb-[26px]">
            <div className="min-w-0 max-[680px]:text-center">
              <span className={timer.mode === 'work'
                ? 'inline-flex min-h-[31px] w-fit items-center gap-[7px] rounded-full bg-brand-soft px-[11px] text-[.79rem] font-[750] text-brand max-[680px]:mx-auto'
                : 'inline-flex min-h-[31px] w-fit items-center gap-[7px] rounded-full bg-break-soft px-[11px] text-[.79rem] font-[750] text-break max-[680px]:mx-auto'}>
                <ModeIcon size={15} aria-hidden="true" /> {modeLabel}
              </span>
              <h1 className="mt-[17px] mb-[7px] text-[clamp(1.38rem,3vw,1.78rem)] leading-[1.35] tracking-[-.025em] font-bold text-text max-[680px]:mt-[13px] max-[680px]:text-[1.43rem]" id="timer-title">
                {timer.status === 'completed' ? 'أحسنت، أنهيت جولتك' : 'امنح مهمتك وقتا كاملا'}
              </h1>
              <p className="m-0 max-w-[39ch] leading-[1.8] text-text-secondary max-[680px]:mx-auto max-[680px]:text-[.88rem]">
                {getModeHint(timer.status, timer.mode)}
              </p>
              <div className="mt-5 grid justify-items-start gap-[3px] max-[680px]:mt-4 max-[680px]:justify-items-center">
                <span className="text-[.75rem] font-[650] text-text-muted">الوقت المتبقي</span>
                <span className="text-[clamp(2.7rem,7vw,3.7rem)] leading-[1.1] tracking-[.02em] font-extrabold tabular-nums text-text max-[680px]:text-[clamp(2.9rem,12vw,3.55rem)]" role="timer" dir="ltr" aria-live="off" aria-label={'متبقي ' + formatTime(remainingSeconds)}>
                  {formatTime(remainingSeconds)}
                </span>
                <span className="text-[.68rem] text-text-muted">دقيقة : ثانية</span>
              </div>
              <div className="mt-[18px] flex w-fit flex-wrap items-center gap-[10px] rounded-xl border border-border px-[13px] py-[9px] text-[.79rem] text-text-secondary max-[680px]:mx-auto max-[680px]:justify-center">
                <span>الجلسة <strong className="font-extrabold text-text">{timer.progress.currentSession}</strong> من {timer.progress.totalSessions}</span>
                <span className="h-4 w-px bg-border" aria-hidden="true" />
                <span>المجموعة <strong className="font-extrabold text-text">{timer.progress.currentCycle}</strong> من {timer.progress.totalCycles}</span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-[7px] max-[680px]:order-[-1]">
              <AnalogClock progress={progress} />
              <div className="mt-[10px] text-[.73rem] font-[650] text-text-muted max-[680px]:mt-[7px]">تقدم الجلسات</div>
              <CycleProgress
                currentSession={timer.progress.currentSession}
                totalSessions={timer.progress.totalSessions}
                longBreakInterval={settings.longBreakInterval}
              />
            </div>
          </div>

          <div className="flex min-h-[92px] items-center justify-center border-t border-border px-6 pt-[18px] pb-[22px] max-[680px]:min-h-[82px] max-[680px]:p-[15px]">
            {timer.status === 'completed' ? (
              <button className="inline-flex min-h-12 items-center justify-center gap-[9px] rounded-xl border border-brand bg-brand px-[22px] text-[.89rem] font-bold text-brand-contrast transition duration-150 hover:border-brand-hover hover:bg-brand-hover active:translate-y-px focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus" type="button" onClick={() => { timer.reset(); timer.begin() }}>
                <RotateCcw size={18} aria-hidden="true" /> ابدأ جولة جديدة
              </button>
            ) : (
              <TimerControls
                status={timer.status}
                onStart={timer.begin}
                onPause={timer.pause}
                onResume={timer.resume}
                onReset={timer.reset}
              />
            )}
          </div>
        </section>

        <PrayerTimesPanel
          times={prayer.times}
          nextPrayer={prayer.nextPrayer}
          remainingMs={prayer.remainingMs}
          city={prayerSettings.city}
          country={prayerSettings.country}
          methodName={methodName}
          refreshingTimes={prayer.refreshingTimes}
          scheduleSource={prayer.scheduleSource}
          refreshError={prayer.refreshError}
          onlineCityAvailable={prayer.onlineCityAvailable}
          online={online}
          dateLabel={prayer.dateLabel}
          locationSource={prayerSettings.locationSource}
          locating={prayer.locating}
          locationError={prayer.locationError}
          alertsEnabled={prayerAlertsEnabled}
          onRetryRefresh={prayer.retryOnlineUpdate}
          onLocate={() => void prayer.locate()}
          onOpenSettings={() => { setSettingsOpen(true) }}
        />
      </main>

      <AboutDialog open={aboutOpen} onClose={closeAbout} />

      <TimerSettingsDialog
        open={settingsOpen}
        settings={settings}
        theme={theme}
        onThemeChange={setTheme}
        colorPreset={appearance.colorPreset}
        customColor={appearance.customColor}
        onColorPresetChange={(colorPreset) => setStoredAppearance((previous) => ({ ...previous, colorPreset, customColor: null }))}
        onCustomColorChange={(customColor) => setStoredAppearance((previous) => ({ ...previous, customColor }))}
        prayerSettings={prayerSettings}
        onPrayerSettingsChange={handlePrayerSettingsChange}
        locating={prayer.locating}
        locationError={prayer.locationError}
        onLocate={() => void prayer.locate()}
        prayerAlertsEnabled={prayerAlertsEnabled}
        notificationsSupported={notificationsSupported}
        notificationPermission={notificationPermission}
        onTogglePrayerAlerts={() => void handleTogglePrayerAlerts()}
        onClose={closeSettings}
        onChange={(next) => setStoredSettings(normalizeSettings(next))}
        onReset={() => setStoredSettings({ ...DEFAULT_TIMER_SETTINGS })}
      />
    </div>
  )
}

export default App
