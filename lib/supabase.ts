import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Ingredient = {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  par_level: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type DailyCount = {
  id: string;
  date: string;
  ingredient_id: string;
  count_on_hand: number;
  entered_by: string;
  created_at: string;
};

export type Restock = {
  id: string;
  date: string;
  ingredient_id: string;
  restock_qty: number;
  note: string | null;
  entered_by: string;
  created_at: string;
};

export type AuditLog = {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  changed_at: string;
  meta: any;
};
