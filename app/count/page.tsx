'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, CheckCircle2, Clock, XCircle, ClipboardList } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { supabase } from '@/lib/supabase';
import { formatDateTime } from '@/lib/utils';
import type { InventoryCount } from '@/lib/types';

const statusIcon: Record<string, React.ReactNode> = {
  in_progress: <Clock className="w-4 h-4 text-amber-400" />,
  completed: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
  cancelled: <XCircle className="w-4 h-4 text-gray-500" />,
};

const statusBadge: Record<string, string> = {
  in_progress: 'badge-amber',
  completed: 'badge-green',
  cancelled: 'badge-gray',
};

export default function CountPage() {
  const [counts, setCounts] = useState<InventoryCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('inventory_counts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setCounts((data ?? []) as InventoryCount[]);
        setLoading(false);
      });
  }, []);

  return (
    <AppShell>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Inventory Counts</h1>
          <p className="page-subtitle">Track and manage count sessions</p>
        </div>
        <Link href="/count/new" className="btn btn-primary">
          <Plus className="w-4 h-4" />
          New Count
        </Link>
      </div>

      {/* In-progress banner */}
      {counts.filter((c) => c.status === 'in_progress').length > 0 && (
        <div className="alert alert-warning mb-5">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            You have {counts.filter((c) => c.status === 'in_progress').length} count session(s) in progress.{' '}
            <Link href={`/count/${counts.find((c) => c.status === 'in_progress')?.id}`} className="underline font-medium">
              Resume →
            </Link>
          </span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      ) : counts.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">📋</p>
          <p className="empty-title">No count sessions yet</p>
          <p className="empty-text mb-4">Start your first inventory count</p>
          <Link href="/count/new" className="btn btn-primary">
            <Plus className="w-4 h-4" />
            New Count
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Session</th>
                <th>Type</th>
                <th>Status</th>
                <th>Started</th>
                <th>Completed</th>
                <th>Counted By</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {counts.map((count) => (
                <tr key={count.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-gray-500 shrink-0" />
                      <span className="font-mono text-xs text-gray-500">
                        {count.id.slice(0, 8)}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${count.count_type === 'full' ? 'badge-blue' : 'badge-purple'}`}>
                      {count.count_type === 'full' ? 'Full Count' : 'Daily Check'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${statusBadge[count.status]}`}>
                      <span className="flex items-center gap-1">
                        {statusIcon[count.status]}
                        {count.status.replace('_', ' ')}
                      </span>
                    </span>
                  </td>
                  <td className="text-gray-400 text-xs">{formatDateTime(count.started_at)}</td>
                  <td className="text-gray-400 text-xs">
                    {count.completed_at ? formatDateTime(count.completed_at) : '—'}
                  </td>
                  <td className="text-gray-400">{count.counted_by_name ?? '—'}</td>
                  <td className="text-center">
                    <Link
                      href={`/count/${count.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      {count.status === 'in_progress' ? 'Resume' : 'View'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
