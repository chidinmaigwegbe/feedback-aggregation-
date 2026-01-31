import { Env, FeedbackInput, UploadResult, SentimentAnalysisResult } from '../db/types';
import { insertFeedback } from '../db/queries';
import { jsonResponse } from '../utils/cors';

// Analyze sentiment using Workers AI
async function analyzeSentiment(
  ai: any,
  text: string
): Promise<SentimentAnalysisResult> {
  try {
    const response = await ai.run('@cf/huggingface/distilbert-sst-2-int8', {
      text: text,
    });

    // The model returns an array of label-score pairs
    if (response && Array.isArray(response) && response.length > 0) {
      // Find the result with highest confidence
      let positiveScore = 0;
      let negativeScore = 0;

      for (const result of response) {
        const label = result.label?.toUpperCase();
        if (label === 'POSITIVE') {
          positiveScore = result.score || 0;
        } else if (label === 'NEGATIVE') {
          negativeScore = result.score || 0;
        }
      }

      // Determine sentiment based on highest score
      if (positiveScore > negativeScore) {
        return {
          sentiment: 'positive',
          score: positiveScore
        };
      } else if (negativeScore > positiveScore) {
        return {
          sentiment: 'negative',
          score: -negativeScore
        };
      } else {
        // If equal or both zero, classify as neutral
        return { sentiment: 'neutral', score: 0 };
      }
    }
  } catch (error) {
    console.error('AI sentiment analysis failed:', error);
  }

  // Fallback to neutral if AI fails
  return { sentiment: 'neutral', score: 0 };
}

export async function handleUpload(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');

  try {
    const contentType = request.headers.get('Content-Type') || '';

    let feedbackData: FeedbackInput[] = [];

    // Handle multipart form data (file upload)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');

      if (!file || !(file instanceof File)) {
        return jsonResponse(
          { error: 'No file uploaded' },
          400,
          origin || undefined
        );
      }

      const fileContent = await file.text();
      feedbackData = JSON.parse(fileContent);
    }
    // Handle JSON body
    else if (contentType.includes('application/json')) {
      feedbackData = await request.json();
    } else {
      return jsonResponse(
        { error: 'Invalid content type. Expected multipart/form-data or application/json' },
        400,
        origin || undefined
      );
    }

    // Validate that we have an array
    if (!Array.isArray(feedbackData)) {
      return jsonResponse(
        { error: 'Expected an array of feedback entries' },
        400,
        origin || undefined
      );
    }

    const result: UploadResult = {
      success: true,
      total_records: feedbackData.length,
      processed: 0,
      failed: 0,
      errors: [],
    };

    // Process each feedback entry
    for (const entry of feedbackData) {
      try {
        // Validate required fields
        if (!entry.feedback_text) {
          result.failed++;
          result.errors?.push('Missing feedback_text field');
          continue;
        }

        // Analyze sentiment with Workers AI
        const sentimentResult = await analyzeSentiment(env.AI, entry.feedback_text);

        // Insert into D1
        await insertFeedback(env.DB, {
          user_name: entry.user_name,
          user_email: entry.user_email,
          feedback_text: entry.feedback_text,
          sentiment: sentimentResult.sentiment,
          sentiment_score: sentimentResult.score,
          category: entry.category,
          created_at: entry.created_at,
        });

        result.processed++;
      } catch (error) {
        result.failed++;
        result.errors?.push(
          `Failed to process entry: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    result.success = result.failed === 0;

    return jsonResponse(result, 200, origin || undefined);
  } catch (error) {
    console.error('Upload error:', error);
    return jsonResponse(
      {
        success: false,
        error: 'Failed to process upload',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
      origin || undefined
    );
  }
}
