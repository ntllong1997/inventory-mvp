'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DollarSign,
  TrendingDown,
  Package,
  AlertTriangle,
  Download,
  BarChart3,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils';
import type { InventoryItem, InventoryTransaction } from '@/lib/types';

interface WeeklyReport {
  startDate: string;
  endDate: string;
  openingValue: number;
  closingValue: number;
  totalCOGS: number;
  restockValue: number;
  wasteValue: number;
  transactionCount: number;
}

export default function ReportsPage() {
  const router = useRouter();
  const { isOwner } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [report, setReport] = useState<WeeklyReport | null>(null);

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (!isOwner) { router.replace('/dashboard'); return; }
    loadReport();
  }, [isOwner, startDate, endDate]);

  const loadReport = async () => {
    setLoading(true);

    const [itemsRes, txRes] = await Promise.all([
      supabase
        .from('inventory_items')
        .select('*, inventory_categories(name, color)')
        .eq('active', true)
        .is('deleted_at', null)
        .order('name'),
      supabase
        .from('inventory_transactions')
        .select('*, inventory_items(name, unit, cost_per_unit)')
        .gte('created_at', `${startDate}T00:00:00`)
        .lte('created_at', `${endDate}T23:59:59`)
        .order('created_at', { ascending: false }),
    ]);

    const itemData = (itemsRes.data ?? []) as InventoryItem[];
    const txData = (txRes.data ?? []) as InventoryTransaction[];

    setItems(itemData);
    setTransactions(txData);

    // Compute report metrics
    const closingValue = itemData.reduce(
      (s, i) => s + i.current_quantity * i.cost_per_unit,
      0
    );

    const costOf = (txList: InventoryTransaction[]) =>
      txList.reduce((s, tx) => {
        const cost = (tx.inventory_items as any)?.cost_per_unit ?? 0;
        return s + Math.abs(tx.quantity_change) * cost;
      }, 0);

    const recipeTx = txData.filter((t) => t.transaction_type === 'recipe_deduction');
    const wasteTx = txData.filter((t) => t.transaction_type === 'waste');
    const restockTx = txData.filter((t) => t.transaction_type === 'restock');
    const correctionTx = txData.filter((t) => t.transaction_type === 'count_correction');

    const totalCOGS = costOf(recipeTx) + costOf(wasteTx) + costOf(correctionTx.filter((t) => t.quantity_change < 0));
    const restockValue = costOf(restockTx);

    // Estimate opening value: closing + COGS - restock
    const openingValue = closingValue + totalCOGS - restockValue;

    setReport({
      startDate,
      endDate,
      openingValue,
      closingValue,
      totalCOGS,
      restockValue,
      wasteValue: costOf(wasteTx),
      transactionCount: txData.length,
    });

    setLoading(false);
  };

  const lowStockItems = items.filter(
    (i) => i.min_stock_threshold > 0 && i.current_quantity <= i.min_stock_threshold
  );

  const exportCSV = () => {
    const rows = [
      ['Item', 'Category', 'Unit', 'Quantity', 'Cost/Unit', 'Total Value', 'Min Threshold', 'Status'],
      ...items.map((i) => [
        i.name,
        (i as any).inventory_categories?.name ?? '',
        i.unit,
        i.current_quantity,
        i.cost_per_unit,
        (i.current_quantity * i.cost_per_unit).toFixed(2),
        i.min_stock_threshold,
        i.current_quantity <= i.min_stock_threshold ? 'LOW' : 'OK',
      ]),
    ];

    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory-report-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportTransactionsCSV = () => {
    const rows = [
      ['Date', 'Item', 'Type', 'Change', 'Before', 'After', 'Notes', 'By'],
      ...transactions.map((t) => [
        new Date(t.created_at).toLocaleString(),
        (t.inventory_items as any)?.name ?? '',
        t.transaction_type,
        t.quantity_change,
        t.quantity_before,
        t.quantity_after,
        t.notes ?? '',
        t.created_by_name ?? '',
      ]),
    ];

    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${startDate}-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const txTypeLabel: Record<string, string> = {
    adjustment: 'Adjustment',
    count_correction: 'Count Correction',
    recipe_deduction: 'Recipe Use',
    waste: 'Waste',
    restock: 'Restock',
    initial: 'Initial Stock',
  };

  return (
    <AppShell>
      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">COGS, valuation, and inventory analytics</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportCSV} className="btn btn-secondary btn-sm">
            <Download className="w-3.5 h-3.5" />
            Export Inventory
          </button>
          <button onClick={exportTransactionsCSV} className="btn btn-secondary btn-sm">
            <Download className="w-3.5 h-3.5" />
            Export Transactions
          </button>
        </div>
      </div>

      {/* Date range */}
      <div className="card mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">From</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input w-40"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">To</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input w-40"
            />
          </div>
          {/* Quick ranges */}
          {[
            { label: 'This week', days: 7 },
            { label: 'Last 30d', days: 30 },
          ].map(({ label, days }) => (
            <button
              key={label}
              onClick={() => {
                const end = new Date();
                const start = new Date();
                start.setDate(start.getDate() - (days - 1));
                setStartDate(start.toISOString().split('T')[0]);
                setEndDate(end.toISOString().split('T')[0]);
              }}
              className="btn btn-ghost btn-sm"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      ) : (
        <>
          {/* COGS Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="stat-card">
              <DollarSign className="w-5 h-5 text-emerald-400 mb-1" />
              <p className="stat-label">Closing Inventory Value</p>
              <p className="stat-value">{formatCurrency(report?.closingValue ?? 0)}</p>
              <p className="stat-sub">{items.length} items</p>
            </div>
            <div className="stat-card">
              <TrendingDown className="w-5 h-5 text-red-400 mb-1" />
              <p className="stat-label">Estimated COGS</p>
              <p className="stat-value text-red-400">{formatCurrency(report?.totalCOGS ?? 0)}</p>
              <p className="stat-sub">{formatDate(startDate)} – {formatDate(endDate)}</p>
            </div>
            <div className="stat-card">
              <Package className="w-5 h-5 text-blue-400 mb-1" />
              <p className="stat-label">Restock Value</p>
              <p className="stat-value text-blue-400">{formatCurrency(report?.restockValue ?? 0)}</p>
              <p className="stat-sub">Inventory received</p>
            </div>
            <div className="stat-card">
              <AlertTriangle className="w-5 h-5 text-amber-400 mb-1" />
              <p className="stat-label">Low Stock Items</p>
              <p className={`stat-value ${lowStockItems.length > 0 ? 'text-red-400' : ''}`}>
                {lowStockItems.length}
              </p>
              <p className="stat-sub">Below threshold</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Inventory valuation by category */}
            <div className="card">
              <h2 className="font-semibold text-gray-100 mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                Inventory by Category
              </h2>
              {(() => {
                const byCat: Record<string, { name: string; color: string; value: number; items: number }> = {};
                items.forEach((i) => {
                  const cat = (i as any).inventory_categories;
                  const key = cat?.name ?? 'Uncategorized';
                  if (!byCat[key]) byCat[key] = { name: key, color: cat?.color ?? '#6B7280', value: 0, items: 0 };
                  byCat[key].value += i.current_quantity * i.cost_per_unit;
                  byCat[key].items++;
                });
                const total = Object.values(byCat).reduce((s, c) => s + c.value, 0);
                return Object.values(byCat)
                  .sort((a, b) => b.value - a.value)
                  .map((cat) => (
                    <div key={cat.name} className="mb-3">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ background: cat.color }}
                          />
                          <span className="text-sm text-gray-300">{cat.name}</span>
                          <span className="text-xs text-gray-600">({cat.items})</span>
                        </div>
                        <span className="text-sm font-medium text-gray-200">{formatCurrency(cat.value)}</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full"
                          style={{
                            width: `${total > 0 ? (cat.value / total) * 100 : 0}%`,
                            background: cat.color,
                          }}
                        />
                      </div>
                    </div>
                  ));
              })()}
            </div>

            {/* Low stock items */}
            <div className="card">
              <h2 className="font-semibold text-gray-100 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                Low Stock Items
              </h2>
              {lowStockItems.length === 0 ? (
                <div className="py-4 text-center">
                  <p className="text-3xl mb-2">✅</p>
                  <p className="text-sm text-gray-500">All items sufficiently stocked</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {lowStockItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-2.5 bg-red-500/5 border border-red-500/20 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-gray-200">{item.name}</p>
                        <p className="text-xs text-gray-500">
                          Min: {item.min_stock_threshold} {item.unit}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-red-400">
                          {formatNumber(item.current_quantity)} {item.unit}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatCurrency(item.current_quantity * item.cost_per_unit)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Transaction breakdown */}
          <div className="card mb-6">
            <h2 className="font-semibold text-gray-100 mb-4">
              Transaction Summary ({formatDate(startDate)} – {formatDate(endDate)})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {(['recipe_deduction', 'restock', 'waste', 'adjustment', 'count_correction', 'initial'] as const).map((type) => {
                const typeTx = transactions.filter((t) => t.transaction_type === type);
                const total = typeTx.reduce((s, t) => s + Math.abs(t.quantity_change) * ((t.inventory_items as any)?.cost_per_unit ?? 0), 0);
                return (
                  <div key={type} className="text-center p-3 bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">{txTypeLabel[type]}</p>
                    <p className="text-sm font-semibold text-gray-200">{typeTx.length}</p>
                    <p className="text-xs text-gray-500">{formatCurrency(total)}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Transaction log */}
          <div className="card">
            <h2 className="font-semibold text-gray-100 mb-4">
              Transaction Log ({transactions.length} entries)
            </h2>
            {transactions.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-gray-500">No transactions in this period</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Item</th>
                      <th>Type</th>
                      <th className="text-right">Change</th>
                      <th className="text-right">After</th>
                      <th className="text-right">Value</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => {
                      const item = tx.inventory_items as any;
                      const val = Math.abs(tx.quantity_change) * (item?.cost_per_unit ?? 0);
                      return (
                        <tr key={tx.id}>
                          <td className="text-xs text-gray-500">
                            {new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                          </td>
                          <td>
                            <p className="text-sm font-medium text-gray-200">{item?.name ?? '—'}</p>
                          </td>
                          <td>
                            <span className="badge badge-gray text-xs">
                              {txTypeLabel[tx.transaction_type]}
                            </span>
                          </td>
                          <td className={`text-right text-sm font-medium ${tx.quantity_change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {tx.quantity_change >= 0 ? '+' : ''}{tx.quantity_change} {item?.unit}
                          </td>
                          <td className="text-right text-gray-400 text-sm">
                            {tx.quantity_after} {item?.unit}
                          </td>
                          <td className="text-right text-gray-400 text-sm">
                            {formatCurrency(val)}
                          </td>
                          <td className="text-gray-500 text-xs max-w-xs truncate">
                            {tx.notes ?? '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
