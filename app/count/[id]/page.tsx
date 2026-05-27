'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Search,
  ScanLine,
  ChevronDown,
  ChevronUp,
  Save,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatNumber } from '@/lib/utils';
import type { InventoryCount, InventoryCountItem, InventoryItem } from '@/lib/types';

interface CountRow extends InventoryCountItem {
  inventory_items: InventoryItem & { inventory_categories?: { name: string; color: string } | null };
}

export default function CountSessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { profile, isOwner } = useAuth();

  const [session, setSession] = useState<InventoryCount | null>(null);
  const [rows, setRows] = useState<CountRow[]>([]);
  const [localCounts, setLocalCounts] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const inputRefs = useRef<Record<string, HTMLInputElement>>({});

  const loadData = useCallback(async () => {
    if (!id) return;
    const [sessionRes, rowsRes] = await Promise.all([
      supabase.from('inventory_counts').select('*').eq('id', id).single(),
      supabase
        .from('inventory_count_items')
        .select('*, inventory_items(*, inventory_categories(name, color))')
        .eq('count_id', id)
        .order('inventory_items(name)'),
    ]);

    setSession(sessionRes.data as InventoryCount);

    const rowData = (rowsRes.data ?? []) as CountRow[];
    setRows(rowData);

    // Initialize local state from existing counted_quantity values
    const local: Record<string, string> = {};
    rowData.forEach((r) => {
      if (r.counted_quantity !== null && r.counted_quantity !== undefined) {
        local[r.id] = String(r.counted_quantity);
      }
    });
    setLocalCounts(local);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCountChange = (rowId: string, value: string) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setLocalCounts((prev) => ({ ...prev, [rowId]: value }));
      setSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(rowId);
        return next;
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, rowId: string, idx: number) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      saveRow(rowId);
      // Focus next input
      const nextRow = filteredRows[idx + 1];
      if (nextRow) {
        inputRefs.current[nextRow.id]?.focus();
      }
    }
  };

  const saveRow = async (rowId: string) => {
    const value = localCounts[rowId];
    if (value === undefined || value === '') return;
    const qty = parseFloat(value);
    if (isNaN(qty)) return;

    await supabase
      .from('inventory_count_items')
      .update({ counted_quantity: qty })
      .eq('id', rowId);

    setSavedIds((prev) => new Set([...prev, rowId]));
  };

  const saveAll = async () => {
    setSaving(true);
    const updates = Object.entries(localCounts).filter(([, v]) => v !== '');
    for (const [rowId, value] of updates) {
      const qty = parseFloat(value);
      if (!isNaN(qty)) {
        await supabase
          .from('inventory_count_items')
          .update({ counted_quantity: qty })
          .eq('id', rowId);
      }
    }
    setSavedIds(new Set(Object.keys(localCounts)));
    setSaving(false);
  };

  const completeCount = async () => {
    if (!session || !id) return;
    setCompleting(true);

    // Save all first
    await saveAll();

    // Reload rows for latest data
    const { data: finalRows } = await supabase
      .from('inventory_count_items')
      .select('*, inventory_items(*)')
      .eq('count_id', id);

    // Apply corrections to inventory
    if (finalRows) {
      for (const row of finalRows) {
        if (row.counted_quantity === null) continue;
        const item = row.inventory_items;
        if (!item) continue;

        const delta = row.counted_quantity - item.current_quantity;
        if (Math.abs(delta) < 0.001) continue;

        await supabase
          .from('inventory_items')
          .update({ current_quantity: row.counted_quantity })
          .eq('id', item.id);

        await supabase.from('inventory_transactions').insert({
          inventory_item_id: item.id,
          transaction_type: 'count_correction',
          quantity_change: delta,
          quantity_before: item.current_quantity,
          quantity_after: row.counted_quantity,
          reference_id: id,
          reference_type: 'inventory_count',
          notes: `Count session ${id.slice(0, 8)} — correction`,
          created_by_name: profile?.full_name ?? profile?.email,
        });
      }
    }

    // Mark session completed
    await supabase
      .from('inventory_counts')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', id);

    router.push('/count');
  };

  const handleBarcodeScanned = (barcode: string) => {
    setShowScanner(false);
    setSearch(barcode);
    // Try to focus the matching item's input
    const match = rows.find((r) => r.inventory_items?.barcode === barcode);
    if (match) {
      setTimeout(() => inputRefs.current[match.id]?.focus(), 100);
    }
  };

  const filteredRows = rows.filter((r) => {
    if (!search) return true;
    const name = r.inventory_items?.name?.toLowerCase() ?? '';
    const barcode = r.inventory_items?.barcode ?? '';
    return name.includes(search.toLowerCase()) || barcode.includes(search);
  });

  const counted = rows.filter((r) => r.counted_quantity !== null || localCounts[r.id] !== undefined).length;
  const total = rows.length;
  const pct = total > 0 ? Math.round((counted / total) * 100) : 0;

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      </AppShell>
    );
  }

  if (!session) {
    return (
      <AppShell>
        <div className="empty-state">
          <p className="empty-icon">🔍</p>
          <p className="empty-title">Count session not found</p>
        </div>
      </AppShell>
    );
  }

  const isComplete = session.status === 'completed';

  return (
    <AppShell>
      {/* Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-start gap-3 justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`badge ${session.count_type === 'full' ? 'badge-blue' : 'badge-purple'}`}>
              {session.count_type === 'full' ? 'Full Count' : 'Daily Check'}
            </span>
            <span className={`badge ${isComplete ? 'badge-green' : 'badge-amber'}`}>
              {isComplete ? 'Completed' : 'In Progress'}
            </span>
          </div>
          <h1 className="page-title">Count Session</h1>
          <p className="page-subtitle">
            By {session.counted_by_name} · {counted}/{total} items counted ({pct}%)
          </p>
        </div>

        {!isComplete && (
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={saveAll} disabled={saving} className="btn btn-secondary">
              {saving ? <span className="spinner w-4 h-4" /> : <Save className="w-4 h-4" />}
              Save
            </button>
            <button
              onClick={completeCount}
              disabled={completing}
              className="btn btn-primary"
            >
              {completing ? <span className="spinner w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              Complete
            </button>
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
          <span>{counted} of {total} items</span>
          <span>{pct}%</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
          <div
            className="bg-amber-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Search + Scanner */}
      {!isComplete && (
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search or scan barcode…"
              className="input pl-9"
              autoFocus
            />
          </div>
          <button
            onClick={() => setShowScanner(true)}
            className="btn btn-secondary btn-icon"
            title="Scan barcode"
          >
            <ScanLine className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Count rows — optimized for tablet/phone */}
      <div className="space-y-1.5">
        {filteredRows.map((row, idx) => {
          const item = row.inventory_items;
          const cat = item?.inventory_categories;
          const localVal = localCounts[row.id];
          const displayVal = localVal ?? (row.counted_quantity !== null ? String(row.counted_quantity) : '');
          const isSaved = savedIds.has(row.id) || (row.counted_quantity !== null && localVal === undefined);
          const isCounted = displayVal !== '';
          const hasVariance =
            isCounted &&
            Math.abs(parseFloat(displayVal) - row.expected_quantity) > 0.01;
          const variance = isCounted
            ? parseFloat(displayVal) - row.expected_quantity
            : null;

          return (
            <div
              key={row.id}
              className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                isCounted
                  ? hasVariance
                    ? 'border-amber-500/30 bg-amber-500/5'
                    : 'border-emerald-500/20 bg-emerald-500/5'
                  : 'border-gray-700 bg-gray-800 hover:border-gray-600'
              }`}
            >
              {/* Item info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-100 truncate">{item?.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  {cat && (
                    <span
                      className="text-xs px-1.5 py-0.5 rounded font-medium"
                      style={{ background: cat.color + '22', color: cat.color }}
                    >
                      {cat.name}
                    </span>
                  )}
                  <span className="text-xs text-gray-500">
                    Expected: {formatNumber(row.expected_quantity)} {item?.unit}
                  </span>
                </div>
              </div>

              {/* Variance badge */}
              {isCounted && isOwner && (
                <div className={`text-xs font-medium shrink-0 ${
                  !hasVariance ? 'text-emerald-400' :
                  variance! > 0 ? 'text-blue-400' : 'text-red-400'
                }`}>
                  {!hasVariance ? '✓' : (variance! > 0 ? '+' : '')}{variance?.toFixed(1)}
                </div>
              )}

              {/* Count input */}
              {!isComplete ? (
                <div className="relative shrink-0">
                  <input
                    ref={(el) => { if (el) inputRefs.current[row.id] = el; }}
                    type="number"
                    inputMode="decimal"
                    value={displayVal}
                    onChange={(e) => handleCountChange(row.id, e.target.value)}
                    onBlur={() => saveRow(row.id)}
                    onKeyDown={(e) => handleKeyDown(e, row.id, idx)}
                    className={`w-24 text-right input py-1.5 ${isCounted ? 'border-transparent' : ''}`}
                    placeholder="0"
                    min="0"
                    step="0.01"
                  />
                  <span className="absolute right-2 -bottom-4 text-xs text-gray-600">{item?.unit}</span>
                </div>
              ) : (
                <div className="text-right shrink-0">
                  <p className="text-sm font-medium text-gray-200">
                    {row.counted_quantity !== null ? `${row.counted_quantity} ${item?.unit}` : '—'}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredRows.length === 0 && (
        <div className="empty-state">
          <p className="empty-icon">🔍</p>
          <p className="empty-title">No items match</p>
        </div>
      )}

      {/* Complete summary for completed sessions */}
      {isComplete && (
        <div className="mt-6 card border-emerald-500/20">
          <h2 className="font-semibold text-gray-100 mb-3">Count Summary</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="stat-label">Items Counted</p>
              <p className="text-xl font-bold text-gray-100">{rows.filter((r) => r.counted_quantity !== null).length}</p>
            </div>
            {isOwner && (
              <>
                <div>
                  <p className="stat-label">Over Par</p>
                  <p className="text-xl font-bold text-blue-400">
                    {rows.filter((r) => (r.variance ?? 0) > 0.01).length}
                  </p>
                </div>
                <div>
                  <p className="stat-label">Under Par</p>
                  <p className="text-xl font-bold text-red-400">
                    {rows.filter((r) => (r.variance ?? 0) < -0.01).length}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showScanner && (
        <BarcodeScanner
          onScan={handleBarcodeScanned}
          onClose={() => setShowScanner(false)}
        />
      )}
    </AppShell>
  );
}
