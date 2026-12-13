const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(number) {
  return String(number).padStart(2, '0');
}

/**
 * True only for a real calendar date in YYYY-MM-DD format.
 * Example: 2026-02-30 is rejected instead of silently becoming March 2.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string') return false;

  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Today's date in the server's local calendar as YYYY-MM-DD.
 * Keeping dates as plain strings avoids UTC conversion shifting the day.
 */
export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Today's calendar date in a specific IANA timezone (for example Asia/Kolkata).
 * Used by the reminder job so the schedule and the readings date line up.
 */
export function todayISOInTimeZone(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const values = Object.fromEntries(
    parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export function firstDayOfMonth(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

/**
 * Full calendar month immediately before the month containing dateString.
 * Handles January -> December of the previous year and leap years.
 */
export function previousMonthRange(dateString) {
  let year = Number(dateString.slice(0, 4));
  let month = Number(dateString.slice(5, 7));

  month -= 1;
  if (month === 0) {
    month = 12;
    year -= 1;
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(daysInMonth)}`,
  };
}

export function formatDateForDisplay(dateString) {
  const date = new Date(`${dateString}T00:00:00Z`);

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
