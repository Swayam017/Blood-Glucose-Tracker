import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import {
  getAssignedPatient,
  getAssignedPatients,
} from '../services/doctorService.js';
import {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportService.js';

function parsePatientId(rawId) {
  const patientId = Number(rawId);

  if (!Number.isInteger(patientId) || patientId < 1) {
    throw new ApiError(404, 'Patient not found or not assigned to you.');
  }

  return patientId;
}

async function buildPatientReport(req, reportLoader) {
  const patientId = parsePatientId(req.params.patientId);
  const patient = await getAssignedPatient(req.user.id, patientId);
  const report = await reportLoader(patientId, req.query.date);

  return { ...report, patient };
}

export const listPatients = asyncHandler(async (req, res) => {
  const patients = await getAssignedPatients(req.user.id);
  res.status(200).json({ patients });
});

export const getPatient = asyncHandler(async (req, res) => {
  const patient = await getAssignedPatient(
    req.user.id,
    parsePatientId(req.params.patientId)
  );

  res.status(200).json({ patient });
});

export const patientDailyReport = asyncHandler(async (req, res) => {
  res.status(200).json(await buildPatientReport(req, getDailyReport));
});

export const patientMonthToDateReport = asyncHandler(async (req, res) => {
  res.status(200).json(await buildPatientReport(req, getMonthToDateReport));
});

export const patientPreviousMonthReport = asyncHandler(async (req, res) => {
  res.status(200).json(await buildPatientReport(req, getPreviousMonthReport));
});
