'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { RecipeForm } from '@/components/RecipeForm';
import { supabase } from '@/lib/supabase';

export default function EditRecipePage() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('recipes')
      .select('*, recipe_ingredients(*, inventory_items(*))')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        setRecipe(data);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <div className="spinner w-8 h-8" />
        </div>
      </AppShell>
    );
  }

  if (!recipe) {
    return (
      <AppShell>
        <div className="empty-state">
          <p className="empty-icon">🔍</p>
          <p className="empty-title">Recipe not found</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="page-header">
        <h1 className="page-title">Edit: {recipe.name}</h1>
        <p className="page-subtitle">Update recipe details and ingredients</p>
      </div>
      <div className="card">
        <RecipeForm
          recipeId={id}
          initialData={{
            name: recipe.name,
            description: recipe.description ?? '',
            selling_price: recipe.selling_price,
            active: recipe.active,
            ingredients: recipe.recipe_ingredients ?? [],
          }}
        />
      </div>
    </AppShell>
  );
}
