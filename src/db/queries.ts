import { FeedbackRecord, AnalyticsSummary } from './types';

// Insert a single feedback record
export async function insertFeedback(
  db: D1Database,
  data: {
    user_name?: string;
    user_email?: string;
    feedback_text: string;
    sentiment?: string;
    sentiment_score?: number;
    category?: string;
    created_at?: string;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO feedback
       (user_name, user_email, feedback_text, sentiment, sentiment_score, category, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      data.user_name || null,
      data.user_email || null,
      data.feedback_text,
      data.sentiment || null,
      data.sentiment_score || null,
      data.category || null,
      data.created_at || new Date().toISOString()
    )
    .run();
}

// Get all feedback with optional filters
export async function getFeedback(
  db: D1Database,
  filters?: {
    sentiment?: string;
    category?: string;
    start_date?: string;
    end_date?: string;
    limit?: number;
    offset?: number;
  }
): Promise<FeedbackRecord[]> {
  let query = 'SELECT * FROM feedback WHERE 1=1';
  const params: any[] = [];

  if (filters?.sentiment) {
    query += ' AND sentiment = ?';
    params.push(filters.sentiment);
  }

  if (filters?.category) {
    query += ' AND category = ?';
    params.push(filters.category);
  }

  if (filters?.start_date) {
    query += ' AND created_at >= ?';
    params.push(filters.start_date);
  }

  if (filters?.end_date) {
    query += ' AND created_at <= ?';
    params.push(filters.end_date);
  }

  query += ' ORDER BY created_at DESC';

  if (filters?.limit) {
    query += ' LIMIT ?';
    params.push(filters.limit);
  }

  if (filters?.offset) {
    query += ' OFFSET ?';
    params.push(filters.offset);
  }

  const result = await db.prepare(query).bind(...params).all();
  return result.results as FeedbackRecord[];
}

// Get single feedback by ID
export async function getFeedbackById(
  db: D1Database,
  id: number
): Promise<FeedbackRecord | null> {
  const result = await db
    .prepare('SELECT * FROM feedback WHERE id = ?')
    .bind(id)
    .first();
  return result as FeedbackRecord | null;
}

// Get analytics summary
export async function getAnalytics(db: D1Database): Promise<AnalyticsSummary> {
  // Total feedback count
  const totalResult = await db
    .prepare('SELECT COUNT(*) as count FROM feedback')
    .first();
  const total_feedback = (totalResult as any)?.count || 0;

  // Sentiment breakdown
  const sentimentResult = await db
    .prepare(
      `SELECT sentiment, COUNT(*) as count
       FROM feedback
       WHERE sentiment IS NOT NULL
       GROUP BY sentiment`
    )
    .all();

  const sentiment_breakdown = {
    positive: 0,
    negative: 0,
    neutral: 0,
  };

  for (const row of sentimentResult.results as any[]) {
    if (row.sentiment === 'positive') sentiment_breakdown.positive = row.count;
    if (row.sentiment === 'negative') sentiment_breakdown.negative = row.count;
    if (row.sentiment === 'neutral') sentiment_breakdown.neutral = row.count;
  }

  // Average sentiment score
  const avgScoreResult = await db
    .prepare(
      'SELECT AVG(sentiment_score) as avg_score FROM feedback WHERE sentiment_score IS NOT NULL'
    )
    .first();
  const average_score = (avgScoreResult as any)?.avg_score || 0;

  // Category breakdown
  const categoryResult = await db
    .prepare(
      `SELECT category, COUNT(*) as count
       FROM feedback
       WHERE category IS NOT NULL
       GROUP BY category`
    )
    .all();

  const category_breakdown: Record<string, number> = {};
  for (const row of categoryResult.results as any[]) {
    category_breakdown[row.category] = row.count;
  }

  // Feedback over time (by day)
  const timelineResult = await db
    .prepare(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM feedback
       WHERE created_at IS NOT NULL
       GROUP BY DATE(created_at)
       ORDER BY date DESC
       LIMIT 30`
    )
    .all();

  const feedback_over_time = (timelineResult.results as any[]).map((row) => ({
    date: row.date,
    count: row.count,
  }));

  return {
    total_feedback,
    sentiment_breakdown,
    average_score,
    category_breakdown,
    feedback_over_time,
  };
}

// Delete all feedback (for testing)
export async function deleteAllFeedback(db: D1Database): Promise<void> {
  await db.prepare('DELETE FROM feedback').run();
}
