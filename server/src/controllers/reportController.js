import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportService.js';

export const dailyReport = asyncHandler(async (req, res) => {
  const report = await getDailyReport(req.user.id, req.query.date);
  res.status(200).json(report);
});

export const monthToDateReport = asyncHandler(async (req, res) => {
  const report = await getMonthToDateReport(req.user.id, req.query.date);
  res.status(200).json(report);
});

export const previousMonthReport = asyncHandler(async (req, res) => {
  const report = await getPreviousMonthReport(req.user.id, req.query.date);
  res.status(200).json(report);
});
