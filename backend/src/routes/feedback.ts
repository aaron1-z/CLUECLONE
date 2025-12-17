import express from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { getQuery, allQuery, runQuery } from '../db/database';

const router = express.Router();

const createFeedbackSchema = z.object({
  url: z.string().url('Invalid URL'),
  title: z.string().optional(),
  content: z.string().min(1, 'Content is required'),
  category: z.string().optional(),
  metadata: z.record(z.any()).optional()
});

// Get all feedback for user
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { limit = '50', offset = '0', category, sentiment } = req.query;

    let query = 'SELECT * FROM feedback WHERE user_id = ?';
    const params: any[] = [userId];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (sentiment) {
      query += ' AND sentiment = ?';
      params.push(sentiment);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit as string), parseInt(offset as string));

    const feedback = await allQuery(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM feedback WHERE user_id = ?';
    const countParams: any[] = [userId];
    
    if (category) {
      countQuery += ' AND category = ?';
      countParams.push(category);
    }
    
    if (sentiment) {
      countQuery += ' AND sentiment = ?';
      countParams.push(sentiment);
    }

    const countResult = await getQuery<{ total: number }>(countQuery, countParams);

    res.json({
      feedback,
      pagination: {
        total: countResult?.total || 0,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get single feedback
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const feedbackId = parseInt(req.params.id);

    const feedback = await getQuery<{
      id: number;
      user_id: number;
      url: string;
      title: string | null;
      content: string;
      category: string | null;
      sentiment: string | null;
      metadata: string | null;
      created_at: string;
      updated_at: string;
    }>('SELECT * FROM feedback WHERE id = ? AND user_id = ?', [feedbackId, userId]);

    if (!feedback) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    res.json(feedback);
  } catch (error) {
    next(error);
  }
});

// Create feedback
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { url, title, content, category, metadata } = createFeedbackSchema.parse(req.body);

    // Simple sentiment analysis (can be enhanced with AI)
    const sentiment = analyzeSentiment(content);

    const result = await runQuery(
      `INSERT INTO feedback (user_id, url, title, content, category, sentiment, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        url,
        title || null,
        content,
        category || null,
        sentiment,
        metadata ? JSON.stringify(metadata) : null
      ]
    );

    const feedback = await getQuery<{
      id: number;
      user_id: number;
      url: string;
      title: string | null;
      content: string;
      category: string | null;
      sentiment: string | null;
      metadata: string | null;
      created_at: string;
      updated_at: string;
    }>('SELECT * FROM feedback WHERE id = ?', [result.lastID]);

    res.status(201).json(feedback);
  } catch (error) {
    next(error);
  }
});

// Update feedback
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const feedbackId = parseInt(req.params.id);
    const { title, content, category } = req.body;

    // Verify ownership
    const existing = await getQuery<{ id: number }>(
      'SELECT id FROM feedback WHERE id = ? AND user_id = ?',
      [feedbackId, userId]
    );

    if (!existing) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    // Update
    const updates: string[] = [];
    const params: any[] = [];

    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      params.push(content);
    }
    if (category !== undefined) {
      updates.push('category = ?');
      params.push(category);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(feedbackId, userId);

    await runQuery(
      `UPDATE feedback SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
      params
    );

    const feedback = await getQuery('SELECT * FROM feedback WHERE id = ?', [feedbackId]);
    res.json(feedback);
  } catch (error) {
    next(error);
  }
});

// Delete feedback
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const feedbackId = parseInt(req.params.id);

    const result = await runQuery(
      'DELETE FROM feedback WHERE id = ? AND user_id = ?',
      [feedbackId, userId]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    res.json({ message: 'Feedback deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Get statistics
router.get('/stats/summary', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;

    const stats = await getQuery<{
      total: number;
      positive: number;
      negative: number;
      neutral: number;
    }>(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN sentiment = 'positive' THEN 1 ELSE 0 END) as positive,
        SUM(CASE WHEN sentiment = 'negative' THEN 1 ELSE 0 END) as negative,
        SUM(CASE WHEN sentiment = 'neutral' THEN 1 ELSE 0 END) as neutral
      FROM feedback
      WHERE user_id = ?
    `, [userId]);

    const categoryStats = await allQuery<{ category: string | null; count: number }>(`
      SELECT category, COUNT(*) as count
      FROM feedback
      WHERE user_id = ?
      GROUP BY category
    `, [userId]);

    res.json({
      sentiment: stats || { total: 0, positive: 0, negative: 0, neutral: 0 },
      categories: categoryStats
    });
  } catch (error) {
    next(error);
  }
});

// Simple sentiment analysis (can be replaced with AI)
function analyzeSentiment(text: string): string {
  const lowerText = text.toLowerCase();
  const positiveWords = ['good', 'great', 'excellent', 'love', 'amazing', 'perfect', 'wonderful', 'fantastic'];
  const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'horrible', 'worst', 'disappointed', 'frustrated'];

  const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
  const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;

  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
}

export default router;

