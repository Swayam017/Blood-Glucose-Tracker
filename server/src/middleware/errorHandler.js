import { env } from '../config/env.js';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong.';

  if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  }

  if (statusCode >= 500) {
    if (!env.isTest) {
      console.error(error);
    }
    message = 'Something went wrong. Please try again.';
  }

  res.status(statusCode).json({ message });
}
