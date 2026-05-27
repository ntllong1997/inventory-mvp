'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { CountType } from '@/lib/types';

export default function NewCountPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const [countType, setCountType] = useState<CountType>('full');
  const [name, setName] = useState(profile?.full_name ?? profile?.email ?? '');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Counted by name is required');

    setSaving(true);
    setError('');

    // Create count session
    const { data: countData, error: countErr } = await supabase
      .from('inventory_counts')
      .insert({
        count_type: countType,
        status: 'in_progress',
        counted_by_name: name.trim(),
        notes: notes.trim() || null,
      })
      .select()
      .single();

    if (countErr || !countData) {
      setError(countErr?.message ?? 'Failed to create count');
      setSaving(false);
      return;
    }

    // Pre-populate count items from active inventory
    const { data: items } = await supabase
      .from('inventory_items')
      .select('id, current_quantity')
      .eq('active', true)
      .is('deleted_at', null)
      .order('name');

    if (items && items.length > 0) {
      const countItems = items.map((item) => ({
        count_id: countData.id,
        inventory_item_id: item.id,
        expected_quantity: item.current_quantity,
        counted_quantity: null,
      }));

      await supabase.from('inventory_count_items').insert(countItems);
    }

    router.push(`/count/${countData.id}`);
  };

  return (
    <AppShell>
      <div className="page-header">
        <h1 className="page-title">New Count Session</h1>
        <p className="page-subtitle">Start a new inventory count</p>
      </div>

      <div className="max-w-lg">
        <div className="card">
          <form onSubmit={handleCreate} className="space-y-5">
            {/* Count type */}
            <div className="form-group">
              <label className="form-label">Count Type</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    value: 'full' as CountType,
                    label: 'Full Count',
                    desc: 'All active inventory items',
                    emoji: '📦',
                  },
                  {
                    value: 'daily' as CountType,
                    label: 'Daily Check',
                    desc: 'Quick critical items check',
                    emoji: '⚡',
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCountType(opt.value)}
                    className={`flex flex-col items-start p-4 rounded-lg border-2 transition-all text-left ${
                      countType === opt.value
                        ? 'border-amber-500 bg-amber-500/5'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <span className="text-2xl mb-2">{opt.emoji}</span>
                    <span className="text-sm font-semibold text-gray-100">{opt.label}</span>
                    <span className="text-xs text-gray-500 mt-0.5">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Counted By *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="Your name"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input"
                rows={2}
                placeholder="Optional session notes"
              />
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="flex items-center gap-3">
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? (
                  <><span className="spinner w-4 h-4" /> Creating…</>
                ) : (
                  'Start Count Session'
                )}
              </button>
              <button type="button" onClick={() => router.back()} className="btn btn-ghost">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
