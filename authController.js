const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2) throw new AppError('Name must be at least 2 characters');
  if (typeof email !== 'string' || !EMAIL_RE.test(email)) throw new AppError('A valid email is required');
  if (typeof password !== 'string' || password.length < 8) throw new AppError('Password must be at least 8 characters');

  const normalized = email.toLowerCase().trim();
  if (await User.findOne({ email: normalized })) throw new AppError('Email already registered', 409);

  // Role is never taken from the request body (prevents self-promotion to admin)
  const role = normalized === (process.env.ADMIN_EMAIL || '').toLowerCase() ? 'admin' : 'student';
  const user = await User.create({ name, email: normalized, password: await bcrypt.hash(password, 10), role });

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') throw new AppError('Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new AppError('Invalid email or password', 401);

  res.json({ token: signToken(user), user: publicUser(user) });
});

exports.me = (req, res) => res.json({ user: publicUser(req.user) });
