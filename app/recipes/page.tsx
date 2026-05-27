'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Edit2, ToggleLeft, ToggleRight, UtensilsCrossed } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { formatCurrency } from '@/lib/utils';
import type { Recipe } from '@/lib/types';

interface RecipeWithCost extends Recipe {
  ingredient_cost: number;
  recipe_ingredients?: any[];
}

export default function RecipesPage() {
  const { isOwner } = useAuth();
  const [recipes, setRecipes] = useState<RecipeWithCost[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRecipes = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('recipes')
      .select('*, recipe_ingredients(quantity, unit, inventory_items(name, cost_per_unit, unit))')
      .is('deleted_at', null)
      .order('name');

    if (data) {
      const withCost: RecipeWithCost[] = data.map((r: any) => {
        const ingredientCost = (r.recipe_ingredients ?? []).reduce(
          (sum: number, ri: any) => sum + (ri.quantity * (ri.inventory_items?.cost_per_unit ?? 0)),
          0
        );
        return { ...r, ingredient_cost: ingredientCost };
      });
      setRecipes(withCost);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  const toggleActive = async (recipe: Recipe) => {
    await supabase.from('recipes').update({ active: !recipe.active }).eq('id', recipe.id);
    loadRecipes();
  };

  return (
    <AppShell>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Recipes</h1>
          <p className="page-subtitle">{recipes.filter((r) => r.active).length} active recipes</p>
        </div>
        <Link href="/recipes/new" className="btn btn-primary">
          <Plus className="w-4 h-4" />
          New Recipe
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      ) : recipes.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">🍵</p>
          <p className="empty-title">No recipes yet</p>
          <p className="empty-text mb-4">Add recipes to track ingredient usage automatically</p>
          <Link href="/recipes/new" className="btn btn-primary">
            <Plus className="w-4 h-4" />
            Create First Recipe
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.map((recipe) => {
            const margin = recipe.selling_price - recipe.ingredient_cost;
            const marginPct = recipe.selling_price > 0
              ? (margin / recipe.selling_price) * 100
              : 0;

            return (
              <div
                key={recipe.id}
                className={`card flex flex-col gap-3 ${!recipe.active ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center">
                      <UtensilsCrossed className="w-4 h-4 text-amber-400" />
                    </div>
                    <span className={`badge ${recipe.active ? 'badge-green' : 'badge-gray'}`}>
                      {recipe.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link href={`/recipes/${recipe.id}`} className="btn btn-ghost btn-sm btn-icon">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      onClick={() => toggleActive(recipe)}
                      className="btn btn-ghost btn-sm btn-icon"
                    >
                      {recipe.active ? (
                        <ToggleRight className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-100">{recipe.name}</h3>
                  {recipe.description && (
                    <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{recipe.description}</p>
                  )}
                </div>

                {isOwner && (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-700">
                    <div>
                      <p className="text-xs text-gray-500">Cost</p>
                      <p className="text-sm font-medium text-gray-200">
                        {formatCurrency(recipe.ingredient_cost)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Price</p>
                      <p className="text-sm font-medium text-gray-200">
                        {formatCurrency(recipe.selling_price)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Margin</p>
                      <p className={`text-sm font-medium ${marginPct > 60 ? 'text-emerald-400' : marginPct > 40 ? 'text-amber-400' : 'text-red-400'}`}>
                        {marginPct.toFixed(0)}%
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-xs text-gray-600">
                    {(recipe.recipe_ingredients ?? []).length} ingredient{(recipe.recipe_ingredients ?? []).length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
