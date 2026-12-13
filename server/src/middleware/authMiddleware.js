import { findUserById } from '../models/userModel.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/token.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required.');
  }

  const token = authorization.slice('Bearer '.length).trim();

  if (!token) {
    throw new ApiError(401, 'Authentication required.');
  }

  let payload;

  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token.');
  }

  const userId = Number(payload.sub);
  const user = Number.isInteger(userId) ? await findUserById(userId) : null;

  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }

  req.user = user;
  next();
});

/**
 * Role checks always run after `authenticate`, so a client can never gain a
 * role by simply editing local storage or a request body.
 */
export function requireRole(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, 'You do not have permission to access this resource.')
      );
    }

    return next();
  };
}
