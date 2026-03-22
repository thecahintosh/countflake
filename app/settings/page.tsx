// app/settings/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    credit_price_usd: '3.00',
    alert_threshold_usd: '1.00',
    alert_email: '',
  });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      const data = await response.json();
      if (data.settings) {
        setSettings({
          credit_price_usd: data.settings.credit_price_usd || '3.00',
          alert_threshold_usd: data.settings.alert_threshold_usd || '1.00',
          alert_email: data.settings.alert_email || '',
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (key: string, value: string) => {
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });

      if (response.ok) {
        setMessage('✅ Settings saved!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('❌ Failed to save settings');
      }
    } catch (error) {
      setMessage('❌ Error saving settings');
    }
  };

  const handleSaveAll = async () => {
    setMessage('Saving...');
    await handleSave('credit_price_usd', settings.credit_price_usd);
    await handleSave('alert_threshold_usd', settings.alert_threshold_usd);
    await handleSave('alert_email', settings.alert_email);
    setMessage('✅ All settings saved!');
    setTimeout(() => setMessage(''), 3000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">⚙️ Settings</h1>
            <Link
              href="/"
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow p-6 space-y-6">
          {/* Credit Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Credit Price (USD)
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black"
              value={settings.credit_price_usd}
              onChange={(e) =>
                setSettings({ ...settings, credit_price_usd: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              How much you pay per Snowflake credit (typically $2-4)
            </p>
          </div>

          {/* Alert Threshold */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Alert Threshold (USD)
            </label>
            <input
              type="number"
              step="0.01"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black"
              value={settings.alert_threshold_usd}
              onChange={(e) =>
                setSettings({ ...settings, alert_threshold_usd: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              Get alerted when a single query costs more than this amount
            </p>
          </div>

          {/* Alert Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Alert Email
            </label>
            <input
              type="email"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-black"
              placeholder="your@email.com"
              value={settings.alert_email}
              onChange={(e) =>
                setSettings({ ...settings, alert_email: e.target.value })
              }
            />
            <p className="text-xs text-gray-500 mt-1">
              Email address to receive alerts (feature coming soon)
            </p>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSaveAll}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition"
          >
            Save Settings
          </button>

          {message && (
            <div className="mt-4 p-3 bg-gray-100 rounded text-center text-sm">
              {message}
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">💡 How it works</h3>
          <ul className="text-sm text-blue-800 space-y-2">
            <li>
              • <strong>Credit Price:</strong> Used to calculate cost in dollars from Snowflake credits
            </li>
            <li>
              • <strong>Alert Threshold:</strong> Queries exceeding this cost will appear in the alerts section
            </li>
            <li>
              • <strong>Email Alerts:</strong> Will be enabled in the next update (Phase 8)
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}