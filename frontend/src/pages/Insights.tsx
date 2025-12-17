import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { insightsApi } from '../services/api';
import { Sparkles, RefreshCw, Calendar } from 'lucide-react';
import { format } from 'date-fns';

export default function Insights() {
  const [generating, setGenerating] = useState(false);
  const queryClient = useQueryClient();

  const { data: insights, isLoading } = useQuery('insights', () =>
    insightsApi.getAll().then((res) => res.data)
  );

  const generateMutation = useMutation(
    (data?: { feedbackIds?: number[]; timeframe?: number }) =>
      insightsApi.generate(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('insights');
        setGenerating(false);
      },
      onError: () => {
        setGenerating(false);
      },
    }
  );

  const handleGenerate = async () => {
    setGenerating(true);
    await generateMutation.mutateAsync({ timeframe: 30 });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Insights</h1>
          <p className="mt-2 text-sm text-gray-600">
            AI-powered analysis of your feedback data
          </p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
        >
          {generating ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate Insights
            </>
          )}
        </button>
      </div>

      {insights && insights.length > 0 ? (
        <div className="space-y-6">
          {insights.map((insight: any) => {
            const themes = typeof insight.themes === 'string' 
              ? JSON.parse(insight.themes) 
              : insight.themes || [];
            const recommendations = typeof insight.recommendations === 'string'
              ? JSON.parse(insight.recommendations)
              : insight.recommendations || [];

            return (
              <div key={insight.id} className="bg-white shadow rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <Sparkles className="h-5 w-5 text-primary-600 mr-2" />
                    <h2 className="text-lg font-medium text-gray-900">Insight Analysis</h2>
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <Calendar className="h-4 w-4 mr-1" />
                    {format(new Date(insight.created_at), 'MMM d, yyyy HH:mm')}
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Summary */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-2">Summary</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">{insight.summary}</p>
                  </div>

                  {/* Themes */}
                  {themes.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-2">Key Themes</h3>
                      <ul className="list-disc list-inside space-y-1">
                        {themes.map((theme: string, idx: number) => (
                          <li key={idx} className="text-sm text-gray-600">{theme}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommendations */}
                  {recommendations.length > 0 && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-2">
                        Recommendations
                      </h3>
                      <ul className="list-disc list-inside space-y-1">
                        {recommendations.map((rec: string, idx: number) => (
                          <li key={idx} className="text-sm text-gray-600">{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg p-12 text-center">
          <Sparkles className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-sm font-medium text-gray-900">No insights yet</h3>
          <p className="mt-2 text-sm text-gray-500">
            Generate AI-powered insights from your feedback data to discover patterns and
            actionable recommendations.
          </p>
          <div className="mt-6">
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
            >
              {generating ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Your First Insight
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

