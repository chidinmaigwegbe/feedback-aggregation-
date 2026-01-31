import { Env } from '../db/types';
import { getFeedback, getFeedbackById, deleteAllFeedback } from '../db/queries';
import { jsonResponse } from '../utils/cors';

// Handle GET /api/feedback
export async function handleGetFeedback(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');

  try {
    const url = new URL(request.url);
    const sentiment = url.searchParams.get('sentiment') || undefined;
    const category = url.searchParams.get('category') || undefined;
    const start_date = url.searchParams.get('start_date') || undefined;
    const end_date = url.searchParams.get('end_date') || undefined;
    const limit = url.searchParams.get('limit')
      ? parseInt(url.searchParams.get('limit')!)
      : 100;
    const offset = url.searchParams.get('offset')
      ? parseInt(url.searchParams.get('offset')!)
      : 0;

    const feedback = await getFeedback(env.DB, {
      sentiment,
      category,
      start_date,
      end_date,
      limit,
      offset,
    });

    return jsonResponse(
      {
        success: true,
        count: feedback.length,
        data: feedback,
      },
      200,
      origin || undefined
    );
  } catch (error) {
    console.error('Get feedback error:', error);
    return jsonResponse(
      {
        success: false,
        error: 'Failed to retrieve feedback',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
      origin || undefined
    );
  }
}

// Handle GET /api/feedback/:id
export async function handleGetFeedbackById(
  request: Request,
  env: Env,
  id: string
): Promise<Response> {
  const origin = request.headers.get('Origin');

  try {
    const feedbackId = parseInt(id);
    if (isNaN(feedbackId)) {
      return jsonResponse(
        { success: false, error: 'Invalid feedback ID' },
        400,
        origin || undefined
      );
    }

    const feedback = await getFeedbackById(env.DB, feedbackId);

    if (!feedback) {
      return jsonResponse(
        { success: false, error: 'Feedback not found' },
        404,
        origin || undefined
      );
    }

    return jsonResponse(
      {
        success: true,
        data: feedback,
      },
      200,
      origin || undefined
    );
  } catch (error) {
    console.error('Get feedback by ID error:', error);
    return jsonResponse(
      {
        success: false,
        error: 'Failed to retrieve feedback',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
      origin || undefined
    );
  }
}

// Handle DELETE /api/feedback (delete all - for testing)
export async function handleDeleteAllFeedback(
  request: Request,
  env: Env
): Promise<Response> {
  const origin = request.headers.get('Origin');

  try {
    await deleteAllFeedback(env.DB);

    return jsonResponse(
      {
        success: true,
        message: 'All feedback deleted',
      },
      200,
      origin || undefined
    );
  } catch (error) {
    console.error('Delete feedback error:', error);
    return jsonResponse(
      {
        success: false,
        error: 'Failed to delete feedback',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
      origin || undefined
    );
  }
}
