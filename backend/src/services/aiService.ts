/**
 * AI Service for generating insights from feedback
 * 
 * This service can be integrated with OpenAI, Anthropic, or other AI providers.
 * For now, it provides a mock implementation that demonstrates the structure.
 */

interface FeedbackItem {
  id: number;
  content: string;
  category?: string | null;
  sentiment?: string | null;
  url?: string;
  created_at?: string;
}

interface Insights {
  summary: string;
  themes: string[];
  recommendations: string[];
}

/**
 * Generate AI-powered insights from feedback data
 * 
 * In production, this would call an AI API like OpenAI:
 * - Use GPT-4 or similar for analysis
 * - Process feedback in batches
 * - Cache results for performance
 */
export async function generateInsights(feedback: FeedbackItem[]): Promise<Insights> {
  // Check if OpenAI API key is configured
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey && apiKey !== 'your-openai-api-key-here') {
    return generateInsightsWithOpenAI(feedback, apiKey);
  }

  // Fallback to mock implementation
  return generateMockInsights(feedback);
}

/**
 * Generate insights using OpenAI API
 */
async function generateInsightsWithOpenAI(
  feedback: FeedbackItem[],
  apiKey: string
): Promise<Insights> {
  try {
    // Prepare feedback text for analysis
    const feedbackText = feedback
      .map(f => `[${f.sentiment || 'neutral'}] ${f.content}`)
      .join('\n\n');

    const prompt = `Analyze the following user feedback and provide:
1. A concise summary (2-3 sentences)
2. Key themes (3-5 bullet points)
3. Actionable recommendations (3-5 bullet points)

Feedback:
${feedbackText}

Format your response as JSON:
{
  "summary": "...",
  "themes": ["...", "..."],
  "recommendations": ["...", "..."]
}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are an expert product analyst. Analyze user feedback and provide actionable insights.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    // Parse JSON response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    // Fallback if JSON parsing fails
    return generateMockInsights(feedback);
  } catch (error) {
    console.error('Error calling OpenAI API:', error);
    // Fallback to mock on error
    return generateMockInsights(feedback);
  }
}

/**
 * Generate mock insights (used when AI API is not configured)
 */
function generateMockInsights(feedback: FeedbackItem[]): Insights {
  const total = feedback.length;
  const positive = feedback.filter(f => f.sentiment === 'positive').length;
  const negative = feedback.filter(f => f.sentiment === 'negative').length;
  const neutral = feedback.filter(f => f.sentiment === 'neutral').length;

  // Extract common words/phrases
  const categories = feedback
    .map(f => f.category)
    .filter((c): c is string => c !== null && c !== undefined);

  const categoryCounts = categories.reduce((acc, cat) => {
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topCategory = Object.entries(categoryCounts)
    .sort(([, a], [, b]) => b - a)[0]?.[0] || 'General';

  const summary = `Analyzed ${total} feedback items. Sentiment distribution: ${positive} positive, ${negative} negative, ${neutral} neutral. Most common category: ${topCategory}.`;

  const themes = [
    `Feedback spans ${Object.keys(categoryCounts).length} different categories`,
    `${Math.round((positive / total) * 100)}% of feedback is positive`,
    `Most feedback relates to: ${topCategory}`,
    'Users are actively engaging with the product',
    'There are opportunities for improvement in several areas'
  ];

  const recommendations = [
    `Focus on addressing concerns in the ${topCategory} category`,
    negative > 0 ? 'Prioritize fixing issues mentioned in negative feedback' : 'Maintain current positive sentiment',
    'Consider implementing features requested in user feedback',
    'Continue monitoring feedback trends over time',
    'Engage with users who provided detailed feedback'
  ];

  return {
    summary,
    themes: themes.slice(0, 5),
    recommendations: recommendations.slice(0, 5)
  };
}

