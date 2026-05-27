'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ScanLine } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { BarcodeScanner } from './BarcodeScanner';
import type { InventoryItemForm, InventoryCategory } from '@/lib/types';

const UNITS = ['g', 'kg', 'ml', 'L', 'pcs', 'oz', 'lb', 'cup', 'tbsp', 'tsp', 'bag', 'box', 'bottle', 'can'];

interface Props {
  itemId?: string;
  initialData?: Partial<InventoryItemForm> & { id?: string };
}

const defaultForm: InventoryItemForm = {
  name: '',
  category_id: '',
  barcode: '',
  sku: '',
  unit: 'g',
  current_quantity: 0,
  cost_per_unit: 0,
  min_stock_threshold: 0,
  notes: '',
  active: true,
};

export function InventoryItemFormComponent({ itemId, initialData }: Props) {
  const router = useRouter();
  const { profile, isOwner } = useAuth();
  const [form, setForm] = useState<InventoryItemForm>({ ...defaultForm, ...initialData });
  const [categories, setCategories] = useState<InventoryCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    supabase.from('inventory_categories').select('*').order('sort_order').then(({ data }) => {
      setCategories(data ?? []);
    });
  }, []);

  const set = (field: keyof InventoryItemForm, value: any) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Name is required');
    if (!form.unit.trim()) return setError('Unit is required');

    setSaving(true);
    setError('');

    const payload = {
      name: form.name.trim(),
      category_id: form.category_id || null,
      barcode: form.barcode?.trim() || null,
      sku: form.sku?.trim() || null,
      unit: form.unit.trim(),
      current_quantity: Number(form.current_quantity),
      cost_per_unit: Number(form.cost_per_unit),
      min_stock_threshold: Number(form.min_stock_threshold),
      notes: form.notes?.trim() || null,
      active: form.active,
    };

    let savedId = itemId;

    if (itemId) {
      const { error: err } = await supabase
        .from('inventory_items')
        .update(payload)
        .eq('id', itemId);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { data, error: err } = await supabase
        .from('inventory_items')
        .insert(payload)
        .select()
        .single();
      if (err || !data) { setError(err?.message ?? 'Failed to save'); setSaving(false); return; }
      savedId = data.id;

      // Log initial stock transaction
      if (payload.current_quantity > 0) {
        await supabase.from('inventory_transactions').insert({
          inventory_item_id: savedId,
          transaction_type: 'initial',
          quantity_change: payload.current_quantity,
          quantity_before: 0,
          quantity_after: payload.current_quantity,
          notes: 'Initial stock on item creation',
          created_by_name: profile?.full_name ?? profile?.email,
        });
      }
    }

    router.push('/inventory');
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left column */}
          <div className="space-y-4">
            <div className="form-group">
              <label className="form-label">Item Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className="input"
                placeholder="e.g. Black Tea Leaves"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                value={form.category_id}
                onChange={(e) => set('category_id', e.target.value)}
                className="input"
              >
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">SKU</label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => set('sku', e.target.value)}
                  className="input"
                  placeholder="Optional"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Barcode</label>
                <div className="relative">
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => set('barcode', e.target.value)}
                    className="input pr-10"
                    placeholder="Scan or type"
                  />
                  <button
                    type="button"
                    onClick={() => setShowScanner(true)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-amber-400 transition-colors"
                    title="Scan barcode"
                  >
                    <ScanLine className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Unit *</label>
              <div className="flex gap-2">
                <select
                  value={UNITS.includes(form.unit) ? form.unit : '__custom'}
                  onChange={(e) => {
                    if (e.target.value !== '__custom') set('unit', e.target.value);
                  }}
                  className="input w-32 shrink-0"
                >
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  {!UNITS.includes(form.unit) && (
                    <option value={form.unit}>{form.unit}</option>
                  )}
                  <option value="__custom">Custom…</option>
                </select>
                <input
                  type="text"
                  value={form.unit}
                  onChange={(e) => set('unit', e.target.value)}
                  className="input"
                  placeholder="Unit"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                className="input"
                rows={2}
                placeholder="Optional notes"
              />
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            <div className="form-group">
              <label className="form-label">Current Quantity</label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  value={form.current_quantity || ''}
                  onChange={(e) => set('current_quantity', e.target.value)}
                  className="input pr-12"
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                  {form.unit}
                </span>
              </div>
            </div>

            {isOwner && (
              <div className="form-group">
                <label className="form-label">Cost Per Unit</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={form.cost_per_unit || ''}
                    onChange={(e) => set('cost_per_unit', e.target.value)}
                    className="input pl-7"
                    placeholder="0.00"
                    min="0"
                    step="0.001"
                  />
                </div>
                {form.cost_per_unit > 0 && form.current_quantity > 0 && (
                  <p className="form-hint">
                    Total value: ${(Number(form.cost_per_unit) * Number(form.current_quantity)).toFixed(2)}
                  </p>
                )}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Min Stock Threshold</label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  value={form.min_stock_threshold || ''}
                  onChange={(e) => set('min_stock_threshold', e.target.value)}
                  className="input pr-12"
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                  {form.unit}
                </span>
              </div>
              <p className="form-hint">Alert when quantity drops to or below this level</p>
            </div>

            <div className="form-group">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => set('active', e.target.checked)}
                  className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-amber-500 focus:ring-amber-500"
                />
                <span className="form-label mb-0">Active</span>
              </label>
              <p className="form-hint ml-7">Inactive items are hidden from count screens</p>
            </div>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? <><span className="spinner w-4 h-4" /> Saving…</> : itemId ? 'Save Changes' : 'Create Item'}
          </button>
          <button type="button" onClick={() => router.back()} className="btn btn-ghost">
            Cancel
          </button>
        </div>
      </form>

      {showScanner && (
        <BarcodeScanner
          onScan={(code) => {
            set('barcode', code);
            setShowScanner(false);
          }}
          onClose={() => setShowScanner(false)}
        />
      )}
    </>
  );
}
