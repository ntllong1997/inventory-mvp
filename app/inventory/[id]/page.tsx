'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { InventoryItemFormComponent } from '@/components/InventoryItemForm';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { InventoryItem, InventoryTransaction } from '@/lib/types';

export default function EditInventoryItemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isOwner, profile } = useAuth();
  const [item, setItem] = useState<InventoryItem | null>(null);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Adjustment form
  const [adjQty, setAdjQty] = useState('');
  const [adjType, setAdjType] = useState<'restock' | 'waste' | 'adjustment'>('adjustment');
  const [adjNote, setAdjNote] = useState('');
  const [adjSaving, setAdjSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from('inventory_items').select('*, inventory_categories(*)').eq('id', id).single(),
      supabase
        .from('inventory_transactions')
        .select('*')
        .eq('inventory_item_id', id)
        .order('created_at', { ascending: false })
        .limit(20),
    ]).then(([itemRes, txRes]) => {
      setItem(itemRes.data as InventoryItem);
      setTransactions((txRes.data ?? []) as InventoryTransaction[]);
      setLoading(false);
    });
  }, [id]);

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !adjQty) return;
    const delta = parseFloat(adjQty);
    if (isNaN(delta)) return;

    setAdjSaving(true);

    const qtyBefore = item.current_quantity;
    const qtyAfter = qtyBefore + delta;

    await supabase
      .from('inventory_items')
      .update({ current_quantity: qtyAfter })
      .eq('id', item.id);

    await supabase.from('inventory_transactions').insert({
      inventory_item_id: item.id,
      transaction_type: adjType,
      quantity_change: delta,
      quantity_before: qtyBefore,
      quantity_after: qtyAfter,
      notes: adjNote || null,
      created_by_name: profile?.full_name ?? profile?.email,
    });

    setAdjQty('');
    setAdjNote('');
    setAdjSaving(false);

    // Refresh
    const { data } = await supabase
      .from('inventory_items')
      .select('*, inventory_categories(*)')
      .eq('id', id)
      .single();
    setItem(data as InventoryItem);

    const { data: txData } = await supabase
      .from('inventory_transactions')
      .select('*')
      .eq('inventory_item_id', id)
      .order('created_at', { ascending: false })
      .limit(20);
    setTransactions((txData ?? []) as InventoryTransaction[]);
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

  if (!item) {
    return (
      <AppShell>
        <div className="empty-state">
          <p className="empty-icon">🔍</p>
          <p className="empty-title">Item not found</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="page-header">
        <h1 className="page-title">Edit: {item.name}</h1>
        <p className="page-subtitle">
          Current stock: <strong className="text-gray-100">{item.current_quantity} {item.unit}</strong>
          {isOwner && <span> · Value: <strong className="text-gray-100">{formatCurrency(item.current_quantity * item.cost_per_unit)}</strong></span>}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit form */}
        <div className="lg:col-span-2 card">
          <h2 className="font-semibold text-gray-100 mb-5">Item Details</h2>
          <InventoryItemFormComponent
            itemId={id}
            initialData={{
              name: item.name,
              category_id: item.category_id ?? '',
              barcode: item.barcode ?? '',
              sku: item.sku ?? '',
              unit: item.unit,
              current_quantity: item.current_quantity,
              cost_per_unit: item.cost_per_unit,
              min_stock_threshold: item.min_stock_threshold,
              notes: item.notes ?? '',
              active: item.active,
            }}
          />
        </div>

        {/* Sidebar: quick adjustment + history */}
        <div className="space-y-5">
          {/* Quick adjustment */}
          <div className="card">
            <h2 className="font-semibold text-gray-100 mb-4">Quick Adjustment</h2>
            <form onSubmit={handleAdjustment} className="space-y-3">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value as any)}
                  className="input"
                >
                  <option value="restock">Restock (+)</option>
                  <option value="waste">Waste (−)</option>
                  <option value="adjustment">Manual Adjustment</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quantity Change</label>
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    value={adjQty}
                    onChange={(e) => setAdjQty(e.target.value)}
                    className="input pr-12"
                    placeholder={adjType === 'waste' ? '-50' : '50'}
                    step="0.01"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                    {item.unit}
                  </span>
                </div>
                {adjQty && !isNaN(parseFloat(adjQty)) && (
                  <p className="form-hint">
                    New qty: {item.current_quantity + parseFloat(adjQty)} {item.unit}
                  </p>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Note</label>
                <input
                  type="text"
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  className="input"
                  placeholder="Optional reason"
                />
              </div>
              <button type="submit" disabled={adjSaving || !adjQty} className="btn btn-primary w-full justify-center">
                {adjSaving ? <span className="spinner w-4 h-4" /> : 'Apply'}
              </button>
            </form>
          </div>

          {/* Transaction history */}
          {transactions.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-100 mb-4">Transaction History</h2>
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-start justify-between py-2 border-b border-gray-700/50 last:border-0">
                    <div>
                      <p className="text-xs font-medium text-gray-300 capitalize">
                        {tx.transaction_type.replace('_', ' ')}
                      </p>
                      {tx.notes && <p className="text-xs text-gray-500 mt-0.5">{tx.notes}</p>}
                      <p className="text-xs text-gray-600 mt-0.5">{formatDateTime(tx.created_at)}</p>
                    </div>
                    <span className={`text-sm font-semibold shrink-0 ml-2 ${tx.quantity_change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {tx.quantity_change >= 0 ? '+' : ''}{tx.quantity_change}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
