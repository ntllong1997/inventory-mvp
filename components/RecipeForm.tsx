'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatCurrency } from '@/lib/utils';
import type { InventoryItem, RecipeIngredientForm } from '@/lib/types';

const UNITS = ['g', 'kg', 'ml', 'L', 'pcs', 'oz', 'cup', 'tbsp', 'tsp'];

interface Props {
  recipeId?: string;
  initialData?: {
    name: string;
    description: string;
    selling_price: number;
    active: boolean;
    ingredients: Array<{
      id: string;
      inventory_item_id: string;
      quantity: number;
      unit: string;
      inventory_items?: InventoryItem;
    }>;
  };
}

export function RecipeForm({ recipeId, initialData }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initialData?.name ?? '');
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [sellingPrice, setSellingPrice] = useState(initialData?.selling_price ?? 0);
  const [active, setActive] = useState(initialData?.active ?? true);
  const [ingredients, setIngredients] = useState<RecipeIngredientForm[]>(
    initialData?.ingredients.map((i) => ({
      inventory_item_id: i.inventory_item_id,
      quantity: i.quantity,
      unit: i.unit,
    })) ?? []
  );
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase
      .from('inventory_items')
      .select('*')
      .eq('active', true)
      .is('deleted_at', null)
      .order('name')
      .then(({ data }) => setInventoryItems((data ?? []) as InventoryItem[]));
  }, []);

  const addIngredient = () => {
    setIngredients((prev) => [
      ...prev,
      { inventory_item_id: '', quantity: 0, unit: 'g' },
    ]);
  };

  const removeIngredient = (idx: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateIngredient = (idx: number, field: keyof RecipeIngredientForm, value: any) => {
    setIngredients((prev) =>
      prev.map((ing, i) => {
        if (i !== idx) return ing;
        if (field === 'inventory_item_id') {
          const item = inventoryItems.find((it) => it.id === value);
          return { ...ing, inventory_item_id: value, unit: item?.unit ?? ing.unit };
        }
        return { ...ing, [field]: value };
      })
    );
  };

  const ingredientCost = ingredients.reduce((sum, ing) => {
    const item = inventoryItems.find((i) => i.id === ing.inventory_item_id);
    return sum + (item ? ing.quantity * item.cost_per_unit : 0);
  }, 0);

  const margin = sellingPrice - ingredientCost;
  const marginPct = sellingPrice > 0 ? (margin / sellingPrice) * 100 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Recipe name is required');

    setSaving(true);
    setError('');

    let savedId = recipeId;

    if (recipeId) {
      const { error: err } = await supabase
        .from('recipes')
        .update({ name: name.trim(), description: description.trim() || null, selling_price: sellingPrice, active })
        .eq('id', recipeId);
      if (err) { setError(err.message); setSaving(false); return; }

      // Delete and re-insert ingredients
      await supabase.from('recipe_ingredients').delete().eq('recipe_id', recipeId);
    } else {
      const { data, error: err } = await supabase
        .from('recipes')
        .insert({ name: name.trim(), description: description.trim() || null, selling_price: sellingPrice, active })
        .select()
        .single();
      if (err || !data) { setError(err?.message ?? 'Failed to save'); setSaving(false); return; }
      savedId = data.id;
    }

    // Insert ingredients
    const validIngredients = ingredients.filter(
      (i) => i.inventory_item_id && i.quantity > 0
    );
    if (validIngredients.length > 0) {
      const { error: ingErr } = await supabase.from('recipe_ingredients').insert(
        validIngredients.map((i) => ({
          recipe_id: savedId,
          inventory_item_id: i.inventory_item_id,
          quantity: i.quantity,
          unit: i.unit,
        }))
      );
      if (ingErr) { setError(ingErr.message); setSaving(false); return; }
    }

    router.push('/recipes');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Basic info */}
        <div className="space-y-4">
          <div className="form-group">
            <label className="form-label">Recipe Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder="e.g. Brown Sugar Milk Tea"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input"
              rows={2}
              placeholder="Optional description"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Selling Price</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
              <input
                type="number"
                inputMode="decimal"
                value={sellingPrice || ''}
                onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
                className="input pl-7"
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-amber-500 focus:ring-amber-500"
              />
              <span className="form-label mb-0">Active recipe</span>
            </label>
          </div>

          {/* Cost summary */}
          {ingredientCost > 0 && (
            <div className="card-sm border border-gray-600 space-y-2">
              <p className="section-title mb-1">Cost Breakdown</p>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Ingredient cost</span>
                <span className="text-gray-200">{formatCurrency(ingredientCost)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Selling price</span>
                <span className="text-gray-200">{formatCurrency(sellingPrice)}</span>
              </div>
              <div className="flex justify-between text-sm font-medium border-t border-gray-700 pt-2">
                <span className="text-gray-300">Margin</span>
                <span className={marginPct > 60 ? 'text-emerald-400' : marginPct > 40 ? 'text-amber-400' : 'text-red-400'}>
                  {formatCurrency(margin)} ({marginPct.toFixed(1)}%)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Ingredients */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="form-label mb-0">Ingredients</p>
            <button type="button" onClick={addIngredient} className="btn btn-secondary btn-sm">
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          {ingredients.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed border-gray-700 rounded-lg">
              <p className="text-sm text-gray-500">No ingredients yet</p>
              <button type="button" onClick={addIngredient} className="btn btn-ghost btn-sm mt-2">
                <Plus className="w-3.5 h-3.5" />
                Add ingredient
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {ingredients.map((ing, idx) => {
                const item = inventoryItems.find((i) => i.id === ing.inventory_item_id);
                const cost = item ? ing.quantity * item.cost_per_unit : 0;

                return (
                  <div key={idx} className="flex items-center gap-2 p-2.5 bg-gray-900 rounded-lg border border-gray-700">
                    <div className="flex-1 min-w-0">
                      <select
                        value={ing.inventory_item_id}
                        onChange={(e) => updateIngredient(idx, 'inventory_item_id', e.target.value)}
                        className="input py-1.5 text-xs"
                      >
                        <option value="">Select item…</option>
                        {inventoryItems.map((i) => (
                          <option key={i.id} value={i.id}>{i.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        inputMode="decimal"
                        value={ing.quantity || ''}
                        onChange={(e) => updateIngredient(idx, 'quantity', parseFloat(e.target.value) || 0)}
                        className="input w-20 py-1.5 text-xs text-right"
                        placeholder="0"
                        min="0"
                        step="0.01"
                      />
                      <select
                        value={ing.unit}
                        onChange={(e) => updateIngredient(idx, 'unit', e.target.value)}
                        className="input w-16 py-1.5 text-xs"
                      >
                        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                        {item && !UNITS.includes(item.unit) && (
                          <option value={item.unit}>{item.unit}</option>
                        )}
                      </select>
                    </div>
                    {cost > 0 && (
                      <span className="text-xs text-gray-500 w-14 text-right shrink-0">
                        {formatCurrency(cost)}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      className="btn btn-ghost btn-icon p-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="flex items-center gap-3 pt-2">
        <button type="submit" disabled={saving} className="btn btn-primary">
          {saving ? <><span className="spinner w-4 h-4" /> Saving…</> : recipeId ? 'Save Changes' : 'Create Recipe'}
        </button>
        <button type="button" onClick={() => router.back()} className="btn btn-ghost">
          Cancel
        </button>
      </div>
    </form>
  );
}
