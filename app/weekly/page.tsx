'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase, Ingredient } from '@/lib/supabase';
import Navigation from '@/components/Navigation';
import { useRouter } from 'next/navigation';

type WeeklySummary = {
  ingredient: Ingredient;
  daysUnderPar: number;
  avgCount: number;
  totalRestocked: number;
};

export default function WeeklyPage() {
  const { mode } = useAuth();
  const router = useRouter();
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [summary, setSummary] = useState<WeeklySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (mode !== 'manager') {
      router.push('/');
      return;
    }
    loadSummary();
  }, [mode, startDate, endDate]);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const { data: ingredients } = await supabase
        .from('ingredients')
        .select('*')
        .eq('active', true)
        .order('name');

      if (!ingredients) return;

      const { data: counts } = await supabase
        .from('daily_counts')
        .select('*, ingredients(*)')
        .gte('date', startDate)
        .lte('date', endDate);

      const { data: restocks } = await supabase
        .from('restocks')
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate);

      const summaryMap: Record<string, WeeklySummary> = {};

      ingredients.forEach((ing) => {
        summaryMap[ing.id] = {
          ingredient: ing,
          daysUnderPar: 0,
          avgCount: 0,
          totalRestocked: 0,
        };
      });

      if (counts) {
        const countsByIng: Record<string, number[]> = {};
        counts.forEach((count: any) => {
          if (!countsByIng[count.ingredient_id]) {
            countsByIng[count.ingredient_id] = [];
          }
          countsByIng[count.ingredient_id].push(count.count_on_hand);
          
          if (count.ingredients && count.count_on_hand < count.ingredients.par_level) {
            summaryMap[count.ingredient_id].daysUnderPar++;
          }
        });

        Object.entries(countsByIng).forEach(([ingId, cnts]) => {
          const avg = cnts.reduce((a, b) => a + b, 0) / cnts.length;
          summaryMap[ingId].avgCount = Math.round(avg * 10) / 10;
        });
      }

      if (restocks) {
        restocks.forEach((restock) => {
          if (summaryMap[restock.ingredient_id]) {
            summaryMap[restock.ingredient_id].totalRestocked += restock.restock_qty;
          }
        });
      }

      setSummary(Object.values(summaryMap));
    } catch (error) {
      console.error('Error loading summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    let csv = 'Ingredient,Category,Unit,Days Under Par,Avg Count,Total Restocked,Par Level\n';
    summary.forEach((item) => {
      csv += `"${item.ingredient.name}","${item.ingredient.category || ''}",${item.ingredient.unit},${item.daysUnderPar},${item.avgCount},${item.totalRestocked},${item.ingredient.par_level}\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weekly-summary-${startDate}-to-${endDate}.csv`;
    a.click();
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
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Weekly Summary</h1>
          <p className="text-slate-600">Aggregate inventory data over a date range</p>
        </div>

        <div className="card mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label htmlFor="start" className="text-sm font-medium text-slate-700">From:</label>
              <input
                id="start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="end" className="text-sm font-medium text-slate-700">To:</label>
              <input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input"
              />
            </div>
            <button onClick={exportCSV} className="btn btn-primary ml-auto">
              📥 Export CSV
            </button>
          </div>
        </div>

        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Category</th>
                  <th className="text-center">Days Under Par</th>
                  <th className="text-right">Avg Count</th>
                  <th className="text-right">Total Restocked</th>
                  <th className="text-right">Par Level</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((item) => (
                  <tr key={item.ingredient.id}>
                    <td className="font-medium text-slate-900">{item.ingredient.name}</td>
                    <td>{item.ingredient.category || '—'}</td>
                    <td className="text-center">
                      {item.daysUnderPar > 0 ? (
                        <span className="inline-block px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded">
                          {item.daysUnderPar}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="text-right">
                      {item.avgCount > 0 ? `${item.avgCount} ${item.ingredient.unit}` : '—'}
                    </td>
                    <td className="text-right">
                      {item.totalRestocked > 0 ? `${item.totalRestocked} ${item.ingredient.unit}` : '—'}
                    </td>
                    <td className="text-right">{item.ingredient.par_level} {item.ingredient.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
