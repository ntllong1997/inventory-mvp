'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Plus, Search, Filter, ScanLine, Edit2, ToggleLeft, ToggleRight } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatCurrency, formatNumber } from '@/lib/utils';
import type { InventoryItem, InventoryCategory } from '@/lib/types';

function InventoryPage() {
  const { isOwner } = useAuth();
  const searchParams = useSearchParams();
  const filterParam = searchParams.get('filter');

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<InventoryCategory[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [itemsRes, catsRes] = await Promise.all([
      supabase
        .from('inventory_items')
        .select('*, inventory_categories(id, name, color)')
        .is('deleted_at', null)
        .order('name'),
      supabase.from('inventory_categories').select('*').order('sort_order'),
    ]);
    setItems((itemsRes.data ?? []) as InventoryItem[]);
    setCategories(catsRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleActive = async (item: InventoryItem) => {
    await supabase
      .from('inventory_items')
      .update({ active: !item.active })
      .eq('id', item.id);
    loadData();
  };

  const filtered = items.filter((item) => {
    if (!showInactive && !item.active) return false;
    if (filterParam === 'low' && item.min_stock_threshold > 0 && item.current_quantity > item.min_stock_threshold) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase()) &&
        !(item.sku ?? '').toLowerCase().includes(search.toLowerCase()) &&
        !(item.barcode ?? '').includes(search)) return false;
    if (categoryFilter && item.category_id !== categoryFilter) return false;
    return true;
  });

  const totalValue = filtered
    .filter((i) => i.active)
    .reduce((s, i) => s + i.current_quantity * i.cost_per_unit, 0);

  return (
    <AppShell>
      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">{filtered.length} items{isOwner ? ` · ${formatCurrency(totalValue)} total value` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/inventory/new" className="btn btn-primary">
            <Plus className="w-4 h-4" />
            Add Item
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, or barcode…"
              className="input pl-9"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input sm:w-44"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button
            onClick={() => setShowInactive(!showInactive)}
            className={`btn ${showInactive ? 'btn-secondary' : 'btn-ghost'} whitespace-nowrap`}
          >
            {showInactive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
            Inactive
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">📦</p>
          <p className="empty-title">No items found</p>
          <p className="empty-text">Try adjusting your filters or add a new item.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th className="text-right">Qty</th>
                {isOwner && <th className="text-right">Cost/Unit</th>}
                {isOwner && <th className="text-right">Value</th>}
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const isLow =
                  item.min_stock_threshold > 0 &&
                  item.current_quantity <= item.min_stock_threshold;
                const cat = item.inventory_categories;
                return (
                  <tr key={item.id} className={!item.active ? 'opacity-50' : ''}>
                    <td>
                      <div>
                        <p className="font-medium text-gray-100">{item.name}</p>
                        {(item.sku || item.barcode) && (
                          <p className="text-xs text-gray-500">
                            {item.sku && <span>SKU: {item.sku}</span>}
                            {item.sku && item.barcode && <span className="mx-1">·</span>}
                            {item.barcode && <span className="font-mono">{item.barcode}</span>}
                          </p>
                        )}
                      </div>
                    </td>
                    <td>
                      {cat && (
                        <span
                          className="badge"
                          style={{ background: cat.color + '22', color: cat.color }}
                        >
                          {cat.name}
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <span className={`font-medium ${isLow ? 'text-red-400' : 'text-gray-200'}`}>
                        {formatNumber(item.current_quantity)} {item.unit}
                      </span>
                      {isLow && (
                        <p className="text-xs text-red-500">
                          min {item.min_stock_threshold}
                        </p>
                      )}
                    </td>
                    {isOwner && (
                      <td className="text-right text-gray-400">
                        {formatCurrency(item.cost_per_unit)}/{item.unit}
                      </td>
                    )}
                    {isOwner && (
                      <td className="text-right text-gray-300">
                        {formatCurrency(item.current_quantity * item.cost_per_unit)}
                      </td>
                    )}
                    <td className="text-center">
                      <span className={`badge ${item.active ? 'badge-green' : 'badge-gray'}`}>
                        {item.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/inventory/${item.id}`}
                          className="btn btn-ghost btn-sm btn-icon"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => toggleActive(item)}
                          className="btn btn-ghost btn-sm btn-icon"
                          title={item.active ? 'Deactivate' : 'Activate'}
                        >
                          {item.active ? (
                            <ToggleRight className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <ToggleLeft className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}

export default function InventoryPageWrapper() {
  return (
    <Suspense fallback={<AppShell><div className="flex items-center justify-center py-20"><div className="spinner w-8 h-8" /></div></AppShell>}>
      <InventoryPage />
    </Suspense>
  );
}
