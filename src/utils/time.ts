export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(0);
    return true;
  } catch {
    return false;
  }
}

function formatParts(
  ts: number,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormatPart[] {
  try {
    return new Intl.DateTimeFormat('en-US', {
      ...options,
      timeZone: isValidTimeZone(timeZone) ? timeZone : undefined,
    }).formatToParts(new Date(ts));
  } catch {
    return new Intl.DateTimeFormat('en-US', options).formatToParts(new Date(ts));
  }
}

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string {
  return parts.find((part) => part.type === type)?.value ?? '';
}

export function getDatePartsInTimeZone(
  ts: number,
  timeZone: string,
): DateParts {
  const parts = formatParts(ts, timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return {
    year: Number(partValue(parts, 'year')),
    month: Number(partValue(parts, 'month')),
    day: Number(partValue(parts, 'day')),
  };
}

export function dateKeyFromParts(parts: DateParts): string {
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(
    parts.day,
  ).padStart(2, '0')}`;
}

export function parseDateKey(key: string): DateParts {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day };
}

export function getDateKeyInTimeZone(ts: number, timeZone: string): string {
  return dateKeyFromParts(getDatePartsInTimeZone(ts, timeZone));
}

export function addDaysToParts(parts: DateParts, days: number): DateParts {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  date.setUTCDate(date.getUTCDate() + days);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

export function formatClockTime(
  ts: number,
  timeZone: string,
  withSeconds = false,
): string {
  const parts = formatParts(ts, timeZone, {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
    hourCycle: 'h23',
    numberingSystem: 'latn',
  });
  const rawHour = Number(partValue(parts, 'hour'));
  const hour24 = rawHour === 24 ? 0 : rawHour;
  const minute = partValue(parts, 'minute');
  const second = partValue(parts, 'second');
  const period = hour24 < 12 ? 'ص' : 'م';
  const hour12 = hour24 % 12 || 12;
  const time = `${hour12}:${minute}${withSeconds ? `:${second}` : ''}`;
  return `${time} ${period}`;
}

export function formatTimeInTimeZone(ts: number, timeZone: string): string {
  return formatClockTime(ts, timeZone);
}

export function formatGregorianDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ar', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      calendar: 'gregory',
      numberingSystem: 'latn',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function formatHijriDate(ts: number): string {
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    numberingSystem: 'latn',
  };
  try {
    return new Intl.DateTimeFormat('ar', {
      ...options,
      calendar: 'islamic-umalqura',
    }).format(new Date(ts));
  } catch {
    try {
      return new Intl.DateTimeFormat('ar', {
        ...options,
        calendar: 'islamic',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  }
}

export function formatDateLabel(ts: number, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('ar', {
      timeZone: isValidTimeZone(timeZone) ? timeZone : undefined,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      calendar: 'gregory',
      numberingSystem: 'latn',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

function arabicUnit(
  value: number,
  one: string,
  two: string,
  few: string,
  many: string,
): string {
  if (value === 1) return one;
  if (value === 2) return two;
  if (value >= 3 && value <= 10) return `${value} ${few}`;
  return `${value} ${many}`;
}

function formatDurationParts(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    const hourText = arabicUnit(hours, 'ساعة', 'ساعتان', 'ساعات', 'ساعة');
    if (minutes === 0) return hourText;
    return `${hourText} و${arabicUnit(
      minutes,
      'دقيقة',
      'دقيقتان',
      'دقائق',
      'دقيقة',
    )}`;
  }

  if (minutes > 0) {
    const minuteText = arabicUnit(
      minutes,
      'دقيقة',
      'دقيقتان',
      'دقائق',
      'دقيقة',
    );
    if (seconds === 0) return minuteText;
    return `${minuteText} و${arabicUnit(
      seconds,
      'ثانية',
      'ثانيتان',
      'ثوانٍ',
      'ثانية',
    )}`;
  }

  return arabicUnit(seconds, 'ثانية', 'ثانيتان', 'ثوانٍ', 'ثانية');
}

export function formatRemainingTime(
  ms: number,
  prefix = 'متبقي ',
): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  if (totalSeconds <= 0) return 'الآن';
  return `${prefix}${formatDurationParts(totalSeconds)}`;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  if (totalSeconds <= 0) return '0';
  return formatDurationParts(totalSeconds);
}
