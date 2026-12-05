// Campaign-local date and time (Asia/Ho_Chi_Minh). APP_TODAY pins the date for marking and examples.
import { config } from './env.mjs';

export const timeZone = 'Asia/Ho_Chi_Minh';

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function today() {
  return config.appToday ?? dateFormat.format(new Date());
}

// ISO 8601 timestamp for today() with the current local time, e.g. 2026-11-06T09:15:00+07:00.
export function timestamp(date = today()) {
  return `${date}T${timeFormat.format(new Date())}+07:00`;
}

// A timestamptz read from PostgreSQL, written as campaign-local ISO 8601 (…+07:00), or null.
export function toLocalIso(value) {
  if (!value) return null;
  const shifted = new Date(new Date(value).getTime() + 7 * 60 * 60 * 1000);
  return `${shifted.toISOString().slice(0, 19)}+07:00`;
}
