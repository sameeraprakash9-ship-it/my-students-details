import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import User from '../models/User.js';

const createToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });
const isValidEmail = (value) => typeof value === 'string'
  && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const register = async (request, response) => {
  const { name, email, password } = request.body || {};
  if (typeof name !== 'string' || !name.trim() || !isValidEmail(email) || typeof password !== 'string') {
    return response.status(400).json({ message: 'A name, valid email, and password are required' });
  }
  if (password.length < 6) return response.status(400).json({ message: 'Password must be at least 6 characters' });
  const normalizedEmail = email.trim().toLowerCase();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) return response.status(409).json({ message: 'Email is already registered' });
  const user = await User.create({ name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12), role: 'teacher' });
  return response.status(201).json({ token: createToken(user.id), user: publicUser(user) });
};

export const registerPrincipal = async (request, response) => {
  const remoteAddress = request.socket.remoteAddress || '';
  const isLoopback = remoteAddress === '::1'
    || remoteAddress === '127.0.0.1'
    || remoteAddress.startsWith('::ffff:127.');
  if (process.env.NODE_ENV === 'production' || !isLoopback) {
    return response.status(403).json({ message: 'Principal account setup is only available from a local development connection.' });
  }

  const { name, email, password } = request.body || {};
  if (typeof name !== 'string' || !name.trim() || !isValidEmail(email) || typeof password !== 'string') {
    return response.status(400).json({ message: 'A name, valid email, and password are required' });
  }
  if (password.length < 6) return response.status(400).json({ message: 'Password must be at least 6 characters' });
  if (await User.exists({ role: 'admin' })) {
    return response.status(409).json({ message: 'The principal account has already been created.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    return response.status(409).json({ message: 'Email is already registered' });
  }

  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      role: 'admin',
    });
    return response.status(201).json({ token: createToken(user.id), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'The principal account has already been created or this email is already registered.' });
    }
    throw error;
  }
};

export const login = async (request, response) => {
  const { email, password } = request.body || {};
  if (!isValidEmail(email) || typeof password !== 'string') {
    return response.status(400).json({ message: 'A valid email and password are required' });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) return response.status(401).json({ message: 'Invalid email or password' });
  return response.json({ token: createToken(user.id), user: publicUser(user) });
};

export const requestPasswordReset = async (request, response) => {
  const { email } = request.body || {};
  if (typeof email !== 'string' || !email.trim()) {
    return response.status(400).json({ message: 'Email address is required' });
  }

  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  const mailFrom = process.env.MAIL_FROM || smtpUser;
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535 || !smtpUser || !smtpPassword || !mailFrom) {
    return response.status(503).json({ message: 'Gmail is not configured. Add SMTP_USER and a Gmail App Password as SMTP_PASSWORD to server/.env.' });
  }

  if (!isValidEmail(email)) {
    return response.status(400).json({ message: 'Enter a valid email address' });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user) return response.json({ message: 'If an account exists for this email, a reset link has been sent.' });

  const resetToken = randomBytes(32).toString('hex');
  user.passwordResetToken = createHash('sha256').update(resetToken).digest('hex');
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = new URL(`/reset-password/${resetToken}`, `${clientUrl.replace(/\/+$/, '')}/`).toString();
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    requireTLS: smtpPort !== 465,
    auth: { user: smtpUser, pass: smtpPassword },
  });

  try {
    await transporter.sendMail({
      from: mailFrom,
      to: user.email,
      subject: 'Reset your Student Attendance password',
      text: `Use this link to reset your password. It expires in one hour:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Use the link below to reset your password. It expires in one hour.</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    });
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    console.error('Unable to send password reset email:', error.message);
    return response.status(502).json({ message: 'Unable to send the reset email. Check SMTP settings and try again.' });
  }

  return response.json({ message: 'If an account exists for this email, a reset link has been sent.' });
};

export const resetPassword = async (request, response) => {
  const { token } = request.params;
  const { password } = request.body || {};
  if (typeof password !== 'string' || password.length < 6) {
    return response.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return response.status(400).json({ message: 'This reset link is invalid or expired. Request a new one.' });
  }

  const passwordResetToken = createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) return response.status(400).json({ message: 'This reset link is invalid or expired. Request a new one.' });

  user.password = await bcrypt.hash(password, 12);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  return response.json({ message: 'Password updated. You can now sign in with your new password.' });
};

export const me = (request, response) => response.json({ user: publicUser(request.user) });
