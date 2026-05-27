'use client';

export const dynamic = 'force-dynamic';

import { AppShell } from '@/components/AppShell';
import { InventoryItemFormComponent } from '@/components/InventoryItemForm';

export default function NewInventoryItemPage() {
  return (
    <AppShell>
      <div className="page-header">
        <h1 className="page-title">Add Inventory Item</h1>
        <p className="page-subtitle">Create a new item in your inventory catalog</p>
      </div>
      <div className="card">
        <InventoryItemFormComponent />
      </div>
    </AppShell>
  );
}
