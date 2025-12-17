import express from 'express';
import { AuthRequest } from '../middleware/auth';
import { getQuery, runQuery } from '../db/database';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const router = express.Router();

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional()
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6, 'Password must be at least 6 characters')
});

// Get current user profile
router.get('/profile', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;

    const user = await getQuery<{
      id: number;
      email: string;
      name: string | null;
      created_at: string;
    }>('SELECT id, email, name, created_at FROM users WHERE id = ?', [userId]);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// Update profile
router.put('/profile', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { name, email } = updateProfileSchema.parse(req.body);

    const updates: string[] = [];
    const params: any[] = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }

    if (email !== undefined) {
      // Check if email is already taken
      const existing = await getQuery<{ id: number }>(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, userId]
      );

      if (existing) {
        return res.status(409).json({ error: 'Email already in use' });
      }

      updates.push('email = ?');
      params.push(email);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(userId);

    await runQuery(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    const user = await getQuery<{
      id: number;
      email: string;
      name: string | null;
      created_at: string;
    }>('SELECT id, email, name, created_at FROM users WHERE id = ?', [userId]);

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// Change password
router.put('/password', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    // Get current password hash
    const user = await getQuery<{ password_hash: string }>(
      'SELECT password_hash FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await runQuery(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newPasswordHash, userId]
    );

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;

