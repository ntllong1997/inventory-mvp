'use client';

export const dynamic = 'force-dynamic';

import { AppShell } from '@/components/AppShell';
import { RecipeForm } from '@/components/RecipeForm';

export default function NewRecipePage() {
  return (
    <AppShell>
      <div className="page-header">
        <h1 className="page-title">New Recipe</h1>
        <p className="page-subtitle">Create a recipe to track ingredient usage</p>
      </div>
      <div className="card">
        <RecipeForm />
      </div>
    </AppShell>
  );
}
