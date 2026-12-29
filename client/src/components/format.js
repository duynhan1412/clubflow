// Display helpers. Campaign dates and times are local to Asia/Ho_Chi_Minh.

const CAMPAIGN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: CAMPAIGN_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const calendarDateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'UTC',
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** ISO 8601 timestamp -> "19:10 22/10/2026" in campaign time. */
export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : dateTimeFormat.format(date);
}

/** Calendar date "YYYY-MM-DD" -> "Thứ Ba, 10/11/2026" without time-zone shifts. */
export function formatCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return value || '—';
  const [, year, month, day] = match.map(Number);
  return calendarDateFormat.format(new Date(Date.UTC(year, month - 1, day)));
}

/** Calendar date "YYYY-MM-DD" -> "10/11/2026". */
export function formatShortDate(value) {
  return value.split('-').reverse().join('/');
}

export function formatInterview(interview) {
  if (!interview) return null;
  return `${formatCalendarDate(interview.date)}, ${interview.start}\u2060–\u2060${interview.end}, ${interview.roomName}`;
}

export const RESULT_LABELS = {
  Pass: 'Pass — Đạt',
  Fail: 'Fail — Không đạt',
};

export function statusBadgeClass(status) {
  return `app-badge app-badge--${String(status ?? '').toLowerCase()}`;
}
