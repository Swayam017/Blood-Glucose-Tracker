import { ApiError } from '../utils/ApiError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateRegistration(body = {}) {
  const name = asTrimmedString(body.name);
  const email = asTrimmedString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    throw new ApiError(400, 'Please enter your name.');
  }

  if (name.length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters.');
  }

  if (name.length > 100) {
    throw new ApiError(400, 'Name must be 100 characters or fewer.');
  }

  if (!email) {
    throw new ApiError(400, 'Please enter your email address.');
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 255) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  if (!password) {
    throw new ApiError(400, 'Please enter a password.');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  if (password.length > 72) {
    throw new ApiError(400, 'Password must be 72 characters or fewer.');
  }

  return { name, email, password };
}

export function validateLogin(body = {}) {
  const email = asTrimmedString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    throw new ApiError(400, 'Please enter your email address.');
  }

  if (!password) {
    throw new ApiError(400, 'Please enter your password.');
  }

  return { email, password };
}
