-- Feedback Aggregation Database Schema

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_name TEXT,
  user_email TEXT,
  feedback_text TEXT NOT NULL,
  sentiment TEXT,              -- positive, negative, neutral
  sentiment_score REAL,        -- -1.0 to 1.0
  category TEXT,               -- bug, feature, ux, performance, docs
  created_at DATETIME,         -- Original timestamp from JSON
  processed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_sentiment ON feedback(sentiment);
CREATE INDEX IF NOT EXISTS idx_category ON feedback(category);
CREATE INDEX IF NOT EXISTS idx_created_at ON feedback(created_at);
