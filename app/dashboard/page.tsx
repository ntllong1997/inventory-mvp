'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Package,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  ClipboardList,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatCurrency, formatDateTime, timeAgo } from '@/lib/utils';
import type { InventoryItem, InventoryTransaction } from '@/lib/types';

interface DashboardStats {
  totalValue: number;
  itemCount: number;
  lowStockCount: number;
  inProgressCounts: number;
}

export default function DashboardPage() {
  const { profile, isOwner } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [lowStock, setLowStock] = useState<InventoryItem[]>([]);
  const [recentTx, setRecentTx] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [itemsRes, countsRes, txRes] = await Promise.all([
        supabase.from('inventory_items').select('*').eq('active', true).is('deleted_at', null),
        supabase.from('inventory_counts').select('id').eq('status', 'in_progress'),
        supabase
          .from('inventory_transactions')
          .select('*, inventory_items(name, unit)')
          .order('created_at', { ascending: false })
          .limit(8),
      ]);

      const items: InventoryItem[] = itemsRes.data ?? [];

      const totalValue = items.reduce(
        (sum, i) => sum + i.current_quantity * i.cost_per_unit,
        0
      );
      const low = items.filter(
        (i) => i.min_stock_threshold > 0 && i.current_quantity <= i.min_stock_threshold
      );

      setStats({
        totalValue,
        itemCount: items.length,
        lowStockCount: low.length,
        inProgressCounts: countsRes.data?.length ?? 0,
      });
      setLowStock(low.slice(0, 5));
      setRecentTx((txRes.data ?? []) as InventoryTransaction[]);
    } finally {
      setLoading(false);
    }
  };

  const txTypeLabel: Record<string, string> = {
    adjustment: 'Adjustment',
    count_correction: 'Count correction',
    recipe_deduction: 'Recipe use',
    waste: 'Waste',
    restock: 'Restock',
    initial: 'Initial stock',
  };

  const txTypeColor: Record<string, string> = {
    adjustment: 'text-blue-400',
    count_correction: 'text-amber-400',
    recipe_deduction: 'text-purple-400',
    waste: 'text-red-400',
    restock: 'text-emerald-400',
    initial: 'text-gray-400',
  };

  return (
    <AppShell>
      {/* Header */}
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">
            Good {getTimeOfDay()}, {profile?.full_name?.split(' ')[0] ?? profile?.email?.split('@')[0] ?? 'there'} 👋
          </h1>
          <p className="page-subtitle">Here&apos;s what&apos;s happening with your inventory.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/count/new" className="btn btn-primary">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Count</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {isOwner && (
              <div className="stat-card">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                  </div>
                </div>
                <p className="stat-label">Inventory Value</p>
                <p className="stat-value">{formatCurrency(stats?.totalValue ?? 0)}</p>
                <p className="stat-sub">{stats?.itemCount} active items</p>
              </div>
            )}

            <div className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center">
                  <Package className="w-4 h-4 text-blue-400" />
                </div>
              </div>
              <p className="stat-label">Total Items</p>
              <p className="stat-value">{stats?.itemCount ?? 0}</p>
              <p className="stat-sub">Active inventory items</p>
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-red-500/10 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
              </div>
              <p className="stat-label">Low Stock</p>
              <p className={`stat-value ${(stats?.lowStockCount ?? 0) > 0 ? 'text-red-400' : ''}`}>
                {stats?.lowStockCount ?? 0}
              </p>
              <p className="stat-sub">Items below threshold</p>
            </div>

            <div className="stat-card">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-amber-400" />
                </div>
              </div>
              <p className="stat-label">Open Counts</p>
              <p className={`stat-value ${(stats?.inProgressCounts ?? 0) > 0 ? 'text-amber-400' : ''}`}>
                {stats?.inProgressCounts ?? 0}
              </p>
              <p className="stat-sub">In-progress sessions</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Low stock alert */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-100 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  Low Stock Alerts
                </h2>
                <Link href="/inventory?filter=low" className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {lowStock.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="text-4xl mb-2">✅</p>
                  <p className="text-sm text-gray-400">All items fully stocked</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {lowStock.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-red-500/5 border border-red-500/20 rounded-lg"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-200">{item.name}</p>
                        <p className="text-xs text-gray-500">
                          Min: {item.min_stock_threshold} {item.unit}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-red-400">
                          {item.current_quantity} {item.unit}
                        </p>
                        <p className="text-xs text-red-500/70">
                          -{item.min_stock_threshold - item.current_quantity} {item.unit}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent activity */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-100 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-blue-400" />
                  Recent Activity
                </h2>
              </div>

              {recentTx.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="text-sm text-gray-500">No recent transactions</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {recentTx.map((tx) => (
                    <div key={tx.id} className="flex items-center gap-3 py-2.5 border-b border-gray-700/50 last:border-0">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-200 truncate">
                          {(tx.inventory_items as any)?.name ?? '—'}
                        </p>
                        <p className={`text-xs ${txTypeColor[tx.transaction_type] ?? 'text-gray-500'}`}>
                          {txTypeLabel[tx.transaction_type]}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-sm font-medium ${tx.quantity_change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {tx.quantity_change >= 0 ? '+' : ''}{tx.quantity_change} {(tx.inventory_items as any)?.unit}
                        </p>
                        <p className="text-xs text-gray-600">{timeAgo(tx.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick actions */}
          <div className="mt-6">
            <p className="section-title">Quick Actions</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Link href="/count/new" className="card-sm flex flex-col items-center justify-center gap-2 py-5 hover:bg-gray-750 transition-colors text-center cursor-pointer">
                <ClipboardList className="w-6 h-6 text-amber-400" />
                <span className="text-sm font-medium text-gray-200">Start Count</span>
              </Link>
              <Link href="/inventory/new" className="card-sm flex flex-col items-center justify-center gap-2 py-5 hover:bg-gray-750 transition-colors text-center cursor-pointer">
                <Plus className="w-6 h-6 text-blue-400" />
                <span className="text-sm font-medium text-gray-200">Add Item</span>
              </Link>
              {isOwner && (
                <>
                  <Link href="/recipes/new" className="card-sm flex flex-col items-center justify-center gap-2 py-5 hover:bg-gray-750 transition-colors text-center cursor-pointer">
                    <Plus className="w-6 h-6 text-purple-400" />
                    <span className="text-sm font-medium text-gray-200">New Recipe</span>
                  </Link>
                  <Link href="/reports" className="card-sm flex flex-col items-center justify-center gap-2 py-5 hover:bg-gray-750 transition-colors text-center cursor-pointer">
                    <TrendingDown className="w-6 h-6 text-emerald-400" />
                    <span className="text-sm font-medium text-gray-200">View Reports</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
