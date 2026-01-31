import { Env } from '../db/types';
import { jsonResponse } from '../utils/cors';

export async function handleChat(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');

  try {
    const { query, feedbackData, analytics } = await request.json();

    if (!query) {
      return jsonResponse(
        { error: 'Query is required' },
        400,
        origin || undefined
      );
    }

    // Prepare context for the AI
    const context = {
      total_feedback: feedbackData?.length || 0,
      sentiment_breakdown: analytics?.sentiment_breakdown || {},
      category_breakdown: analytics?.category_breakdown || {},
      recent_feedback: feedbackData?.slice(0, 10) || []
    };

    // Create a detailed prompt for the AI
    const prompt = `Data Overview:
- Total: ${context.total_feedback} | Positive: ${context.sentiment_breakdown.positive || 0} | Negative: ${context.sentiment_breakdown.negative || 0} | Neutral: ${context.sentiment_breakdown.neutral || 0}

Categories: ${Object.entries(context.category_breakdown)
  .map(([cat, count]) => `${cat}: ${count}`)
  .join(', ')}

Recent Samples:
${context.recent_feedback
  .slice(0, 5)
  .map((f: any, i: number) =>
    `${i + 1}. [${f.sentiment}/${f.category}] "${f.feedback_text.substring(0, 80)}..."`)
  .join('\n')}

Question: ${query}

Answer in 2-3 sentences max. Be direct and data-focused.`;

    // Call Workers AI with Llama model
    const aiResponse = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
      messages: [
        {
          role: 'system',
          content: 'You are a concise data analyst. Answer in 2-3 sentences maximum. Use bullet points for lists. Be direct and include specific numbers.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 150
    });

    // Extract the response text
    let responseText = '';
    if (aiResponse && typeof aiResponse === 'object') {
      if ('response' in aiResponse) {
        responseText = aiResponse.response;
      } else if ('result' in aiResponse) {
        responseText = aiResponse.result?.response || '';
      }
    }

    if (!responseText) {
      throw new Error('No response from AI model');
    }

    return jsonResponse(
      {
        answer: responseText,
        model: '@cf/meta/llama-3.1-8b-instruct'
      },
      200,
      origin || undefined
    );
  } catch (error) {
    console.error('Chat error:', error);
    return jsonResponse(
      {
        error: 'Failed to process chat query',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
      origin || undefined
    );
  }
}
