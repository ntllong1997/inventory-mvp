'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Plus, Trash2, User } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { UserProfile, AppSetting } from '@/lib/types';

export default function SettingsPage() {
  const router = useRouter();
  const { isOwner } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isOwner) { router.replace('/dashboard'); return; }
    Promise.all([
      supabase.from('app_settings').select('*'),
      supabase.from('user_profiles').select('*').order('role'),
    ]).then(([settingsRes, usersRes]) => {
      const map: Record<string, string> = {};
      (settingsRes.data ?? []).forEach((s: AppSetting) => {
        if (s.value !== null) map[s.key] = s.value;
      });
      setSettings(map);
      setUsers((usersRes.data ?? []) as UserProfile[]);
      setLoading(false);
    });
  }, [isOwner, router]);

  const saveSettings = async () => {
    setSaving(true);
    for (const [key, value] of Object.entries(settings)) {
      await supabase
        .from('app_settings')
        .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleUserRole = async (user: UserProfile) => {
    const newRole = user.role === 'owner' ? 'manager' : 'owner';
    await supabase.from('user_profiles').update({ role: newRole }).eq('id', user.id);
    setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, role: newRole } : u));
  };

  const toggleUserActive = async (user: UserProfile) => {
    await supabase.from('user_profiles').update({ active: !user.active }).eq('id', user.id);
    setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, active: !u.active } : u));
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure your store and manage users</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Store settings */}
        <div className="card">
          <h2 className="font-semibold text-gray-100 mb-5">Store Settings</h2>
          <div className="space-y-4">
            <div className="form-group">
              <label className="form-label">Store Name</label>
              <input
                type="text"
                value={settings.store_name ?? ''}
                onChange={(e) => setSettings((s) => ({ ...s, store_name: e.target.value }))}
                className="input"
                placeholder="My Bubble Tea Shop"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Currency</label>
              <select
                value={settings.currency ?? 'USD'}
                onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}
                className="input"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
                <option value="SGD">SGD ($)</option>
                <option value="MYR">MYR (RM)</option>
                <option value="VND">VND (₫)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Timezone</label>
              <select
                value={settings.timezone ?? 'America/New_York'}
                onChange={(e) => setSettings((s) => ({ ...s, timezone: e.target.value }))}
                className="input"
              >
                <option value="America/New_York">Eastern Time</option>
                <option value="America/Chicago">Central Time</option>
                <option value="America/Denver">Mountain Time</option>
                <option value="America/Los_Angeles">Pacific Time</option>
                <option value="Asia/Saigon">Vietnam (ICT)</option>
                <option value="Asia/Kuala_Lumpur">Malaysia (MYT)</option>
                <option value="Asia/Singapore">Singapore (SGT)</option>
                <option value="Australia/Sydney">Sydney (AEDT)</option>
              </select>
            </div>

            <button
              onClick={saveSettings}
              disabled={saving}
              className="btn btn-primary"
            >
              {saving ? (
                <><span className="spinner w-4 h-4" /> Saving…</>
              ) : saved ? (
                <><span>✓</span> Saved!</>
              ) : (
                <><Save className="w-4 h-4" /> Save Settings</>
              )}
            </button>
          </div>
        </div>

        {/* Users */}
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-gray-100">Users</h2>
            <p className="text-xs text-gray-500">Manage in Supabase Auth dashboard</p>
          </div>

          {users.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-gray-500">No users found</p>
              <p className="text-xs text-gray-600 mt-1">
                Create users in Supabase Auth then add a row to user_profiles
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {users.map((user) => (
                <div
                  key={user.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border ${
                    user.active ? 'border-gray-700 bg-gray-900' : 'border-gray-700/50 bg-gray-900/50 opacity-60'
                  }`}
                >
                  <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-200 truncate">
                      {user.full_name ?? user.email}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleUserRole(user)}
                      className={`badge cursor-pointer hover:opacity-80 ${user.role === 'owner' ? 'badge-amber' : 'badge-blue'}`}
                    >
                      {user.role}
                    </button>
                    <button
                      onClick={() => toggleUserActive(user)}
                      className={`badge cursor-pointer hover:opacity-80 ${user.active ? 'badge-green' : 'badge-gray'}`}
                    >
                      {user.active ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 p-3 bg-gray-900 rounded-lg border border-gray-700">
            <p className="text-xs text-gray-500 font-medium mb-1">Adding new users:</p>
            <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
              <li>Create the user in Supabase Auth dashboard</li>
              <li>Copy their User ID (UUID)</li>
              <li>
                Run: <code className="bg-gray-800 px-1 rounded text-gray-400">INSERT INTO user_profiles (id, email, full_name, role) VALUES (&#39;&lt;uuid&gt;&#39;, &#39;email&#39;, &#39;Name&#39;, &#39;manager&#39;);</code>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
