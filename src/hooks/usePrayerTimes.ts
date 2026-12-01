import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PrayerSettings, PrayerTime } from '../types/prayer';
import { findCountry, findCountryByTimeZone, findNearestCity } from '../data/cities';
import { getPrayerTimesForDate } from '../utils/prayer';
import {
  cachePrayerDay,
  fetchPrayerDayFromCity,
  readCachedPrayerDay,
} from '../services/prayerApi';
import {
  addDaysToParts,
  dateKeyFromParts,
  formatDateLabel,
  getBrowserTimeZone,
  getDateKeyInTimeZone,
  parseDateKey,
} from '../utils/time';

export interface PrayerAlert {
  type: 'upcoming' | 'started';
  prayer: PrayerTime;
}

export interface UsePrayerTimesResult {
  times: PrayerTime[];
  nextPrayer: PrayerTime | null;
  remainingMs: number;
  timeZone: string;
  dateLabel: string;
  locating: boolean;
  locationError: string | null;
  refreshingTimes: boolean;
  scheduleSource: 'online' | 'cache' | 'local';
  refreshError: boolean;
  onlineCityAvailable: boolean;
  retryOnlineUpdate: () => void;
  locate: () => Promise<void>;
}

const STARTED_GRACE_MS = 5 * 60 * 1000;
const NEAREST_CITY_LIMIT_KM = 120;

function geolocationErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? Number((error as { code: unknown }).code)
      : 0;

  if (code === 1) {
    return 'تم رفض إذن الموقع يمكنك اختيار الدولة والمدينة يدويا';
  }
  if (code === 2) {
    return 'تعذر تحديد الموقع حاليا تحقق من خدمة الموقع أو اختر المدينة يدويا';
  }
  if (code === 3) {
    return 'استغرق تحديد الموقع وقتا طويلا حاول مرة أخرى أو اختر المدينة يدويا';
  }
  return 'تعذر تحديد موقعك يمكنك اختيار الدولة والمدينة يدويا';
}

