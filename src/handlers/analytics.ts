import { Env } from '../db/types';
import { getAnalytics } from '../db/queries';
import { jsonResponse } from '../utils/cors';

// Handle GET /api/analytics
export async function handleGetAnalytics(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');

  try {
    const analytics = await getAnalytics(env.DB);

    return jsonResponse(
      {
        success: true,
        data: analytics,
      },
      200,
      origin || undefined
    );
  } catch (error) {
    console.error('Get analytics error:', error);
    return jsonResponse(
      {
        success: false,
        error: 'Failed to retrieve analytics',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
      origin || undefined
    );
  }
}
