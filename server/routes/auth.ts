import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import {
  type AuthenticatedRequest,
  hashPassword,
  requireAuth,
  signToken,
  verifyPassword,
} from '../utils/auth.ts';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

function sanitizeUser(user: { _id: string; name: string; email: string; role: 'member' | 'admin'; createdAt: string }) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }

  const { name, email, password } = parsed.data;
  const existing = await db.findUserByEmail(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const user = await db.createUser({
    name,
    email: email.toLowerCase(),
    passwordHash: hashPassword(password),
    role: 'member',
  });

  const token = signToken({
    userId: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login details.' });
    return;
  }

  const { email, password } = parsed.data;
  const user = await db.findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({
    userId: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  res.json({
    token,
    user: sanitizeUser(user),
  });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await db.findUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

export default router;
