import type { TeamMemberConfig } from './config/team';

export interface TokyoTimeInfo {
  timeString: string;
  dateStringJa: string;
  dateStringEn: string;
  nextSunriseString: string;
  minutesUntilSunrise: number;
  phase: 'night' | 'dawn' | 'day';
  jstHourDecimal: number;
}

export interface MemberSunStatus {
  id: string;
  localTimeString: string;
  localHourDecimal: number;
  isWithinWorkingHours: boolean;
  statusKey: 'active' | 'after_hours';
}

const TOKYO_LAT_RAD = (35.6762 * Math.PI) / 180;
const TOKYO_LON_DEG = 139.6503;

function getTimezoneParts(date: Date, timeZone: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
} {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    weekday: 'short',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const hourRaw = Number(map.hour ?? 0);
  return {
    year: Number(map.year ?? 2026),
    month: Number(map.month ?? 1),
    day: Number(map.day ?? 1),
    hour: hourRaw === 24 ? 0 : hourRaw,
    minute: Number(map.minute ?? 0),
    weekday: weekdayMap[map.weekday ?? 'Mon'] ?? 1,
  };
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000);
}

/**
 * Computes approximate sunrise time in JST (decimal hours 0..24) for Tokyo.
 * Uses NOAA solar declination & equation-of-time approximation (accurate within ~2 min).
 */
export function computeTokyoSunriseHour(year: number, month: number, day: number): number {
  const n = dayOfYear(year, month, day);
  const gamma = ((2 * Math.PI) / 365) * (n - 1);
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const zenithRad = (90.833 * Math.PI) / 180;
  const cosHa =
    Math.cos(zenithRad) / (Math.cos(TOKYO_LAT_RAD) * Math.cos(decl)) -
    Math.tan(TOKYO_LAT_RAD) * Math.tan(decl);
  const clampedCosHa = Math.max(-1, Math.min(1, cosHa));
  const haDeg = (Math.acos(clampedCosHa) * 180) / Math.PI;

  // Sunrise in UTC minutes
  const sunriseUtcMinutes = 720 - 4 * (TOKYO_LON_DEG + haDeg) - eqTime;
  const sunriseJstMinutes = sunriseUtcMinutes + 9 * 60;
  const normalizedMinutes = ((sunriseJstMinutes % 1440) + 1440) % 1440;
  return normalizedMinutes / 60;
}

export function formatHourDecimal(hourDecimal: number): string {
  const totalMinutes = Math.round(((hourDecimal % 24) + 24) % 24 * 60) % 1440;
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getTokyoTimeInfo(now: Date = new Date()): TokyoTimeInfo {
  const parts = getTimezoneParts(now, 'Asia/Tokyo');
  const jstHourDecimal = parts.hour + parts.minute / 60;
  const todaySunrise = computeTokyoSunriseHour(parts.year, parts.month, parts.day);

  let nextSunriseHour = todaySunrise;
  let minutesUntilSunrise = Math.round((todaySunrise - jstHourDecimal) * 60);

  if (minutesUntilSunrise <= 0) {
    const tomorrow = new Date(now.getTime() + 86_400_000);
    const tParts = getTimezoneParts(tomorrow, 'Asia/Tokyo');
    nextSunriseHour = computeTokyoSunriseHour(tParts.year, tParts.month, tParts.day);
    minutesUntilSunrise = Math.round((24 - jstHourDecimal + nextSunriseHour) * 60);
  }

  let phase: 'night' | 'dawn' | 'day' = 'night';
  if (jstHourDecimal >= todaySunrise - 0.75 && jstHourDecimal < todaySunrise + 1.25) {
    phase = 'dawn';
  } else if (jstHourDecimal >= todaySunrise + 1.25 && jstHourDecimal < 17.5) {
    phase = 'day';
  }

  const timeString = `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')} JST`;
  const weekdaysJa = ['日', '月', '火', '水', '木', '金', '土'];
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dateStringJa = `${parts.month}月${parts.day}日（${weekdaysJa[parts.weekday]}）`;
  const dateStringEn = `${weekdaysEn[parts.weekday]}, ${parts.month}/${parts.day}`;

  return {
    timeString,
    dateStringJa,
    dateStringEn,
    nextSunriseString: `${formatHourDecimal(nextSunriseHour)} JST`,
    minutesUntilSunrise,
    phase,
    jstHourDecimal,
  };
}

export function getTeamSunStatus(
  now: Date,
  members: TeamMemberConfig[]
): {
  memberStatuses: MemberSunStatus[];
  sunHorizonRatio: number;
} {
  const memberStatuses: MemberSunStatus[] = members.map((m) => {
    const p = getTimezoneParts(now, m.ianaTimezone);
    const localHourDecimal = p.hour + p.minute / 60;
    const isWeekday = p.weekday >= 1 && p.weekday <= 5;
    const isWithinWorkingHours =
      isWeekday && localHourDecimal >= m.workStartHour && localHourDecimal < m.workEndHour;

    return {
      id: m.id,
      localTimeString: `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')} ${m.timezoneLabel}`,
      localHourDecimal,
      isWithinWorkingHours,
      statusKey: isWithinWorkingHours ? 'active' : 'after_hours',
    };
  });

  // Sun travels westward across the horizon: Tokyo (0.18) -> Berlin (0.52) -> Austin (0.84)
  // At 12:00 UTC, sun is over Berlin (~0.52); at 03:00 UTC, over Tokyo (~0.18); at 18:00 UTC, over Austin (~0.84)
  const utcHour = now.getUTCHours() + now.getUTCMinutes() / 60;
  // Map UTC solar noon longitude: noon UTC = 0 deg lon; noon Tokyo (139.65E) = ~02:41 UTC; noon Austin (97.7W) = ~18:30 UTC
  const wrapped = ((utcHour - 2.7 + 24) % 24) / 24; // 0 at Tokyo solar noon, ~0.39 at Berlin noon, ~0.66 at Austin noon
  const sunHorizonRatio = Math.max(0.06, Math.min(0.94, 0.14 + wrapped * 0.78));

  return { memberStatuses, sunHorizonRatio };
}
