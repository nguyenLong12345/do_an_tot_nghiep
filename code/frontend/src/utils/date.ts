import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { DATE_FORMATS } from '../constants/date.constant';

export const isValidDate = (date?: string | Date | Dayjs | null): boolean => {
  if (!date) return false;
  return dayjs(date).isValid();
};

export const formatDate = (
  date?: string | Date | Dayjs | null,
  fallback = '-',
): string => {
  if (!date || !dayjs(date).isValid()) return fallback;
  return dayjs(date).format(DATE_FORMATS.DATE);
};

export const formatDateTime = (
  date?: string | Date | Dayjs | null,
  fallback = '-',
): string => {
  if (!date || !dayjs(date).isValid()) return fallback;
  return dayjs(date).format(DATE_FORMATS.DATE_TIME);
};

export const formatDateTimeSec = (
  date?: string | Date | Dayjs | null,
  fallback = '-',
): string => {
  if (!date || !dayjs(date).isValid()) return fallback;
  return dayjs(date).format(DATE_FORMATS.DATE_TIME_SEC);
};

export const formatShortDate = (
  date?: string | Date | Dayjs | null,
  fallback = '-',
): string => {
  if (!date || !dayjs(date).isValid()) return fallback;
  return dayjs(date).format(DATE_FORMATS.SHORT_DATE);
};

export const formatActivityTime = (
  date?: string | Date | Dayjs | null,
  fallback = '-',
): string => {
  if (!date || !dayjs(date).isValid()) return fallback;
  return dayjs(date).format(DATE_FORMATS.ACTIVITY_TIME);
};

export const toPayloadDate = (
  date?: string | Date | Dayjs | null,
): string | undefined => {
  if (!date || !dayjs(date).isValid()) return undefined;
  return dayjs(date).format(DATE_FORMATS.PAYLOAD_DATE);
};

export const getTodayDateString = (): string => {
  return dayjs().format(DATE_FORMATS.PAYLOAD_DATE);
};

export const getDaysDiffFromToday = (
  date?: string | Date | Dayjs | null,
): number | null => {
  if (!date || !dayjs(date).isValid()) return null;
  const target = dayjs(date).startOf('day');
  const today = dayjs().startOf('day');
  return target.diff(today, 'day');
};

export const isDateBeforeToday = (
  date?: string | Date | Dayjs | null,
): boolean => {
  const diff = getDaysDiffFromToday(date);
  return diff !== null && diff < 0;
};
