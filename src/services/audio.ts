import type { PrayerName } from '../types/prayer'
import { PRAYER_NAMES } from '../types/prayer'

export type AlertSound =
  | 'workEnd'
  | 'shortBreak'
  | 'longBreak'
  | 'breakEnd'
  | 'complete'
  | `prayer-${PrayerName}`
  | `upcoming-${PrayerName}`

export interface AlertPreview {
  id: AlertSound
  group: 'timer' | 'prayer'
  label: string
  phrase: string
}

const PRAYER_SPOKEN_NAMES: Record<PrayerName, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
}

export const ALERT_PREVIEWS: AlertPreview[] = [
  { id: 'workEnd', group: 'timer', label: 'انتهاء العمل', phrase: 'انتهت فترة العمل' },
  { id: 'shortBreak', group: 'timer', label: 'بداية الراحة القصيرة', phrase: 'حان وقت الاستراحة القصيرة' },
  { id: 'longBreak', group: 'timer', label: 'بداية الراحة الطويلة', phrase: 'حان وقت الاستراحة الطويلة' },
  { id: 'breakEnd', group: 'timer', label: 'انتهاء الراحة', phrase: 'انتهت الاستراحة، حان وقت العمل' },
  { id: 'complete', group: 'timer', label: 'اكتمال الدورات', phrase: 'انتهت جميع دورات العمل' },
  ...(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).flatMap((name) => [
    {
      id: `upcoming-${name}` as const,
      group: 'prayer' as const,
      label: `اقتراب صلاة ${PRAYER_NAMES[name]}`,
      phrase: `اقترب موعد صلاة ${PRAYER_SPOKEN_NAMES[name]}`,
    },
    {
      id: `prayer-${name}` as const,
      group: 'prayer' as const,
      label: `دخول وقت ${PRAYER_NAMES[name]}`,
      phrase: `حان موعد صلاة ${PRAYER_SPOKEN_NAMES[name]}`,
    },
  ]),
]

let enabled = true
let unlocked = false
let activeAudio: HTMLAudioElement | null = null
let lastAudioError: string | null = null

export function getAudioError(): string | null {
  return lastAudioError
}

export function setAudioEnabled(value: boolean) {
  enabled = value
  if (!value) stopAnnouncement()
}

export function unlockAudio() {
  unlocked = true
}

export async function playAlert(alert: AlertSound, volume = 65): Promise<boolean> {
  if (!enabled || !unlocked || typeof window === 'undefined' || typeof window.Audio === 'undefined') return false
  if (!ALERT_PREVIEWS.some((preview) => preview.id === alert)) return false

  stopAnnouncement()
  const baseUrl = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
  const fileName = alert === 'prayer-isha'
    ? 'prayer-isha-kasra-v3.wav'
    : alert === 'upcoming-isha'
      ? 'upcoming-isha-kasra-v3.wav'
      : `${alert}.wav`
  const audio = new Audio(`${baseUrl}audio/${fileName}`)
  audio.preload = 'auto'
  audio.volume = Math.min(1, Math.max(0, volume / 100))
  audio.onended = () => { if (activeAudio === audio) activeAudio = null }
  activeAudio = audio

  try {
    await audio.play()
    lastAudioError = null
    return true
  } catch (error) {
    if (activeAudio === audio) activeAudio = null
    lastAudioError = error instanceof Error ? error.message : 'تعذر تشغيل المقطع الصوتي'
    return false
  }
}

export function stopAnnouncement() {
  if (!activeAudio) return
  activeAudio.onended = null
  activeAudio.pause()
  activeAudio.currentTime = 0
  activeAudio = null
}
