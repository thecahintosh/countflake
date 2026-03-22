'use client';

import { useState } from 'react';

export default function TestSnowflakePage() {
  const [formData, setFormData] = useState({
    user_email: 'test@example.com',
    account_name: '',
    username: '',
    password: '',
    credit_price: '3.00',
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveConnection = async () => {
    setLoading(true);
    setMessage('Testing connection...');

    try {
      const response = await fetch('/api/connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(`✅ Success: ${data.message}`);
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncQueries = async () => {
    setLoading(true);
    setMessage('Syncing queries from Snowflake...');

    try {
      const response = await fetch('/api/sync-queries', {
        method: 'POST',
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(
          `✅ ${data.message}\n\nTotal fetched: ${data.total_fetched}\nInserted: ${data.inserted}\nSkipped (duplicates): ${data.skipped}`
        );
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error: any) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold mb-6">Test Snowflake Connection</h1>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              className="w-full border rounded px-3 py-2 text-black"
              value={formData.user_email}
              onChange={(e) =>
                setFormData({ ...formData, user_email: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Account Name
            </label>
            <input
              type="text"
              className="w-full border rounded px-3 py-2 text-black"
              placeholder="e.g., abc12345.us-east-1"
              value={formData.account_name}
              onChange={(e) =>
                setFormData({ ...formData, account_name: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              Find this in your Snowflake URL: https://[ACCOUNT_NAME].snowflakecomputing.com
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Username</label>
            <input
              type="text"
              className="w-full border rounded px-3 py-2 text-black"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input
              type="password"
              className="w-full border rounded px-3 py-2 text-black"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Credit Price (USD)
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full border rounded px-3 py-2 text-black"
              value={formData.credit_price}
              onChange={(e) =>
                setFormData({ ...formData, credit_price: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              Typical range: $2-4 per credit. Check your Snowflake contract.
            </p>
          </div>

          <button
            onClick={handleSaveConnection}
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? 'Testing...' : '1. Save & Test Connection'}
          </button>

          <button
            onClick={handleSyncQueries}
            disabled={loading}
            className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            {loading ? 'Syncing...' : '2. Sync Query History'}
          </button>

          {message && (
            <div className="mt-4 p-4 bg-gray-100 rounded whitespace-pre-wrap font-mono text-sm text-black">
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}