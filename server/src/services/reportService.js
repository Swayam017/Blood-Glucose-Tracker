import { getStats, listReadings } from '../models/readingModel.js';
import {
  firstDayOfMonth,
  previousMonthRange,
} from '../utils/dateUtils.js';
import { validateReportDate } from '../validators/readingValidator.js';

async function buildReport(userId, reportType, startDate, endDate) {
  const [stats, readings] = await Promise.all([
    getStats(userId, startDate, endDate),
    listReadings(userId, { from: startDate, to: endDate }),
  ]);

  return {
    report: reportType,
    range: {
      start: startDate,
      end: endDate,
    },
    summary: {
      highest: stats.highest,
      lowest: stats.lowest,
      average: stats.average,
      total: stats.total,
    },
    readings,
  };
}

export function getDailyReport(userId, requestedDate) {
  const date = validateReportDate(requestedDate);
  return buildReport(userId, 'daily', date, date);
}

export function getMonthToDateReport(userId, requestedDate) {
  const date = validateReportDate(requestedDate);
  return buildReport(userId, 'month-to-date', firstDayOfMonth(date), date);
}

export function getPreviousMonthReport(userId, requestedDate) {
  const date = validateReportDate(requestedDate);
  const { start, end } = previousMonthRange(date);
  return buildReport(userId, 'previous-month', start, end);
}
