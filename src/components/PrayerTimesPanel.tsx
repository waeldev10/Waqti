import { useId, useState } from 'react'
import { Bell, ChevronDown, Clock3, CloudDownload, CloudOff, LoaderCircle, LocateFixed, MapPin, RefreshCw, Settings2 } from 'lucide-react'
import type { LocationSource, PrayerTime } from '../types/prayer'
import { formatRemainingTime } from '../utils/time'

interface PrayerTimesPanelProps {
  times: PrayerTime[]
  nextPrayer: PrayerTime | null
  remainingMs: number
  city: string
  country: string
  methodName: string
  refreshingTimes: boolean
  scheduleSource: 'online' | 'cache' | 'local'
  refreshError: boolean
  onlineCityAvailable: boolean
  online: boolean
  dateLabel: string
  locationSource: LocationSource
  locating: boolean
  locationError: string | null
  alertsEnabled: boolean
  onRetryRefresh: () => void
  onLocate: () => void
  onOpenSettings: () => void
}

function locationLabel(city: string, country: string, source: LocationSource) {
  const place = [city, country].filter(Boolean).join('، ')
  if (!place) return 'اختر موقعك لعرض مواقيت الصلاة'
  if (source === 'auto' && city !== 'موقعك الحالي') return 'بالقرب من ' + place
  return place
}

