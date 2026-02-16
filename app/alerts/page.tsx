'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase, Ingredient, DailyCount } from '@/lib/supabase';
import Navigation from '@/components/Navigation';
import { useRouter } from 'next/navigation';

type UnderParItem = {
  ingredient: Ingredient;
  count: number;
  deficit: number;
};

export default function AlertsPage() {
  const { mode } = useAuth();
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [underParItems, setUnderParItems] = useState<UnderParItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (mode !== 'manager') {
      router.push('/');
      return;
    }
    loadAlerts();
  }, [mode, date]);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const { data: counts } = await supabase
        .from('daily_counts')
        .select('*, ingredients(*)')
        .eq('date', date);

      if (counts) {
        const underPar = counts
          .filter((count: any) => {
            const ingredient = count.ingredients;
            return ingredient && count.count_on_hand < ingredient.par_level;
          })
          .map((count: any) => ({
            ingredient: count.ingredients,
            count: count.count_on_hand,
            deficit: count.ingredients.par_level - count.count_on_hand,
          }));

        setUnderParItems(underPar);
      }
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateReport = () => {
    if (underParItems.length === 0) {
      return `Under Par Report (${date}): All items at or above par level ✓`;
    }

    let report = `Under Par Report (${date}):\n\n`;
    underParItems.forEach((item) => {
      report += `• ${item.ingredient.name}: ${item.count}${item.ingredient.unit} (Par: ${item.ingredient.par_level}${item.ingredient.unit}, Short: ${item.deficit}${item.ingredient.unit})\n`;
    });
    return report;
  };

  const copyReport = () => {
    navigator.clipboard.writeText(generateReport());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Under-Par Alerts</h1>
          <p className="text-slate-600">Items below par level requiring attention</p>
        </div>

        <div className="card mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <label htmlFor="date" className="text-sm font-medium text-slate-700">
                Date:
              </label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input max-w-xs"
              />
            </div>
            <button onClick={copyReport} className="btn btn-primary">
              {copied ? '✓ Copied!' : '📋 Copy Report'}
            </button>
          </div>
        </div>

        {underParItems.length === 0 ? (
          <div className="card text-center py-12">
            <div className="text-5xl mb-4">✅</div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              All Items at Par Level
            </h3>
            <p className="text-slate-600">No items are below par for this date</p>
          </div>
        ) : (
          <div className="card">
            <div className="flex items-center gap-2 mb-6">
              <span className="text-2xl">⚠️</span>
              <h2 className="text-xl font-semibold text-slate-900">
                {underParItems.length} Item{underParItems.length !== 1 ? 's' : ''} Under Par
              </h2>
            </div>

            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ingredient</th>
                    <th>Category</th>
                    <th className="text-right">Current Count</th>
                    <th className="text-right">Par Level</th>
                    <th className="text-right">Deficit</th>
                  </tr>
                </thead>
                <tbody>
                  {underParItems.map((item) => (
                    <tr key={item.ingredient.id}>
                      <td className="font-medium text-slate-900">{item.ingredient.name}</td>
                      <td>{item.ingredient.category || '—'}</td>
                      <td className="text-right">
                        <span className="text-red-600 font-medium">
                          {item.count} {item.ingredient.unit}
                        </span>
                      </td>
                      <td className="text-right">
                        {item.ingredient.par_level} {item.ingredient.unit}
                      </td>
                      <td className="text-right">
                        <span className="inline-block px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded">
                          -{item.deficit} {item.ingredient.unit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
