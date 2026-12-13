import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import {
  createReadingForUser,
  deleteReadingForUser,
  getReadingForUser,
  getReadingsForUser,
  updateReadingForUser,
} from '../services/readingService.js';

function parseReadingId(rawId) {
  const readingId = Number(rawId);

  if (!Number.isInteger(readingId) || readingId < 1) {
    throw new ApiError(404, 'Reading not found.');
  }

  return readingId;
}

export const createReading = asyncHandler(async (req, res) => {
  const reading = await createReadingForUser(req.user.id, req.body);

  res.status(201).json({
    message: 'Reading added successfully.',
    reading,
  });
});

export const getReadings = asyncHandler(async (req, res) => {
  const { readings, pagination } = await getReadingsForUser(
    req.user.id,
    req.query
  );

  res.status(200).json({ readings, pagination });
});

export const getReading = asyncHandler(async (req, res) => {
  const reading = await getReadingForUser(
    req.user.id,
    parseReadingId(req.params.id)
  );

  res.status(200).json({ reading });
});

export const updateReading = asyncHandler(async (req, res) => {
  const reading = await updateReadingForUser(
    req.user.id,
    parseReadingId(req.params.id),
    req.body
  );

  res.status(200).json({
    message: 'Reading updated successfully.',
    reading,
  });
});

export const deleteReading = asyncHandler(async (req, res) => {
  await deleteReadingForUser(req.user.id, parseReadingId(req.params.id));

  res.status(200).json({ message: 'Reading deleted successfully.' });
});
