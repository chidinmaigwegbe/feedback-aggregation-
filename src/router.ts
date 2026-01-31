import { Env } from './db/types';
import { handleUpload } from './handlers/upload';
import {
  handleGetFeedback,
  handleGetFeedbackById,
  handleDeleteAllFeedback,
} from './handlers/feedback';
import { handleGetAnalytics } from './handlers/analytics';
import { handleChat } from './handlers/chat';
import { handleOptions, jsonResponse } from './utils/cors';

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const origin = request.headers.get('Origin');

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    return handleOptions(request);
  }

  // API Routes
  if (path === '/api/upload' && method === 'POST') {
    return handleUpload(request, env);
  }

  if (path === '/api/feedback' && method === 'GET') {
    return handleGetFeedback(request, env);
  }

  if (path.match(/^\/api\/feedback\/\d+$/) && method === 'GET') {
    const id = path.split('/').pop()!;
    return handleGetFeedbackById(request, env, id);
  }

  if (path === '/api/feedback' && method === 'DELETE') {
    return handleDeleteAllFeedback(request, env);
  }

  if (path === '/api/analytics' && method === 'GET') {
    return handleGetAnalytics(request, env);
  }

  if (path === '/api/chat' && method === 'POST') {
    return handleChat(request, env);
  }

  // Health check
  if (path === '/health' || path === '/') {
    return jsonResponse(
      {
        status: 'healthy',
        service: 'Feedback Aggregation API',
        timestamp: new Date().toISOString(),
      },
      200,
      origin || undefined
    );
  }

  // 404 Not Found
  return jsonResponse(
    {
      error: 'Not Found',
      path,
      method,
    },
    404,
    origin || undefined
  );
}
