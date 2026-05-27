import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// Use placeholder values at build time if env vars aren't set; real requests will fail gracefully.
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Re-export types for backwards compat
export type {
  InventoryItem,
  InventoryCategory,
  Recipe,
  RecipeIngredient,
  InventoryCount,
  InventoryCountItem,
  InventoryTransaction,
  UserProfile,
  AppSetting,
} from './types';
