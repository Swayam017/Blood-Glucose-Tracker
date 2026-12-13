import { ApiError } from '../utils/ApiError.js';
import { isValidDateString, todayISO } from '../utils/dateUtils.js';
import { SLOT_VALUES } from '../utils/slots.js';

/**
 * Validate and normalise the body used to create or update a reading.
 * The API validates independently of the browser form.
 */
export function validateReadingInput(body = {}, options = {}) {
  const today = options.today || todayISO();
  const date = typeof body.date === 'string' ? body.date.trim() : '';
  const slot = typeof body.slot === 'string' ? body.slot.trim() : '';
  const rawValue = body.value;

  if (!date) {
    throw new ApiError(400, 'Please select a date.');
  }

  if (!isValidDateString(date)) {
    throw new ApiError(400, 'Please enter a valid date.');
  }

  if (date > today) {
    throw new ApiError(400, 'Date cannot be in the future.');
  }

  if (!slot) {
    throw new ApiError(400, 'Please select a reading slot.');
  }

  if (!SLOT_VALUES.includes(slot)) {
    throw new ApiError(400, 'Please select a valid reading slot.');
  }

  if (rawValue === undefined || rawValue === null || rawValue === '') {
    throw new ApiError(400, 'Please enter a glucose value.');
  }

  if (typeof rawValue === 'string' && rawValue.trim() === '') {
    throw new ApiError(400, 'Please enter a glucose value.');
  }

  const value = Number(rawValue);

  if (!Number.isInteger(value) || value < 40 || value > 600) {
    throw new ApiError(400, 'Value must be between 40 and 600 mg/dl.');
  }

  return { date, slot, value };
}

export function validateReadingFilters(query = {}) {
  const filters = {};

  for (const key of ['from', 'to', 'date']) {
    if (query[key] === undefined || query[key] === '') continue;

    if (!isValidDateString(query[key])) {
      throw new ApiError(400, `The "${key}" filter must be a valid date (YYYY-MM-DD).`);
    }

    filters[key] = query[key];
  }

  if (filters.from && filters.to && filters.from > filters.to) {
    throw new ApiError(400, 'The "from" date cannot be after the "to" date.');
  }

  if (query.limit !== undefined && query.limit !== '') {
    const limit = Number(query.limit);

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new ApiError(400, 'The "limit" filter must be a whole number between 1 and 100.');
    }

    filters.limit = limit;
  }

  return filters;
}

export function validateReportDate(date) {
  if (date === undefined || date === null || date === '') {
    return todayISO();
  }

  if (!isValidDateString(date)) {
    throw new ApiError(400, 'Please enter a valid date.');
  }

  return date;
}
