import { useQuery } from 'react-query';
import { feedbackApi } from '../services/api';
import { MessageSquare, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery('feedbackStats', () =>
    feedbackApi.getStats().then((res) => res.data)
  );

  const { data: recentFeedback, isLoading: feedbackLoading } = useQuery('recentFeedback', () =>
    feedbackApi.getAll({ limit: 5 }).then((res) => res.data.feedback)
  );

  if (statsLoading || feedbackLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const sentiment = stats?.sentiment || { total: 0, positive: 0, negative: 0, neutral: 0 };
  const categories = stats?.categories || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">
          Overview of your feedback collection and insights
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MessageSquare className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Feedback</dt>
                  <dd className="text-lg font-medium text-gray-900">{sentiment.total}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-6 w-6 text-green-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Positive</dt>
                  <dd className="text-lg font-medium text-green-600">{sentiment.positive}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingDown className="h-6 w-6 text-red-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Negative</dt>
                  <dd className="text-lg font-medium text-red-600">{sentiment.negative}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Minus className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Neutral</dt>
                  <dd className="text-lg font-medium text-gray-600">{sentiment.neutral}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Categories */}
      {categories.length > 0 && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Feedback by Category</h2>
          <div className="space-y-3">
            {categories.map((cat: any) => (
              <div key={cat.category || 'uncategorized'} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  {cat.category || 'Uncategorized'}
                </span>
                <span className="text-sm font-medium text-gray-900">{cat.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Feedback */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-900">Recent Feedback</h2>
          <Link
            to="/feedback"
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            View all
          </Link>
        </div>
        <div className="divide-y divide-gray-200">
          {recentFeedback && recentFeedback.length > 0 ? (
            recentFeedback.map((item: any) => (
              <div key={item.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {item.title || 'Untitled Feedback'}
                    </p>
                    <p className="mt-1 text-sm text-gray-500 line-clamp-2">{item.content}</p>
                    <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                      <span>{item.url}</span>
                      <span>{format(new Date(item.created_at), 'MMM d, yyyy')}</span>
                      {item.category && (
                        <span className="px-2 py-1 bg-gray-100 rounded">{item.category}</span>
                      )}
                      {item.sentiment && (
                        <span
                          className={`px-2 py-1 rounded ${
                            item.sentiment === 'positive'
                              ? 'bg-green-100 text-green-800'
                              : item.sentiment === 'negative'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {item.sentiment}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="px-6 py-8 text-center text-sm text-gray-500">
              No feedback yet. Start collecting feedback using the browser extension!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

