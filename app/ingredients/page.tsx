'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { supabase, Ingredient } from '@/lib/supabase';
import { createAuditLog } from '@/lib/audit';
import Navigation from '@/components/Navigation';
import { useRouter } from 'next/navigation';

export default function IngredientsPage() {
  const { mode, username } = useAuth();
  const router = useRouter();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Ingredient>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', category: '', unit: 'g', par_level: 0 });

  useEffect(() => {
    if (mode !== 'manager') {
      router.push('/');
      return;
    }
    loadIngredients();
  }, [mode]);

  const loadIngredients = async () => {
    const { data } = await supabase.from('ingredients').select('*').order('name');
    if (data) setIngredients(data);
    setLoading(false);
  };

  const startEdit = (ingredient: Ingredient) => {
    setEditing(ingredient.id);
    setEditForm(ingredient);
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditForm({});
  };

  const saveEdit = async () => {
    if (!editing || !editForm) return;

    const original = ingredients.find((i) => i.id === editing);
    if (!original) return;

    const { error } = await supabase
      .from('ingredients')
      .update({
        name: editForm.name,
        category: editForm.category,
        unit: editForm.unit,
        par_level: editForm.par_level,
        active: editForm.active,
      })
      .eq('id', editing);

    if (!error) {
      if (original.par_level !== editForm.par_level) {
        await createAuditLog({
          entityType: 'ingredient',
          entityId: editing,
          action: 'update',
          field: 'par_level',
          oldValue: original.par_level,
          newValue: editForm.par_level,
          changedBy: username,
        });
      }
      loadIngredients();
      cancelEdit();
    }
  };

  const handleAdd = async () => {
    if (!addForm.name || !addForm.unit) return;

    const { data, error } = await supabase
      .from('ingredients')
      .insert(addForm)
      .select()
      .single();

    if (!error && data) {
      await createAuditLog({
        entityType: 'ingredient',
        entityId: data.id,
        action: 'create',
        changedBy: username,
      });
      setShowAddForm(false);
      setAddForm({ name: '', category: '', unit: 'g', par_level: 0 });
      loadIngredients();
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
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Ingredients</h1>
            <p className="text-slate-600">Manage ingredient catalog and par levels</p>
          </div>
          <button onClick={() => setShowAddForm(true)} className="btn btn-primary">
            + Add Ingredient
          </button>
        </div>

        {showAddForm && (
          <div className="card mb-6 bg-amber-50 border-amber-200">
            <h3 className="text-lg font-semibold mb-4">Add New Ingredient</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <input
                type="text"
                placeholder="Name"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                className="input"
              />
              <input
                type="text"
                placeholder="Category"
                value={addForm.category}
                onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                className="input"
              />
              <input
                type="text"
                placeholder="Unit (g, ml, pcs)"
                value={addForm.unit}
                onChange={(e) => setAddForm({ ...addForm, unit: e.target.value })}
                className="input"
              />
              <input
                type="number"
                placeholder="Par Level"
                value={addForm.par_level || ''}
                onChange={(e) => setAddForm({ ...addForm, par_level: parseFloat(e.target.value) || 0 })}
                className="input"
              />
            </div>
            <div className="flex gap-2">
              <button onClick={handleAdd} className="btn btn-primary">Save</button>
              <button onClick={() => setShowAddForm(false)} className="btn btn-secondary">Cancel</button>
            </div>
          </div>
        )}

        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Unit</th>
                  <th className="text-right">Par Level</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ingredient) => (
                  <tr key={ingredient.id}>
                    {editing === ingredient.id ? (
                      <>
                        <td>
                          <input
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="input"
                          />
                        </td>
                        <td>
                          <input
                            value={editForm.category || ''}
                            onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                            className="input"
                          />
                        </td>
                        <td>
                          <input
                            value={editForm.unit}
                            onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                            className="input"
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            value={editForm.par_level}
                            onChange={(e) => setEditForm({ ...editForm, par_level: parseFloat(e.target.value) })}
                            className="input text-right"
                          />
                        </td>
                        <td className="text-center">
                          <label className="flex items-center justify-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editForm.active}
                              onChange={(e) => setEditForm({ ...editForm, active: e.target.checked })}
                              className="rounded"
                            />
                            <span className="text-sm">Active</span>
                          </label>
                        </td>
                        <td className="text-center">
                          <button onClick={saveEdit} className="text-green-600 hover:text-green-700 mr-2">Save</button>
                          <button onClick={cancelEdit} className="text-slate-600 hover:text-slate-700">Cancel</button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="font-medium text-slate-900">{ingredient.name}</td>
                        <td>{ingredient.category || '—'}</td>
                        <td>{ingredient.unit}</td>
                        <td className="text-right">{ingredient.par_level}</td>
                        <td className="text-center">
                          <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${ingredient.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                            {ingredient.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="text-center">
                          <button onClick={() => startEdit(ingredient)} className="text-amber-600 hover:text-amber-700">
                            Edit
                          </button>
                        </td>
                      </>
                    )}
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
