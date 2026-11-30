import type { PrayerName, PrayerTime } from '../types/prayer';
import { PRAYER_NAMES, PRAYER_ORDER } from '../types/prayer';
import type { DateParts } from './time';
import { dateKeyFromParts, formatTimeInTimeZone } from './time';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface CalculationMethod {
  id: number;
  name: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutes?: number;
  adjustments?: Partial<Record<PrayerName, number>>;
}

// Asr is calculated with the standard (Shafi'i) shadow factor of 1.
export const ASR_SHADOW_FACTOR = 1;

export const CALCULATION_METHODS: CalculationMethod[] = [
  { id: 0, name: 'رابطة العالم الإسلامي', fajrAngle: 18, ishaAngle: 17 },
  { id: 1, name: 'جامعة أم القرى', fajrAngle: 18.5, ishaMinutes: 90 },
  { id: 2, name: 'الهيئة المصرية العامة للمساحة', fajrAngle: 19.5, ishaAngle: 17.5 },
  { id: 3, name: 'مؤسسة المساجد بمكة المكرمة', fajrAngle: 18.5, ishaMinutes: 90 },
  { id: 4, name: 'جامعة العلوم الإسلامية بكراتشي', fajrAngle: 18, ishaAngle: 18 },
  { id: 5, name: 'دبي', fajrAngle: 18.2, ishaAngle: 18.2 },
  { id: 6, name: 'قطر', fajrAngle: 18, ishaMinutes: 90 },
  { id: 7, name: 'الكويت', fajrAngle: 18, ishaAngle: 17.5 },
  {
    id: 8,
    name: 'تركيا (ديانت)',
    fajrAngle: 18,
    ishaAngle: 17,
    adjustments: { dhuhr: 5, asr: 4, maghrib: 7 },
  },
  { id: 9, name: 'سنغافورة', fajrAngle: 20, ishaAngle: 18 },
  { id: 10, name: 'المغرب', fajrAngle: 19, ishaAngle: 17 },
  { id: 11, name: 'تونس', fajrAngle: 18, ishaAngle: 18 },
  { id: 12, name: 'الجزائر', fajrAngle: 18, ishaAngle: 17 },
  {
    id: 13,
    name: 'الأردن',
    fajrAngle: 18,
    ishaAngle: 18,
    adjustments: { maghrib: 5 },
  },
  { id: 14, name: 'إندونيسيا', fajrAngle: 20, ishaAngle: 18 },
  { id: 15, name: 'ماليزيا', fajrAngle: 20, ishaAngle: 18 },
  {
    id: 16,
    name: 'الهيئة العامة للأوقاف والإرشاد (اليمن)',
    fajrAngle: 18,
    ishaAngle: 16,
    adjustments: { dhuhr: 10, maghrib: 9 },
  },
];

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const DAY_MS = 24 * 60 * 60 * 1000;
const JULIAN_UNIX_EPOCH = 2440587.5;

export function getCalculationMethod(id: number): CalculationMethod {
  return (
    CALCULATION_METHODS.find((method) => method.id === id) ??
    CALCULATION_METHODS[2]
  );
}

function mod360(value: number): number {
  return ((value % 360) + 360) % 360;
}

function sinDeg(value: number): number {
  return Math.sin(value * D2R);
}

function cosDeg(value: number): number {
  return Math.cos(value * D2R);
}

function normalizeSignedDegrees(value: number): number {
  return mod360(value + 180) - 180;
}

function julianDayAtMidnightUtc(parts: DateParts): number {
  let { year, month } = parts;
  const { day } = parts;
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const century = Math.floor(year / 100);
  const correction = 2 - century + Math.floor(century / 4);
  return (
    Math.floor(365.25 * (year + 4716)) +
    Math.floor(30.6001 * (month + 1)) +
    day +
    correction -
    1524.5
  );
}

interface SolarPosition {
  declination: number;
  equationOfTime: number;
}

function getSolarPosition(julianDay: number): SolarPosition {
  const t = (julianDay - 2451545.0) / 36525.0;

  const meanLongitude = mod360(
    280.46646 + t * (36000.76983 + t * 0.0003032),
  );
  const meanAnomaly =
    357.52911 + t * (35999.05029 - 0.0001537 * t);
  const equationOfCenter =
    sinDeg(meanAnomaly) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    sinDeg(2 * meanAnomaly) * (0.019993 - 0.000101 * t) +
    sinDeg(3 * meanAnomaly) * 0.000289;

  const trueLongitude = meanLongitude + equationOfCenter;
  const omega = 125.04 - 1934.136 * t;
  const apparentLongitude =
    trueLongitude - 0.00569 - 0.00478 * sinDeg(omega);

  const meanObliquity = 23.439291 - 0.0130042 * t;
  const obliquity = meanObliquity + 0.00256 * cosDeg(omega);

  const declination =
    Math.asin(sinDeg(obliquity) * sinDeg(apparentLongitude)) * R2D;

  const rightAscension =
    Math.atan2(
      cosDeg(obliquity) * sinDeg(apparentLongitude),
      cosDeg(apparentLongitude),
    ) * R2D;

  const equationOfTime =
    4 * normalizeSignedDegrees(meanLongitude - rightAscension);

  return { declination, equationOfTime };
}

