import dayjs from 'dayjs';

type DateType = string | number | Date | dayjs.Dayjs;

export function formatDate(date: DateType): string {
  if (!date) return '';
  if (!dayjs(date).isValid()) return '';
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

export function formatPureDate(date: DateType): string {
  if (!date) return '';
  if (!dayjs(date).isValid()) return '';
  return dayjs(date).format('YYYY-MM-DD');
}

export function formatTime(date: DateType): string {
  if (!date) return '';
  if (!dayjs(date).isValid()) return '';
  return dayjs(date).format('HH:mm:ss');
}

export function today(): string {
  return formatDate(dayjs());
}

export function formatStandardDate(date: DateType): string {
  if (!date) return '';
  if (!dayjs(date).isValid()) return '';
  return dayjs(date).format('YYYY-MM-DD');
}
