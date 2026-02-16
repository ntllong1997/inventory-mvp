'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase, Ingredient, Restock } from '@/lib/supabase';
import { createAuditLog } from '@/lib/audit';
import Navigation from '@/components/Navigation';
import { useRouter } from 'next/navigation';

export default function RestockPage() {
  const { mode, username } = useAuth();
  const router = useRouter();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [restockQtys, setRestockQtys] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [recentRestocks, setRecentRestocks] = useState<(Restock & { ingredient: Ingredient })[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (mode !== 'manager') {
      router.push('/');
      return;
    }
    loadData();
  }, [mode, date]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ingredientsRes, restocksRes] = await Promise.all([
        supabase.from('ingredients').select('*').eq('active', true).order('name'),
        supabase.from('restocks').select('*, ingredients(*)').eq('date', date).order('created_at', { ascending: false }),
      ]);

      if (ingredientsRes.data) setIngredients(ingredientsRes.data);
      if (restocksRes.data) setRecentRestocks(restocksRes.data as any);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQtyChange = (ingredientId: string, value: string) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setRestockQtys((prev) => ({ ...prev, [ingredientId]: value }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      let count = 0;
      for (const [ingredientId, qty] of Object.entries(restockQtys)) {
        if (!qty || qty === '0') continue;
        
        const qtyNum = parseFloat(qty);
        if (isNaN(qtyNum) || qtyNum <= 0) continue;

        const { data, error } = await supabase
          .from('restocks')
          .insert({
            date,
            ingredient_id: ingredientId,
            restock_qty: qtyNum,
            note: notes[ingredientId] || null,
            entered_by: username,
          })
          .select()
          .single();

        if (!error && data) {
          await createAuditLog({
            entityType: 'restock',
            entityId: data.id,
            action: 'create',
            changedBy: username,
          });
          count++;
        }
      }

      if (count > 0) {
        setMessage({ type: 'success', text: `Recorded ${count} restock entries` });
        setRestockQtys({});
        setNotes({});
        loadData();
      } else {
        setMessage({ type: 'error', text: 'No valid restock quantities entered' });
      }
    } catch (error) {
      console.error('Error saving restocks:', error);
      setMessage({ type: 'error', text: 'Failed to save restocks' });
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
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Restock Entry</h1>
          <p className="text-slate-600">Record inventory restocked or ordered</p>
        </div>

        <div className="card mb-6">
          <label htmlFor="date" className="text-sm font-medium text-slate-700 mr-4">Date:</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input max-w-xs"
          />
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
            {message.text}
          </div>
        )}

        <div className="card mb-8">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Enter Restock Quantities</h2>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Unit</th>
                  <th className="text-right">Restock Qty</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ingredient) => (
                  <tr key={ingredient.id}>
                    <td className="font-medium text-slate-900">{ingredient.name}</td>
                    <td>{ingredient.unit}</td>
                    <td>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={restockQtys[ingredient.id] || ''}
                        onChange={(e) => handleQtyChange(ingredient.id, e.target.value)}
                        className="input text-right"
                        placeholder="0"
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={notes[ingredient.id] || ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [ingredient.id]: e.target.value }))}
                        className="input"
                        placeholder="Optional note"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-6 flex justify-end">
            <button onClick={handleSave} disabled={saving} className="btn btn-primary">
              {saving ? 'Saving...' : 'Save Restocks'}
            </button>
          </div>
        </div>

        {recentRestocks.length > 0 && (
          <div className="card">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Recent Restocks for {date}</h2>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ingredient</th>
                    <th className="text-right">Quantity</th>
                    <th>Note</th>
                    <th>Entered By</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRestocks.map((restock) => (
                    <tr key={restock.id}>
                      <td className="font-medium text-slate-900">{restock.ingredient.name}</td>
                      <td className="text-right">{restock.restock_qty} {restock.ingredient.unit}</td>
                      <td className="text-slate-600">{restock.note || '—'}</td>
                      <td>{restock.entered_by}</td>
                      <td className="text-sm text-slate-500">
                        {new Date(restock.created_at).toLocaleTimeString()}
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
