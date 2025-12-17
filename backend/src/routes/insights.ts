import express from 'express';
import { AuthRequest } from '../middleware/auth';
import { getQuery, allQuery, runQuery } from '../db/database';
import { generateInsights } from '../services/aiService';

const router = express.Router();

// Get all insights
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { limit = '10', offset = '0' } = req.query;

    const insights = await allQuery(
      `SELECT * FROM insights 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [userId, parseInt(limit as string), parseInt(offset as string)]
    );

    res.json(insights);
  } catch (error) {
    next(error);
  }
});

// Get single insight
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const insightId = parseInt(req.params.id);

    const insight = await getQuery(
      'SELECT * FROM insights WHERE id = ? AND user_id = ?',
      [insightId, userId]
    );

    if (!insight) {
      return res.status(404).json({ error: 'Insight not found' });
    }

    res.json(insight);
  } catch (error) {
    next(error);
  }
});

// Generate new insights
router.post('/generate', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { feedbackIds, timeframe } = req.body;

    let query = 'SELECT * FROM feedback WHERE user_id = ?';
    const params: any[] = [userId];

    if (feedbackIds && Array.isArray(feedbackIds) && feedbackIds.length > 0) {
      const placeholders = feedbackIds.map(() => '?').join(',');
      query += ` AND id IN (${placeholders})`;
      params.push(...feedbackIds);
    } else if (timeframe) {
      // Get feedback from last N days
      const days = parseInt(timeframe) || 30;
      query += ' AND created_at >= datetime("now", "-" || ? || " days")';
      params.push(days);
    } else {
      // Default: last 30 days
      query += ' AND created_at >= datetime("now", "-30 days")';
    }

    query += ' ORDER BY created_at DESC';

    const feedback = await allQuery(query, params);

    if (feedback.length === 0) {
      return res.status(400).json({ error: 'No feedback found for the specified criteria' });
    }

    // Generate AI insights
    const insights = await generateInsights(feedback);

    // Store insights
    const result = await runQuery(
      `INSERT INTO insights (user_id, feedback_ids, summary, themes, recommendations)
       VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        JSON.stringify(feedback.map((f: any) => f.id)),
        insights.summary,
        JSON.stringify(insights.themes),
        JSON.stringify(insights.recommendations)
      ]
    );

    const savedInsight = await getQuery(
      'SELECT * FROM insights WHERE id = ?',
      [result.lastID]
    );

    res.status(201).json(savedInsight);
  } catch (error) {
    next(error);
  }
});

export default router;

