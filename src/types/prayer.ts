export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTime {
  name: PrayerName;
  arabicName: string;
  time: string;
  timestamp: number;
  dateKey: string;
}

export type LocationSource = 'auto' | 'manual' | null;

export interface PrayerSettings {
  warningMinutes: number;
  latitude: number | null;
  longitude: number | null;
  city: string;
  country: string;
  timezone: string;
  method: number;
  locationSource: LocationSource;
}

export interface LocationPermission {
  granted: boolean;
  manual: boolean;
}

export const PRAYER_NAMES: Record<PrayerName, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export const PRAYER_ORDER: PrayerName[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  warningMinutes: 10,
  latitude: null,
  longitude: null,
  city: '',
  country: '',
  timezone: '',
  method: 2,
  locationSource: null,
};
