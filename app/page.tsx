// app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface CostSummary {
  summary: {
    total_cost: string;
    total_queries: number;
    alert_threshold?: string;
  };
  cost_by_user: Array<{
    user_name: string;
    total_cost: string;
    query_count: number;
  }>;
  daily_trend: Array<{
    date: string;
    total_cost: string;
  }>;
  top_queries: Array<{
    query_id: string;
    user_name: string;
    warehouse_name: string;
    warehouse_size: string;
    cost_usd: string;
    execution_time_ms: number;
    start_time: string;
    query_preview: string;
  }>;
  expensive_queries_alert: Array<{
    query_id: string;
    user_name: string;
    cost_usd: string;
    start_time: string;
    query_preview: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<CostSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/cost-summary');
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch data');
      }

      setData(result);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage('Syncing queries from Snowflake...');
    try {
      const response = await fetch('/api/sync-queries', {
        method: 'POST',
      });
      const result = await response.json();
      if (response.ok) {
        setSyncMessage(`✅ Synced ${result.inserted} new queries!`);
        setTimeout(() => {
          fetchData();
          setSyncMessage('');
        }, 2000);
      } else {
        setSyncMessage(`❌ Error: ${result.error}`);
      }
    } catch (error: any) {
      setSyncMessage(`❌ Error: ${error.message}`);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-700">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl text-red-600 mb-4">Error loading dashboard</div>
          <div className="text-sm text-gray-600 mb-4">{error}</div>
          <button
            onClick={fetchData}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data || !data.summary || !data.daily_trend || !data.cost_by_user || !data.top_queries) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl text-gray-700 mb-4">No data available</div>
          <div className="text-sm text-gray-600 mb-4">
            Please add a Snowflake connection and sync queries first.
          </div>
          <Link
            href="/test-snowflake"
            className="bg-blue-600 text-white px-4 py-2 rounded inline-block hover:bg-blue-700"
          >
            Setup Connection
          </Link>
        </div>
      </div>
    );
  }

  const chartData = (data.daily_trend || []).map((item) => ({
    date: new Date(item.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    cost: parseFloat(item.total_cost),
  }));

  const userChartData = (data.cost_by_user || []).map((item) => ({
    user:
      item.user_name.length > 15
        ? item.user_name.substring(0, 15) + '...'
        : item.user_name,
    cost: parseFloat(item.total_cost),
    queries: item.query_count,
  }));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">
              ❄️ Snowflake Cost Tracker
            </h1>
            <div className="flex gap-3">
              <Link
                href="/settings"
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
              >
                ⚙️ Settings
              </Link>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
              >
                {syncing ? 'Syncing...' : '🔄 Sync Queries'}
              </button>
            </div>
          </div>
          {syncMessage && (
            <div className="mt-2 text-sm text-gray-600">{syncMessage}</div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">
              Total Cost (7 Days)
            </div>
            <div className="mt-2 text-3xl font-bold text-blue-600">
              ${data.summary.total_cost || '0.00'}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">Total Queries</div>
            <div className="mt-2 text-3xl font-bold text-gray-900">
              {(data.summary.total_queries || 0).toLocaleString()}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-500">
              Expensive Alerts
            </div>
            <div className="mt-2 text-3xl font-bold text-red-600">
              {(data.expensive_queries_alert || []).length}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Queries over ${data.summary.alert_threshold || '1.00'}
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Daily Cost Trend */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Daily Cost Trend
            </h2>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${value}`} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="cost"
                    stroke="#2563eb"
                    strokeWidth={2}
                    name="Cost (USD)"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-400">
                No data available
              </div>
            )}
          </div>

          {/* Cost by User */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Cost by User (Top 5)
            </h2>
            {userChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={userChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="user" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${value}`} />
                  <Legend />
                  <Bar dataKey="cost" fill="#3b82f6" name="Cost (USD)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-400">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Top Expensive Queries Table */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Top 10 Most Expensive Queries
            </h2>
          </div>
          {(data.top_queries || []).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Warehouse
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Size
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Cost
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Query Preview
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.top_queries.map((query) => (
                    <tr key={query.query_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {query.user_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {query.warehouse_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {query.warehouse_size}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                        ${query.cost_usd}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {(query.execution_time_ms / 1000).toFixed(2)}s
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(query.start_time).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                        {query.query_preview || '(system query)'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-400">No queries found</div>
          )}
        </div>

        {/* Expensive Queries Alert */}
        {(data.expensive_queries_alert || []).length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-red-800 mb-4">
              ⚠️ Expensive Query Alerts ({data.expensive_queries_alert.length})
            </h2>
            <p className="text-sm text-red-600 mb-3">
              Queries exceeding ${data.summary.alert_threshold || '1.00'}
            </p>
            <div className="space-y-3">
              {data.expensive_queries_alert.slice(0, 5).map((query) => (
                <div
                  key={query.query_id}
                  className="bg-white rounded p-3 border border-red-200"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">
                        {query.user_name} • ${query.cost_usd}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {new Date(query.start_time).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-600 mt-2 font-mono">
                        {query.query_preview || '(system query)'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}