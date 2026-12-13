import { ApiError } from '../utils/ApiError.js';
import {
  findAssignedPatient,
  listPatientsForDoctor,
} from '../models/doctorModel.js';

export async function getAssignedPatients(doctorId) {
  return listPatientsForDoctor(doctorId);
}

/**
 * A 404 is used instead of 403 so a doctor cannot discover whether an
 * unassigned patient id exists.
 */
export async function getAssignedPatient(doctorId, patientId) {
  const patient = await findAssignedPatient(doctorId, patientId);

  if (!patient) {
    throw new ApiError(404, 'Patient not found or not assigned to you.');
  }

  return patient;
}
