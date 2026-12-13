import { withTransaction } from '../config/db.js';
import { invalidateUserReportCache } from '../config/redis.js';
import { ApiError } from '../utils/ApiError.js';
import { duplicateSlotMessage } from '../utils/slots.js';
import {
  countReadingsForDate,
  createReading,
  deleteReading,
  findReadingById,
  findReadingByIdForUpdate,
  findSlotForDate,
  listReadingsPaginated,
  updateReading,
} from '../models/readingModel.js';
import {
  validateReadingFilters,
  validateReadingInput,
} from '../validators/readingValidator.js';

const MAX_READINGS_PER_DAY = 4;

/**
 * Locking the user's row serialises that user's reading writes.
 * It closes the race where two requests both see "3 readings" and both insert.
 */
async function lockUser(client, userId) {
  await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
}

function mapDatabaseError(error, slot) {
  if (error.code === '23505') {
    return new ApiError(409, duplicateSlotMessage(slot));
  }

  if (error.code === '23514') {
    return new ApiError(400, 'Value must be between 40 and 600 mg/dl.');
  }

  return error;
}

export async function createReadingForUser(userId, body) {
  const input = validateReadingInput(body);
  let reading;

  try {
    reading = await withTransaction(async (client) => {
      await lockUser(client, userId);

      const readingsToday = await countReadingsForDate(
        client,
        userId,
        input.date
      );

      if (readingsToday >= MAX_READINGS_PER_DAY) {
        throw new ApiError(409, 'You can add only 4 readings per day.');
      }

      const existingSlot = await findSlotForDate(
        client,
        userId,
        input.date,
        input.slot
      );

      if (existingSlot) {
        throw new ApiError(409, duplicateSlotMessage(input.slot));
      }

      return createReading(client, { userId, ...input });
    });
  } catch (error) {
    throw mapDatabaseError(error, input.slot);
  }

  await invalidateUserReportCache(userId);
  return reading;
}

export async function getReadingsForUser(userId, queryParams = {}) {
  const filters = validateReadingFilters(queryParams);
  const { readings, total } = await listReadingsPaginated(userId, filters);
  const totalPages = Math.ceil(total / filters.limit);

  return {
    readings,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasPreviousPage: filters.page > 1,
      hasNextPage: filters.page < totalPages,
    },
  };
}

export async function getReadingForUser(userId, readingId) {
  const reading = await findReadingById(userId, readingId);

  if (!reading) {
    throw new ApiError(404, 'Reading not found.');
  }

  return reading;
}

export async function updateReadingForUser(userId, readingId, body) {
  const input = validateReadingInput(body);
  let reading;

  try {
    reading = await withTransaction(async (client) => {
      await lockUser(client, userId);

      const existing = await findReadingByIdForUpdate(client, userId, readingId);

      if (!existing) {
        throw new ApiError(404, 'Reading not found.');
      }

      const readingsOnTargetDate = await countReadingsForDate(
        client,
        userId,
        input.date,
        readingId
      );

      if (readingsOnTargetDate >= MAX_READINGS_PER_DAY) {
        throw new ApiError(409, 'You can add only 4 readings per day.');
      }

      const duplicate = await findSlotForDate(
        client,
        userId,
        input.date,
        input.slot,
        readingId
      );

      if (duplicate) {
        throw new ApiError(409, duplicateSlotMessage(input.slot));
      }

      return updateReading(client, { userId, readingId, ...input });
    });
  } catch (error) {
    throw mapDatabaseError(error, input.slot);
  }

  await invalidateUserReportCache(userId);
  return reading;
}

export async function deleteReadingForUser(userId, readingId) {
  const deleted = await deleteReading(userId, readingId);

  if (!deleted) {
    throw new ApiError(404, 'Reading not found.');
  }

  await invalidateUserReportCache(userId);
}
