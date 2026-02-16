'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase, AuditLog } from '@/lib/supabase';
import Navigation from '@/components/Navigation';
import { useRouter } from 'next/navigation';

export default function AuditPage() {
  const { mode } = useAuth();
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState<string>('all');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (mode !== 'manager') {
      router.push('/');
      return;
    }
    loadLogs();
  }, [mode, entityType, startDate, endDate]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('audit_log')
        .select('*')
        .gte('changed_at', `${startDate}T00:00:00`)
        .lte('changed_at', `${endDate}T23:59:59`)
        .order('changed_at', { ascending: false })
        .limit(100);

      if (entityType !== 'all') {
        query = query.eq('entity_type', entityType);
      }

      const { data } = await query;
      if (data) setLogs(data);
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatAction = (action: string) => {
    const colors = {
      create: 'bg-green-100 text-green-700',
      update: 'bg-blue-100 text-blue-700',
      delete: 'bg-red-100 text-red-700',
    };
    return (
      <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${colors[action as keyof typeof colors] || 'bg-slate-100 text-slate-700'}`}>
        {action}
      </span>
    );
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <div className="flex items-center justify-center h-screen">
          <div className="text-slate-600">Loading...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Audit Log</h1>
          <p className="text-slate-600">Track all changes to inventory data</p>
        </div>

        <div className="card mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Entity Type</label>
              <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className="input">
                <option value="all">All</option>
                <option value="ingredient">Ingredients</option>
                <option value="daily_count">Daily Counts</option>
                <option value="restock">Restocks</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input"
              />
            </div>
            <div className="flex items-end">
              <button onClick={loadLogs} className="btn btn-primary w-full">
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="mb-4 text-sm text-slate-600">
            Showing {logs.length} most recent entries
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Entity Type</th>
                  <th>Action</th>
                  <th>Field</th>
                  <th>Old Value</th>
                  <th>New Value</th>
                  <th>Changed By</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="text-sm">
                      {new Date(log.changed_at).toLocaleString()}
                    </td>
                    <td>
                      <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded">
                        {log.entity_type}
                      </span>
                    </td>
                    <td>{formatAction(log.action)}</td>
                    <td className="text-sm">{log.field || '—'}</td>
                    <td className="text-sm text-slate-600">{log.old_value || '—'}</td>
                    <td className="text-sm text-slate-900 font-medium">{log.new_value || '—'}</td>
                    <td>{log.changed_by}</td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-500">
                      No audit logs found for the selected filters
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
