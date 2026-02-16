import { supabase } from './supabase';

export async function createAuditLog({
  entityType,
  entityId,
  action,
  field,
  oldValue,
  newValue,
  changedBy,
  meta,
}: {
  entityType: string;
  entityId: string;
  action: 'create' | 'update' | 'delete';
  field?: string;
  oldValue?: any;
  newValue?: any;
  changedBy: string;
  meta?: any;
}) {
  const { error } = await supabase.from('audit_log').insert({
    entity_type: entityType,
    entity_id: entityId,
    action,
    field,
    old_value: oldValue !== undefined ? String(oldValue) : null,
    new_value: newValue !== undefined ? String(newValue) : null,
    changed_by: changedBy,
    meta,
  });

  if (error) {
    console.error('Failed to create audit log:', error);
  }
}