function hourAngleForAltitude(
  altitude: number,
  latitude: number,
  declination: number,
): number | null {
  const denominator = cosDeg(latitude) * cosDeg(declination);
  if (Math.abs(denominator) < 1e-9) return null;

  const cosHourAngle =
    (sinDeg(altitude) - sinDeg(latitude) * sinDeg(declination)) / denominator;

  if (cosHourAngle < -1 || cosHourAngle > 1) return null;

  return Math.acos(cosHourAngle) * R2D / 15;
}

function asrAltitude(latitude: number, declination: number): number {
  const shadowRatio =
    ASR_SHADOW_FACTOR + Math.tan(Math.abs(latitude - declination) * D2R);
  return Math.atan(1 / shadowRatio) * R2D;
}

interface PrayerHours {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

function computePrayerHours(
  parts: DateParts,
  coords: Coordinates,
  method: CalculationMethod,
): PrayerHours {
  const { latitude, longitude } = coords;

  // Evaluate solar coordinates near the local solar noon of the requested date.
  const julianDay =
    julianDayAtMidnightUtc(parts) - longitude / (15 * 24);
  const { declination, equationOfTime } = getSolarPosition(julianDay);

  const solarNoon = 12 - longitude / 15 - equationOfTime / 60;

  const sunriseAngle = hourAngleForAltitude(
    -0.833,
    latitude,
    declination,
  );
  const fajrAngle = hourAngleForAltitude(
    -method.fajrAngle,
    latitude,
    declination,
  );
  const asrAngle = hourAngleForAltitude(
    asrAltitude(latitude, declination),
    latitude,
    declination,
  );
  const ishaAngle = method.ishaAngle
    ? hourAngleForAltitude(-method.ishaAngle, latitude, declination)
    : null;

  // High-latitude fallbacks. None of the built-in cities need these, but they
  // keep the calculation defined and use the angle-based night portion rule.
  const halfDay = sunriseAngle ?? 6;
  const sunriseHour = solarNoon - halfDay;
  const sunsetHour = solarNoon + halfDay;
  const nightHours = 24 - 2 * halfDay;

  const fajrPortion = (nightHours * method.fajrAngle) / 60;
  const fajr =
    fajrAngle !== null
      ? Math.max(solarNoon - fajrAngle, sunriseHour - fajrPortion)
      : sunriseHour - fajrPortion;

  const dhuhr = solarNoon + 1 / 60;
  const asr = solarNoon + (asrAngle ?? 3);
  const maghrib = sunsetHour + 1 / 60;

  let isha: number;
  if (method.ishaMinutes) {
    isha = maghrib + method.ishaMinutes / 60;
  } else if (method.ishaAngle !== undefined) {
    const ishaPortion = (nightHours * method.ishaAngle) / 60;
    isha =
      ishaAngle !== null
        ? Math.min(solarNoon + ishaAngle, sunsetHour + ishaPortion)
        : sunsetHour + ishaPortion;
  } else {
    isha = sunsetHour + nightHours / 7;
  }

  const minutes = (name: PrayerName) => (method.adjustments?.[name] ?? 0) / 60;

  return {
    fajr: fajr + minutes('fajr'),
    dhuhr: dhuhr + minutes('dhuhr'),
    asr: asr + minutes('asr'),
    maghrib: maghrib + minutes('maghrib'),
    isha: isha + minutes('isha'),
  };
}

function timestampForHours(
  julianDayMidnight: number,
  utcHours: number,
): number {
  const dayStartMs =
    (julianDayMidnight - JULIAN_UNIX_EPOCH) * DAY_MS;
  const raw = dayStartMs + utcHours * 60 * 60 * 1000;
  // Prayer times are conventionally reported to the minute.
  return Math.round(raw / 60000) * 60000;
}

export function getPrayerTimesForDate(
  parts: DateParts,
  coords: Coordinates,
  methodId: number,
  timeZone: string,
): PrayerTime[] {
  const method = getCalculationMethod(methodId);
  const hours = computePrayerHours(parts, coords, method);
  const julianDay = julianDayAtMidnightUtc(parts);
  const dateKey = dateKeyFromParts(parts);

  const hourByPrayer: Record<PrayerName, number> = {
    fajr: hours.fajr,
    dhuhr: hours.dhuhr,
    asr: hours.asr,
    maghrib: hours.maghrib,
    isha: hours.isha,
  };

  return PRAYER_ORDER.map((name) => {
    const timestamp = timestampForHours(julianDay, hourByPrayer[name]);
    return {
      name,
      arabicName: PRAYER_NAMES[name],
      time: formatTimeInTimeZone(timestamp, timeZone),
      timestamp,
      dateKey,
    };
  });
}

export function getPrayerDay(
  parts: DateParts,
  coords: Coordinates,
  methodId: number,
  timeZone: string,
): { dateKey: string; times: PrayerTime[] } {
  return {
    dateKey: dateKeyFromParts(parts),
    times: getPrayerTimesForDate(parts, coords, methodId, timeZone),
  };
}