export function PrayerTimesPanel({
  times,
  nextPrayer,
  remainingMs,
  city,
  country,
  methodName,
  refreshingTimes,
  scheduleSource,
  refreshError,
  onlineCityAvailable,
  online,
  dateLabel,
  locationSource,
  locating,
  locationError,
  alertsEnabled,
  onRetryRefresh,
  onLocate,
  onOpenSettings,
}: PrayerTimesPanelProps) {
  const headingId = useId()
  const contentId = useId()
  const [expanded, setExpanded] = useState(true)
  const hasLocation = times.length > 0
  const sourceLabel = scheduleSource === 'online'
    ? 'محدثة عبر الإنترنت'
    : scheduleSource === 'cache'
      ? 'من الكاش المحفوظ'
      : online
        ? 'حساب محلي'
        : 'متاحة دون إنترنت'

  return (
    <section className="mt-8 overflow-hidden rounded-[24px] border border-border bg-surface" aria-labelledby={headingId} aria-busy={refreshingTimes}>
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <button
          type="button"
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl text-start focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand" aria-hidden="true">
            <Clock3 size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span id={headingId} className="text-base font-extrabold text-text">مواقيت الصلاة</span>
              {hasLocation && (
                <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                  <MapPin size={13} aria-hidden="true" />
                  {locationLabel(city, country, locationSource)}
                </span>
              )}
            </span>
            <span className="mt-0.5 block text-xs text-text-muted">{expanded ? (dateLabel || 'حسب موقعك الحالي') : nextPrayer ? 'الصلاة القادمة: ' + nextPrayer.arabicName + ' · ' + nextPrayer.time : dateLabel || 'اضغط لعرض المواقيت'}</span>
          </span>
          <ChevronDown className={'shrink-0 text-text-muted transition-transform duration-200 ' + (expanded ? 'rotate-180' : '')} size={18} aria-hidden="true" />
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <span className="hidden items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-[.7rem] text-text-muted sm:inline-flex">
            {online ? <CloudDownload size={13} aria-hidden="true" /> : <CloudOff size={13} aria-hidden="true" />}
            {refreshingTimes ? 'جار التحديث' : sourceLabel}
          </span>
          {hasLocation && (
            <button
              type="button"
              className="grid size-10 place-items-center rounded-xl border border-transparent text-text-secondary transition-colors hover:border-border hover:bg-surface-2 hover:text-brand focus-visible:outline-3 focus-visible:outline-focus"
              onClick={onRetryRefresh}
              disabled={refreshingTimes || !online}
              aria-label="تحديث مواقيت الصلاة"
              title="تحديث المواقيت"
            >
              {refreshingTimes ? <LoaderCircle className="animate-spin" size={18} /> : <RefreshCw size={17} />}
            </button>
          )}
          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl border border-transparent text-text-secondary transition-colors hover:border-border hover:bg-surface-2 hover:text-brand focus-visible:outline-3 focus-visible:outline-focus"
            onClick={onOpenSettings}
            aria-label="إعدادات الصلاة"
            title="إعدادات الصلاة"
          >
            <Settings2 size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div id={contentId} hidden={!expanded}>
      {refreshingTimes && (
        <div className="h-1 overflow-hidden bg-brand-soft" role="status" aria-live="polite">
          <div className="h-full w-2/5 animate-pulse rounded-full bg-brand" />
        </div>
      )}
      {refreshError && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-5 py-3 text-xs text-text-secondary sm:px-6">
          <span>تعذر جلب المواقيت الآن؛ نعرض آخر جدول محفوظ أو الحساب المحلي.</span>
          <button type="button" className="font-bold text-brand underline underline-offset-4" onClick={onRetryRefresh}>أعد المحاولة</button>
        </div>
      )}

      {!hasLocation ? (
        <div className="flex flex-col items-center px-6 py-10 text-center sm:py-12">
          <span className="mb-4 grid size-14 place-items-center rounded-full bg-brand-soft text-brand" aria-hidden="true">
            <MapPin size={25} />
          </span>
          <h3 className="m-0 text-lg font-extrabold text-text">حدد موقع مواقيتك</h3>
          <p className="mt-2 mb-0 max-w-[42ch] text-sm leading-7 text-text-secondary">
            اختر مدينة يدويًا أو اسمح باستخدام موقعك الحالي. تحفظ المواقيت على هذا الجهاز لتبقى متاحة دون إنترنت.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand bg-brand px-4 font-bold text-brand-contrast transition-colors hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-60"
              onClick={onLocate}
              disabled={locating}
            >
              {locating ? <LoaderCircle className="animate-spin" size={18} /> : <LocateFixed size={18} />}
              {locating ? 'جار تحديد الموقع' : 'استخدم موقعي'}
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 font-bold text-text-secondary transition-colors hover:bg-surface-2 focus-visible:outline-3 focus-visible:outline-focus"
              onClick={onOpenSettings}
            >
              <Settings2 size={17} /> اختر مدينة
            </button>
          </div>
          {locationError && <p className="mt-4 mb-0 text-sm text-red-600" role="alert">{locationError}</p>}
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-brand/15 bg-brand-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-brand" aria-hidden="true">
                <Bell size={19} />
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-text-muted">الصلاة القادمة</span>
                <span className="block truncate text-lg font-extrabold text-text">
                  {nextPrayer ? nextPrayer.arabicName : 'لا توجد صلاة قادمة'}
                </span>
                <span className="block text-xs text-text-secondary">
                  {alertsEnabled ? 'التنبيهات مفعلة' : 'يمكن تفعيل التنبيهات من الإعدادات'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <span className="text-sm font-bold tabular-nums text-text-secondary">
                {nextPrayer ? formatRemainingTime(remainingMs) : '—'}
              </span>
              <span className="text-2xl font-extrabold tabular-nums text-text sm:text-[1.8rem]" dir="ltr">
                {nextPrayer?.time ?? '--:--'}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {times.map((prayer) => {
              const isNext = nextPrayer !== null && prayer.name === nextPrayer.name && prayer.dateKey === nextPrayer.dateKey
              const isPast = !isNext && nextPrayer !== null && prayer.timestamp < nextPrayer.timestamp
              return (
                <div
                  key={prayer.dateKey + ':' + prayer.name}
                  className={isNext
                    ? 'rounded-xl border border-brand/35 bg-brand-soft px-3 py-3 text-brand'
                    : 'rounded-xl border border-border bg-surface px-3 py-3 text-text-secondary'}
                  aria-current={isNext ? 'time' : undefined}
                >
                  <span className="block text-xs font-semibold">{prayer.arabicName}</span>
                  <span className={'mt-1 block text-base font-extrabold tabular-nums ' + (isPast ? 'text-text-muted' : 'text-text')} dir="ltr">
                    {prayer.time}
                  </span>
                  {isNext && <span className="mt-1 block text-[.65rem] font-bold text-brand">الصلاة القادمة</span>}
                </div>
              )
            })}
          </div>

          <footer className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-[.7rem] text-text-muted">
            <span className="inline-flex items-center gap-1"><MapPin size={13} /> {locationLabel(city, country, locationSource)}</span>
            <span>{methodName}</span>
            <span>{sourceLabel}</span>
            {!onlineCityAvailable && online && <span>اختر مدينة مدعومة للتحديث عبر الإنترنت</span>}
          </footer>
          {locationError && <p className="mt-3 mb-0 text-sm text-red-600" role="alert">{locationError}</p>}
        </div>
      )}
      </div>
    </section>
  )
}
