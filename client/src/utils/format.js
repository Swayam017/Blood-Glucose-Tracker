export const SLOT_OPTIONS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export const SLOT_LABELS = Object.fromEntries(
  SLOT_OPTIONS.map((slot) => [slot.value, slot.label])
);

export function todayISO() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

function parseDate(dateString) {
  return new Date(`${dateString}T00:00:00`);
}

export function formatLongDate(dateString) {
  if (!dateString) return '';

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseDate(dateString));
}

export function formatShortDate(dateString) {
  if (!dateString) return '';

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDate(dateString));
}

export function formatChartDate(dateString) {
  if (!dateString) return '';

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${dateString}T00:00:00Z`));
}

export function formatRange(start, end) {
  if (start === end) {
    return formatLongDate(start);
  }

  const startDate = parseDate(start);
  const endDate = parseDate(end);
  const sameYear = startDate.getFullYear() === endDate.getFullYear();

  const startFormatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endFormatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return `${startFormatter.format(startDate)} – ${endFormatter.format(endDate)}`;
}

export function formatAverage(value) {
  return value === null || value === undefined ? '—' : Number(value).toFixed(1);
}

export function formatValue(value) {
  return value === null || value === undefined ? '—' : value;
}

export function duplicateSlotMessage(slot) {
  if (slot === 'morning') {
    return 'You already have a Morning (fasting) reading for this date.';
  }

  return `You already have an ${SLOT_LABELS[slot]} reading for this date.`;
}

export function greeting() {
  const hour = new Date().getHours();

  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
