import { asyncHandler } from '../utils/asyncHandler.js';
import { loginUser, registerUser } from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);

  res.status(201).json({
    message: 'Account created successfully.',
    user,
    token,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);

  res.status(200).json({
    message: 'Logged in successfully.',
    user,
    token,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ user: req.user });
});
