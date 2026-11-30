export interface City {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface Country {
  name: string;
  code: string;
  cities: City[];
}

function city(
  name: string,
  latitude: number,
  longitude: number,
  timezone: string,
): City {
  return { name, latitude, longitude, timezone };
}

export const COUNTRIES: Country[] = [
  {
    name: 'اليمن',
    code: 'YE',
    cities: [
      city('صنعاء', 15.3694, 44.191, 'Asia/Aden'),
      city('عدن', 12.7855, 45.0187, 'Asia/Aden'),
      city('تعز', 13.5795, 44.0209, 'Asia/Aden'),
      city('الحديدة', 14.7978, 42.9545, 'Asia/Aden'),
      city('إب', 13.9666, 44.1836, 'Asia/Aden'),
      city('ذمار', 14.5429, 44.405, 'Asia/Aden'),
      city('مارب', 15.4622, 45.3258, 'Asia/Aden'),
      city('المكلا', 14.53, 49.13, 'Asia/Aden'),
      city('سيئون', 15.9666, 48.7881, 'Asia/Aden'),
    ],
  },
  {
    name: 'السعودية',
    code: 'SA',
    cities: [
      city('الرياض', 24.7136, 46.6753, 'Asia/Riyadh'),
      city('جدة', 21.4858, 39.1925, 'Asia/Riyadh'),
      city('مكة المكرمة', 21.3891, 39.8579, 'Asia/Riyadh'),
      city('المدينة المنورة', 24.5247, 39.5692, 'Asia/Riyadh'),
      city('الدمام', 26.4207, 50.0888, 'Asia/Riyadh'),
      city('أبها', 18.2164, 42.5053, 'Asia/Riyadh'),
    ],
  },
  {
    name: 'مصر',
    code: 'EG',
    cities: [
      city('القاهرة', 30.0444, 31.2357, 'Africa/Cairo'),
      city('الإسكندرية', 31.2001, 29.9187, 'Africa/Cairo'),
      city('الجيزة', 30.0131, 31.2089, 'Africa/Cairo'),
      city('الأقصر', 25.6872, 32.6396, 'Africa/Cairo'),
      city('أسوان', 24.0889, 32.8998, 'Africa/Cairo'),
      city('المنصورة', 31.0409, 31.3785, 'Africa/Cairo'),
    ],
  },
  {
    name: 'الإمارات',
    code: 'AE',
    cities: [
      city('أبو ظبي', 24.4539, 54.3773, 'Asia/Dubai'),
      city('دبي', 25.2048, 55.2708, 'Asia/Dubai'),
      city('الشارقة', 25.3463, 55.4209, 'Asia/Dubai'),
      city('العين', 24.2075, 55.7447, 'Asia/Dubai'),
    ],
  },
  {
    name: 'الأردن',
    code: 'JO',
    cities: [
      city('عمّان', 31.9539, 35.9106, 'Asia/Amman'),
      city('الزرقاء', 32.0727, 36.0878, 'Asia/Amman'),
      city('إربد', 32.5556, 35.85, 'Asia/Amman'),
      city('العقبة', 29.5326, 35.0067, 'Asia/Amman'),
    ],
  },
  {
    name: 'فلسطين',
    code: 'PS',
    cities: [
      city('القدس', 31.7683, 35.2137, 'Asia/Hebron'),
      city('غزة', 31.5017, 34.4668, 'Asia/Gaza'),
      city('رام الله', 31.9038, 35.2034, 'Asia/Hebron'),
      city('نابلس', 32.2211, 35.2544, 'Asia/Hebron'),
    ],
  },
  {
    name: 'لبنان',
    code: 'LB',
    cities: [
      city('بيروت', 33.8938, 35.5018, 'Asia/Beirut'),
      city('طرابلس', 34.4333, 35.8333, 'Asia/Beirut'),
      city('صيدا', 33.56, 35.3742, 'Asia/Beirut'),
    ],
  },
  {
    name: 'سوريا',
    code: 'SY',
    cities: [
      city('دمشق', 33.5138, 36.2765, 'Asia/Damascus'),
      city('حلب', 36.2021, 37.1343, 'Asia/Damascus'),
      city('حمص', 34.7308, 36.7093, 'Asia/Damascus'),
    ],
  },
  {
    name: 'العراق',
    code: 'IQ',
    cities: [
      city('بغداد', 33.3128, 44.3615, 'Asia/Baghdad'),
      city('البصرة', 30.5081, 47.7835, 'Asia/Baghdad'),
      city('الموصل', 36.3403, 43.1301, 'Asia/Baghdad'),
      city('أربيل', 36.1911, 44.0092, 'Asia/Baghdad'),
    ],
  },
  {
    name: 'الكويت',
    code: 'KW',
    cities: [
      city('مدينة الكويت', 29.3759, 47.9774, 'Asia/Kuwait'),
      city('الأحمدي', 29.0769, 48.0838, 'Asia/Kuwait'),
    ],
  },
  {
    name: 'قطر',
    code: 'QA',
    cities: [
      city('الدوحة', 25.2854, 51.531, 'Asia/Qatar'),
      city('الريان', 25.2919, 51.4244, 'Asia/Qatar'),
    ],
  },
  {
    name: 'البحرين',
    code: 'BH',
    cities: [
      city('المنامة', 26.2285, 50.586, 'Asia/Bahrain'),
      city('المحرق', 26.2572, 50.6119, 'Asia/Bahrain'),
    ],
  },
  {
    name: 'عُمان',
    code: 'OM',
    cities: [
      city('مسقط', 23.588, 58.3829, 'Asia/Muscat'),
      city('صلالة', 17.0151, 54.0924, 'Asia/Muscat'),
    ],
  },
  {
    name: 'الجزائر',
    code: 'DZ',
    cities: [
      city('الجزائر العاصمة', 36.7538, 3.0588, 'Africa/Algiers'),
      city('وهران', 35.6971, -0.6308, 'Africa/Algiers'),
      city('قسنطينة', 36.365, 6.6147, 'Africa/Algiers'),
    ],
  },
  {
    name: 'المغرب',
    code: 'MA',
    cities: [
      city('الرباط', 34.0209, -6.8416, 'Africa/Casablanca'),
      city('الدار البيضاء', 33.5731, -7.5898, 'Africa/Casablanca'),
      city('فاس', 34.0181, -5.0078, 'Africa/Casablanca'),
      city('مراكش', 31.6295, -7.9811, 'Africa/Casablanca'),
    ],
  },
  {
    name: 'تونس',
    code: 'TN',
    cities: [
      city('تونس العاصمة', 36.8065, 10.1815, 'Africa/Tunis'),
      city('صفاقس', 34.7406, 10.7603, 'Africa/Tunis'),
      city('سوسة', 35.8258, 10.6084, 'Africa/Tunis'),
    ],
  },
  {
    name: 'ليبيا',
    code: 'LY',
    cities: [
      city('طرابلس', 32.8872, 13.1913, 'Africa/Tripoli'),
      city('بنغازي', 32.1167, 20.0667, 'Africa/Tripoli'),
      city('مصراتة', 32.3754, 15.0925, 'Africa/Tripoli'),
    ],
  },
  {
    name: 'السودان',
    code: 'SD',
    cities: [
      city('الخرطوم', 15.5007, 32.5599, 'Africa/Khartoum'),
      city('أم درمان', 15.6445, 32.4777, 'Africa/Khartoum'),
    ],
  },
  {
    name: 'تركيا',
    code: 'TR',
    cities: [
      city('إسطنبول', 41.0082, 28.9784, 'Europe/Istanbul'),
      city('أنقرة', 39.9334, 32.8597, 'Europe/Istanbul'),
      city('إزمير', 38.4237, 27.1428, 'Europe/Istanbul'),
    ],
  },
  {
    name: 'باكستان',
    code: 'PK',
    cities: [
      city('كراتشي', 24.8607, 67.0011, 'Asia/Karachi'),
      city('لاهور', 31.5204, 74.3587, 'Asia/Karachi'),
      city('إسلام آباد', 33.6844, 73.0479, 'Asia/Karachi'),
    ],
  },
  {
    name: 'الهند',
    code: 'IN',
    cities: [
      city('نيودلهي', 28.6139, 77.209, 'Asia/Kolkata'),
      city('مومباي', 19.076, 72.8777, 'Asia/Kolkata'),
      city('حيدر آباد', 17.385, 78.4867, 'Asia/Kolkata'),
      city('لكناو', 26.8467, 80.9462, 'Asia/Kolkata'),
    ],
  },
  {
    name: 'إندونيسيا',
    code: 'ID',
    cities: [
      city('جاكرتا', -6.2088, 106.8456, 'Asia/Jakarta'),
      city('سورابايا', -7.2575, 112.7521, 'Asia/Jakarta'),
      city('باندا آتشيه', 5.5483, 95.3238, 'Asia/Jakarta'),
    ],
  },
  {
    name: 'ماليزيا',
    code: 'MY',
    cities: [
      city('كوالالمبور', 3.139, 101.6869, 'Asia/Kuala_Lumpur'),
      city('جورج تاون', 5.4141, 100.3288, 'Asia/Kuala_Lumpur'),
    ],
  },
];

const EARTH_RADIUS_KM = 6371;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

export function distanceInKm(
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number,
): number {
  const dLat = toRadians(bLat - aLat);
  const dLon = toRadians(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(aLat)) *
      Math.cos(toRadians(bLat)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export interface NearestCityResult {
  country: string;
  city: string;
  timezone: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
}

export function findNearestCity(
  latitude: number,
  longitude: number,
): NearestCityResult | null {
  let best: NearestCityResult | null = null;
  for (const country of COUNTRIES) {
    for (const entry of country.cities) {
      const distance = distanceInKm(
        latitude,
        longitude,
        entry.latitude,
        entry.longitude,
      );
      if (!best || distance < best.distanceKm) {
        best = {
          country: country.name,
          city: entry.name,
          timezone: entry.timezone,
          latitude: entry.latitude,
          longitude: entry.longitude,
          distanceKm: distance,
        };
      }
    }
  }
  return best;
}

export function findCountryByTimeZone(timezone: string): string | null {
  for (const country of COUNTRIES) {
    if (country.cities.some((entry) => entry.timezone === timezone)) {
      return country.name;
    }
  }
  return null;
}

export function findCountry(name: string): Country | null {
  return COUNTRIES.find((country) => country.name === name) ?? null;
}
