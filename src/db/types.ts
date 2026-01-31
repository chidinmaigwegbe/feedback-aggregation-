// Type definitions for the feedback system

export interface Env {
  DB: D1Database;
  AI: any;
}

export interface FeedbackInput {
  user_name?: string;
  user_email?: string;
  feedback_text: string;
  category?: string;
  created_at?: string;
}

export interface FeedbackRecord {
  id: number;
  user_name: string | null;
  user_email: string | null;
  feedback_text: string;
  sentiment: string | null;
  sentiment_score: number | null;
  category: string | null;
  created_at: string | null;
  processed_at: string;
}

export interface SentimentAnalysisResult {
  sentiment: string;
  score: number;
}

export interface AnalyticsSummary {
  total_feedback: number;
  sentiment_breakdown: {
    positive: number;
    negative: number;
    neutral: number;
  };
  average_score: number;
  category_breakdown: Record<string, number>;
  feedback_over_time: Array<{
    date: string;
    count: number;
  }>;
}

export interface UploadResult {
  success: boolean;
  total_records: number;
  processed: number;
  failed: number;
  errors?: string[];
}
