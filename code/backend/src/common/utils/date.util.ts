const DEFAULT_APP_TIMEZONE = '+07:00';
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const DATE_PREFIX_LENGTH = 10;
const PAD_TWO = 2;
const DEFAULT_OFFSET_HOURS = 7;

/**
 * Lấy chuỗi múi giờ chuẩn của ứng dụng (mặc định +07:00 - Việt Nam).
 */
export function getAppTimezone(): string {
  return process.env.DB_TIMEZONE || DEFAULT_APP_TIMEZONE;
}

/**
 * Chuyển chuỗi offset dạng '+07:00', '-05:00' hoặc 'Z' sang số phút lệch so với UTC.
 */
export function parseTimezoneOffsetMinutes(tz: string = getAppTimezone()): number {
  const trimmed = tz.trim().toUpperCase();
  if (trimmed === 'Z' || trimmed === 'UTC') {
    return 0;
  }

  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(trimmed);
  if (!match) {
    return DEFAULT_OFFSET_HOURS * MINUTES_PER_HOUR;
  }

  const sign = match[1] === '-' ? -1 : 1;
  const hours = Number.parseInt(match[2], 10);
  const minutes = Number.parseInt(match[3], 10);
  return sign * (hours * MINUTES_PER_HOUR + minutes);
}

/**
 * Định dạng một đối tượng Date sang chuỗi ngày lịch YYYY-MM-DD theo múi giờ ứng dụng (+07:00).
 * Độc lập hoàn toàn với múi giờ hệ điều hành nơi chạy Node.js.
 */
export function getLocalDateString(
  date: Date | string = new Date(),
  tz: string = getAppTimezone(),
): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  const offsetMinutes = parseTimezoneOffsetMinutes(tz);
  const shifted = new Date(parsed.getTime() + offsetMinutes * MS_PER_MINUTE);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(PAD_TWO, '0');
  const day = String(shifted.getUTCDate()).padStart(PAD_TWO, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Trả về năm, tháng (1-12) và khóa YYYY-MM của một Date theo múi giờ ứng dụng.
 */
export function getLocalYearMonth(
  date: Date | string = new Date(),
  tz: string = getAppTimezone(),
): { year: number; month: number; key: string } {
  const dateStr = getLocalDateString(date, tz);
  const [yearStr, monthStr] = dateStr.split('-');
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);
  return {
    year,
    month,
    key: `${yearStr}-${monthStr}`,
  };
}

/**
 * Cộng/trừ số ngày trên chuỗi ngày lịch YYYY-MM-DD thuần túy (không bị lệch DST/timezone).
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const normalized = dateStr.slice(0, DATE_PREFIX_LENGTH);
  const [year, month, day] = normalized.split('-').map((v) => Number.parseInt(v, 10));
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(PAD_TWO, '0');
  const d = String(utc.getUTCDate()).padStart(PAD_TWO, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Tạo đối tượng Date tương ứng 00:00:00.000 của ngày YYYY-MM-DD theo múi giờ ứng dụng.
 */
export function getLocalStartOfDay(
  dateStr: string,
  tz: string = getAppTimezone(),
): Date {
  const normalized = dateStr.slice(0, DATE_PREFIX_LENGTH);
  const suffix = tz.trim().toUpperCase() === 'Z' ? 'Z' : tz;
  return new Date(`${normalized}T00:00:00.000${suffix}`);
}

/**
 * Tạo đối tượng Date tương ứng 23:59:59.999 của ngày YYYY-MM-DD theo múi giờ ứng dụng.
 */
export function getLocalEndOfDay(
  dateStr: string,
  tz: string = getAppTimezone(),
): Date {
  const normalized = dateStr.slice(0, DATE_PREFIX_LENGTH);
  const suffix = tz.trim().toUpperCase() === 'Z' ? 'Z' : tz;
  return new Date(`${normalized}T23:59:59.999${suffix}`);
}

/**
 * So sánh 2 chuỗi ngày YYYY-MM-DD (-1 nếu a < b, 0 nếu bằng, 1 nếu a > b).
 */
export function compareDateStrings(a: string, b: string): number {
  const left = a.slice(0, DATE_PREFIX_LENGTH);
  const right = b.slice(0, DATE_PREFIX_LENGTH);
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}