export function usePrayerTimes(
  settings: PrayerSettings,
  onRefreshSettings: (patch: Partial<PrayerSettings>) => void,
  onAlert: (alert: PrayerAlert) => void,
  online: boolean,
): UsePrayerTimesResult {
  const fallbackTimeZone = useMemo(() => getBrowserTimeZone(), []);
  const timeZone = settings.timezone || fallbackTimeZone;
  const hasCoords =
    settings.latitude !== null && settings.longitude !== null;

  const [now, setNow] = useState<number>(() => Date.now());
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = getDateKeyInTimeZone(now, timeZone);

  const localSchedule = useMemo(() => {
    if (!hasCoords || settings.latitude === null || settings.longitude === null) {
      return { today: [], tomorrow: [] } as {
        today: PrayerTime[];
        tomorrow: PrayerTime[];
      };
    }

    const coords = {
      latitude: settings.latitude,
      longitude: settings.longitude,
    };
    const parts = parseDateKey(todayKey);
    const tomorrowParts = addDaysToParts(parts, 1);

    return {
      today: getPrayerTimesForDate(parts, coords, settings.method, timeZone),
      tomorrow: getPrayerTimesForDate(
        tomorrowParts,
        coords,
        settings.method,
        timeZone,
      ),
    };
  }, [
    hasCoords,
    settings.latitude,
    settings.longitude,
    settings.method,
    timeZone,
    todayKey,
  ]);

  const apiCoordinates = useMemo(() => {
    // Prefer the coordinates the user explicitly granted for best accuracy.
    if (settings.locationSource === 'auto' && hasCoords && settings.latitude !== null && settings.longitude !== null) {
      return { latitude: settings.latitude, longitude: settings.longitude };
    }
    if (settings.city && settings.city !== 'موقعك الحالي') {
      const country = findCountry(settings.country);
      const city = country?.cities.find((entry) => entry.name === settings.city);
      if (city) return { latitude: city.latitude, longitude: city.longitude };
    }
    return null;
  }, [settings.city, settings.country, settings.locationSource, hasCoords, settings.latitude, settings.longitude]);
  const scheduleSignature = `${apiCoordinates?.latitude ?? settings.latitude ?? ''}:${apiCoordinates?.longitude ?? settings.longitude ?? ''}:${settings.method}:${timeZone}`;
  const cachedSchedule = useMemo(() => {
    if (!apiCoordinates || !hasCoords) return null;
    return {
      today: readCachedPrayerDay(scheduleSignature, todayKey),
      tomorrow: readCachedPrayerDay(
        scheduleSignature,
        dateKeyFromParts(addDaysToParts(parseDateKey(todayKey), 1)),
      ),
    };
  }, [apiCoordinates, hasCoords, scheduleSignature, todayKey]);
  const [fetchedSchedule, setFetchedSchedule] = useState<{
    signature: string;
    todayKey: string;
    today: PrayerTime[];
    tomorrow: PrayerTime[];
  } | null>(null);
  const [lastRefreshRequestKey, setLastRefreshRequestKey] = useState('');
  const [startedRefreshRequestKey, setStartedRefreshRequestKey] = useState('');
  const [failedRefreshRequestKey, setFailedRefreshRequestKey] = useState('');
  const [refreshAttempt, setRefreshAttempt] = useState(0);
  const refreshEligible = online && hasCoords && apiCoordinates !== null;
  const requestKey = `${scheduleSignature}:${todayKey}:${refreshAttempt}`;
  const refreshingTimes = refreshEligible && startedRefreshRequestKey === requestKey && lastRefreshRequestKey !== requestKey;
  const refreshError = failedRefreshRequestKey === requestKey;

  const fetchedIsCurrent = fetchedSchedule?.signature === scheduleSignature &&
    fetchedSchedule.todayKey === todayKey;
  const hasCachedTimes = Boolean(cachedSchedule?.today || cachedSchedule?.tomorrow);
  const scheduleSource: UsePrayerTimesResult['scheduleSource'] = fetchedIsCurrent && online
    ? 'online'
    : hasCachedTimes || fetchedIsCurrent
      ? 'cache'
      : 'local';
  const schedule = useMemo(() => {
    if (fetchedIsCurrent && fetchedSchedule) {
      return { today: fetchedSchedule.today, tomorrow: fetchedSchedule.tomorrow };
    }
    return {
      today: cachedSchedule?.today ?? localSchedule.today,
      tomorrow: cachedSchedule?.tomorrow ?? localSchedule.tomorrow,
    };
  }, [cachedSchedule, fetchedIsCurrent, fetchedSchedule, localSchedule]);

  useEffect(() => {
    if (!online || !hasCoords || !apiCoordinates) {
      return;
    }

    let current = true;
    let controller: AbortController | null = null;
    let requestTimeoutId = 0;
    const startDelayId = window.setTimeout(() => {
      if (!current) return;
      controller = new AbortController();
      const activeController = controller;
      setStartedRefreshRequestKey(requestKey);
      requestTimeoutId = window.setTimeout(() => activeController.abort(), 12000);
      const parts = parseDateKey(todayKey);
      const tomorrowParts = addDaysToParts(parts, 1);
      const coordinates = apiCoordinates;

      void Promise.all([
        fetchPrayerDayFromCity(parts, coordinates, settings.method, timeZone, activeController.signal).catch(() => null),
        fetchPrayerDayFromCity(tomorrowParts, coordinates, settings.method, timeZone, activeController.signal).catch(() => null),
      ]).then(([today, tomorrow]) => {
        if (!current) return;
        if (!today && !tomorrow) {
          setFailedRefreshRequestKey(requestKey);
          return;
        }
        setFailedRefreshRequestKey("");
        if (today) cachePrayerDay(scheduleSignature, today);
        if (tomorrow) cachePrayerDay(scheduleSignature, tomorrow);
        setFetchedSchedule({
          signature: scheduleSignature,
          todayKey,
          today: today ?? cachedSchedule?.today ?? localSchedule.today,
          tomorrow: tomorrow ?? cachedSchedule?.tomorrow ?? localSchedule.tomorrow,
        });
      }).finally(() => {
        window.clearTimeout(requestTimeoutId);
        if (current) setLastRefreshRequestKey(requestKey);
      });
    }, 1200);

    return () => {
      current = false;
      window.clearTimeout(startDelayId);
      window.clearTimeout(requestTimeoutId);
      controller?.abort();
    };
  }, [
    online,
    hasCoords,
    apiCoordinates,
    settings.locationSource,
    settings.latitude,
    settings.longitude,
    settings.method,
    timeZone,
    todayKey,
    scheduleSignature,
    requestKey,
    cachedSchedule,
    localSchedule,
    refreshAttempt,
  ]);

  const retryOnlineUpdate = useCallback(() => {
    setRefreshAttempt((attempt) => attempt + 1);
  }, []);

  const nextPrayer = useMemo(() => {
    const upcoming = [...schedule.today, ...schedule.tomorrow].find(
      (prayer) => prayer.timestamp > now,
    );
    return upcoming ?? null;
  }, [schedule, now]);

  const remainingMs = nextPrayer
    ? Math.max(0, nextPrayer.timestamp - now)
    : 0;

  const dateLabel = useMemo(() => {
    if (!hasCoords) return '';
    const parts = parseDateKey(todayKey);
    const middayUtc = Date.UTC(parts.year, parts.month - 1, parts.day, 12);
    return formatDateLabel(middayUtc, timeZone);
  }, [hasCoords, todayKey, timeZone]);

  const warnedRef = useRef<string | null>(null);
  const startedRef = useRef<string | null>(null);
  const locationSignature = `${settings.latitude ?? ''},${
    settings.longitude ?? ''
  },${settings.method},${timeZone}`;

  useEffect(() => {
    warnedRef.current = null;
    startedRef.current = null;
  }, [locationSignature]);

  useEffect(() => {
    if (!hasCoords) return;

    const allTimes = [...schedule.today, ...schedule.tomorrow];

    const justStarted = [...allTimes]
      .reverse()
      .find(
        (prayer) =>
          now >= prayer.timestamp &&
          now - prayer.timestamp < STARTED_GRACE_MS,
      );

    if (justStarted) {
      const key = `${justStarted.dateKey}:${justStarted.name}`;
      if (startedRef.current !== key) {
        startedRef.current = key;
        warnedRef.current = key;
        onAlert({ type: 'started', prayer: justStarted });
      }
    }

    if (nextPrayer) {
      const key = `${nextPrayer.dateKey}:${nextPrayer.name}`;
      const remaining = nextPrayer.timestamp - now;
      const warningMs = settings.warningMinutes * 60 * 1000;
      if (
        remaining > 0 &&
        remaining <= warningMs &&
        warnedRef.current !== key
      ) {
        warnedRef.current = key;
        onAlert({ type: 'upcoming', prayer: nextPrayer });
      }
    }
  }, [
    now,
    schedule,
    nextPrayer,
    hasCoords,
    settings.warningMinutes,
    onAlert,
  ]);

  const locate = useCallback(async () => {
    setLocating(true);
    setLocationError(null);

    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('geolocation-not-supported'));
            return;
          }
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 5 * 60 * 1000,
          });
        },
      );

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const browserTimeZone = getBrowserTimeZone();
      const nearest = findNearestCity(latitude, longitude);
      const countryFromTimeZone = findCountryByTimeZone(browserTimeZone);

      let city = 'موقعك الحالي';
      let country = countryFromTimeZone ?? '';

      if (nearest && nearest.distanceKm <= NEAREST_CITY_LIMIT_KM) {
        city = nearest.city;
        country = nearest.country;
      } else if (!country && nearest) {
        country = nearest.country;
      }

      onRefreshSettings({
        latitude,
        longitude,
        city,
        country,
        timezone: browserTimeZone,
        method: country === 'اليمن' ? 16 : settings.method === 16 ? 2 : settings.method,
        locationSource: 'auto',
      });
    } catch (error) {
      setLocationError(geolocationErrorMessage(error));
    } finally {
      setLocating(false);
    }
  }, [onRefreshSettings, settings.method]);

  return {
    times: schedule.today,
    nextPrayer,
    remainingMs,
    timeZone,
    dateLabel,
    locating,
    locationError,
    refreshingTimes,
    scheduleSource,
    refreshError,
    onlineCityAvailable: apiCoordinates !== null,
    retryOnlineUpdate,
    locate,
  };
}
