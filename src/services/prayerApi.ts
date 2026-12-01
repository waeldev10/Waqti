import type { PrayerName, PrayerTime } from '../types/prayer';
import { PRAYER_NAMES, PRAYER_ORDER } from '../types/prayer';
import type { DateParts } from '../utils/time';
import { dateKeyFromParts, formatTimeInTimeZone } from '../utils/time';

const API_METHODS: Record<number, number> = {
  0: 3, 1: 4, 2: 5, 3: 4, 4: 1, 5: 16, 6: 10, 7: 9,
  8: 13, 9: 11, 10: 21, 11: 18, 12: 19, 13: 23, 14: 20, 15: 17,
};

const API_PRAYER_KEYS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

interface ApiResponse {
  code: number;
  data?: { timings?: Record<string, string> };
}

function timestampInTimeZone(
  parts: DateParts,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  const wantedUtc = Date.UTC(parts.year, parts.month - 1, parts.day, hour, minute);
  let timestamp = wantedUtc;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const localized = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(timestamp));
    const read = (type: Intl.DateTimeFormatPartTypes) =>
      Number(localized.find((item) => item.type === type)?.value ?? 0);
    const actualUtc = Date.UTC(
      read('year'), read('month') - 1, read('day'), read('hour'), read('minute'),
    );
    timestamp += wantedUtc - actualUtc;
  }
  return timestamp;
}

function apiDate(parts: DateParts): string {
  return `${String(parts.day).padStart(2, '0')}-${String(parts.month).padStart(2, '0')}-${parts.year}`;
}

export async function fetchPrayerDayFromCity(
  parts: DateParts,
  coordinates: { latitude: number; longitude: number },
  method: number,
  timeZone: string,
  signal: AbortSignal,
): Promise<PrayerTime[]> {
  const query = new URLSearchParams({
    latitude: String(coordinates.latitude),
    longitude: String(coordinates.longitude),
    school: '0',
    timezonestring: timeZone,
  });
  if (method === 16) {
    query.set('method', '99');
    query.set('methodSettings', '18,null,16');
    query.set('tune', '0,0,0,10,0,9,0,0,0');
  } else {
    query.set('method', String(API_METHODS[method] ?? API_METHODS[2]));
  }
  const response = await fetch(
    `https://api.aladhan.com/v1/timings/${apiDate(parts)}?${query}`,
    { signal, headers: { Accept: 'application/json' } },
  );
  if (!response.ok) throw new Error(`Prayer API returned ${response.status}`);
  const result = (await response.json()) as ApiResponse;
  if (result.code !== 200 || !result.data?.timings) {
    throw new Error('Prayer API response did not contain timings');
  }

  const dateKey = dateKeyFromParts(parts);
  return PRAYER_ORDER.map((name) => {
    const raw = result.data?.timings?.[API_PRAYER_KEYS[name]] ?? '';
    const match = raw.match(/(\d{1,2}):(\d{2})/);
    if (!match) throw new Error(`Missing ${API_PRAYER_KEYS[name]} time`);
    const timestamp = timestampInTimeZone(parts, Number(match[1]), Number(match[2]), timeZone);
    return {
      name,
      arabicName: PRAYER_NAMES[name],
      time: formatTimeInTimeZone(timestamp, timeZone),
      timestamp,
      dateKey,
    };
  });
}

const PRAYER_CACHE_INDEX_KEY = 'waqti:prayer-cache-index:v1'

export function prayerCacheKey(signature: string): string {
  return `waqti:prayer-cache:v1:${encodeURIComponent(signature)}`;
}

export function readCachedPrayerDay(signature: string, dateKey: string): PrayerTime[] | null {
  try {
    const raw = window.localStorage.getItem(prayerCacheKey(signature));
    if (!raw) return null;
    const days = JSON.parse(raw) as Record<string, PrayerTime[]>;
    const prayers = days[dateKey];
    if (!Array.isArray(prayers) || prayers.length !== PRAYER_ORDER.length) return null;
    if (prayers.some((prayer) => !PRAYER_ORDER.includes(prayer.name) || !Number.isFinite(prayer.timestamp))) return null;
    return prayers;
  } catch {
    return null;
  }
}

export function cachePrayerDay(signature: string, prayers: PrayerTime[]) {
  if (prayers.length !== PRAYER_ORDER.length) return;
  try {
    const key = prayerCacheKey(signature);
    const existing = JSON.parse(window.localStorage.getItem(key) ?? '{}') as Record<string, PrayerTime[]>;
    const days = { ...existing, [prayers[0].dateKey]: prayers };
    const newestFirst = Object.keys(days).sort((left, right) => right.localeCompare(left));
    for (const oldKey of newestFirst.slice(8)) delete days[oldKey];
    window.localStorage.setItem(key, JSON.stringify(days));

    let previousSignatures: string[] = [];
    try {
      const stored = window.localStorage.getItem(PRAYER_CACHE_INDEX_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) previousSignatures = parsed.filter((item): item is string => typeof item === 'string');
      } else {
        const oldKeys: string[] = [];
        for (let index = 0; index < window.localStorage.length; index += 1) {
          const oldKey = window.localStorage.key(index);
          if (oldKey?.startsWith('waqti:prayer-cache:v1:')) oldKeys.push(oldKey);
        }
        previousSignatures = oldKeys.reverse().slice(0, 2).flatMap((oldKey) => {
          try { return [decodeURIComponent(oldKey.slice('waqti:prayer-cache:v1:'.length))]; }
          catch { return []; }
        });
      }
    } catch {
      previousSignatures = [];
    }

    const recent = [signature, ...previousSignatures.filter((item) => item !== signature)].slice(0, 3);
    window.localStorage.setItem(PRAYER_CACHE_INDEX_KEY, JSON.stringify(recent));
    const retainedKeys = new Set(recent.map(prayerCacheKey));
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const oldKey = window.localStorage.key(index);
      if (oldKey?.startsWith('waqti:prayer-cache:v1:') && !retainedKeys.has(oldKey)) window.localStorage.removeItem(oldKey);
    }
  } catch {
    // Prayer calculation remains available locally if storage is unavailable.
  }
}
