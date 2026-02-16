'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase, Ingredient, DailyCount } from '@/lib/supabase';
import { createAuditLog } from '@/lib/audit';
import Navigation from '@/components/Navigation';
import { useRouter } from 'next/navigation';

export default function CountPage() {
  const { mode, username } = useAuth();
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [existingCounts, setExistingCounts] = useState<Record<string, DailyCount>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!mode) {
      router.push('/');
      return;
    }
    loadData();
  }, [mode, date]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ingredientsRes, countsRes] = await Promise.all([
        supabase
          .from('ingredients')
          .select('*')
          .eq('active', true)
          .order('name'),
        supabase
          .from('daily_counts')
          .select('*')
          .eq('date', date),
      ]);

      if (ingredientsRes.data) {
        setIngredients(ingredientsRes.data);
      }

      if (countsRes.data) {
        const existingMap: Record<string, DailyCount> = {};
        const countMap: Record<string, string> = {};
        countsRes.data.forEach((count) => {
          existingMap[count.ingredient_id] = count;
          countMap[count.ingredient_id] = String(count.count_on_hand);
        });
        setExistingCounts(existingMap);
        setCounts(countMap);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setMessage({ type: 'error', text: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  const handleCountChange = (ingredientId: string, value: string) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setCounts((prev) => ({ ...prev, [ingredientId]: value }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const ingredient of ingredients) {
        const countValue = counts[ingredient.id];
        if (countValue === undefined || countValue === '') continue;

        const count = parseFloat(countValue);
        if (isNaN(count) || count < 0) {
          errorCount++;
          continue;
        }

        const existing = existingCounts[ingredient.id];

        if (existing) {
          const { error } = await supabase
            .from('daily_counts')
            .update({ count_on_hand: count })
            .eq('id', existing.id);

          if (!error) {
            await createAuditLog({
              entityType: 'daily_count',
              entityId: existing.id,
              action: 'update',
              field: 'count_on_hand',
              oldValue: existing.count_on_hand,
              newValue: count,
              changedBy: username,
            });
            successCount++;
          } else {
            errorCount++;
          }
        } else {
          const { data, error } = await supabase
            .from('daily_counts')
            .insert({
              date,
              ingredient_id: ingredient.id,
              count_on_hand: count,
              entered_by: username,
            })
            .select()
            .single();

          if (!error && data) {
            await createAuditLog({
              entityType: 'daily_count',
              entityId: data.id,
              action: 'create',
              changedBy: username,
            });
            successCount++;
          } else {
            errorCount++;
          }
        }
      }

      if (errorCount === 0) {
        setMessage({ type: 'success', text: `Saved ${successCount} counts successfully!` });
        loadData();
      } else {
        setMessage({ 
          type: 'error', 
          text: `Saved ${successCount} counts, ${errorCount} failed` 
        });
      }
    } catch (error) {
      console.error('Error saving counts:', error);
      setMessage({ type: 'error', text: 'Failed to save counts' });
    } finally {
      setSaving(false);
    }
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
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Daily Inventory Count</h1>
          <p className="text-slate-600">Enter ending inventory for each ingredient</p>
        </div>

        <div className="card mb-6">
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
        </div>

        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Category</th>
                  <th>Unit</th>
                  <th className="text-right">Par Level</th>
                  <th className="text-right">Count</th>
                  <th className="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ingredient) => {
                  const countValue = counts[ingredient.id];
                  const count = countValue ? parseFloat(countValue) : null;
                  const isUnderPar = count !== null && count < ingredient.par_level;

                  return (
                    <tr key={ingredient.id}>
                      <td className="font-medium text-slate-900">{ingredient.name}</td>
                      <td>{ingredient.category || '—'}</td>
                      <td>{ingredient.unit}</td>
                      <td className="text-right">{ingredient.par_level}</td>
                      <td>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={countValue || ''}
                          onChange={(e) => handleCountChange(ingredient.id, e.target.value)}
                          className="input text-right"
                          placeholder="0"
                        />
                      </td>
                      <td className="text-center">
                        {count !== null && (
                          <span
                            className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                              isUnderPar
                                ? 'bg-red-100 text-red-700'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {isUnderPar ? '⚠️ Under' : '✓ OK'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary"
            >
              {saving ? 'Saving...' : 'Save Counts'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
