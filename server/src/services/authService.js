import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { createUser, findUserByEmail } from '../models/userModel.js';
import { signToken } from '../utils/token.js';
import { ApiError } from '../utils/ApiError.js';
import { validateLogin, validateRegistration } from '../validators/authValidator.js';

async function buildAuthResponse(user) {
  return {
    user,
    token: signToken(user),
  };
}

export async function registerUser(body) {
  const { name, email, password } = validateRegistration(body);

  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  try {
    const user = await createUser({ name, email, passwordHash });
    return buildAuthResponse(user);
  } catch (error) {
    // The unique index is the final guard against two simultaneous registrations.
    if (error.code === '23505') {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    throw error;
  }
}

export async function loginUser(body) {
  const { email, password } = validateLogin(body);

  const user = await findUserByEmail(email);

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  return buildAuthResponse({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  });
}
