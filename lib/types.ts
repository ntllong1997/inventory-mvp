// ============================================================
// Core domain types matching database schema
// ============================================================

export type UserRole = 'owner' | 'manager';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryCategory {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category_id: string | null;
  barcode: string | null;
  sku: string | null;
  unit: string;
  current_quantity: number;
  cost_per_unit: number;
  min_stock_threshold: number;
  notes: string | null;
  active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  inventory_categories?: InventoryCategory | null;
}

export interface Recipe {
  id: string;
  name: string;
  description: string | null;
  selling_price: number;
  active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  recipe_ingredients?: RecipeIngredient[];
}

export interface RecipeIngredient {
  id: string;
  recipe_id: string;
  inventory_item_id: string;
  quantity: number;
  unit: string;
  created_at: string;
  // Joined
  inventory_items?: InventoryItem;
}

export type CountType = 'full' | 'daily';
export type CountStatus = 'in_progress' | 'completed' | 'cancelled';

export interface InventoryCount {
  id: string;
  count_type: CountType;
  status: CountStatus;
  counted_by_name: string | null;
  notes: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  // Joined
  inventory_count_items?: InventoryCountItem[];
}

export interface InventoryCountItem {
  id: string;
  count_id: string;
  inventory_item_id: string;
  expected_quantity: number;
  counted_quantity: number | null;
  variance: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  inventory_items?: InventoryItem;
}

export type TransactionType =
  | 'adjustment'
  | 'count_correction'
  | 'recipe_deduction'
  | 'waste'
  | 'restock'
  | 'initial';

export interface InventoryTransaction {
  id: string;
  inventory_item_id: string;
  transaction_type: TransactionType;
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  reference_id: string | null;
  reference_type: string | null;
  notes: string | null;
  created_by_name: string | null;
  created_at: string;
  // Joined
  inventory_items?: InventoryItem;
}

export interface AppSetting {
  id: string;
  key: string;
  value: string | null;
  updated_at: string;
}

// ============================================================
// Derived / computed types
// ============================================================

export interface LowStockItem {
  item: InventoryItem;
  shortage: number;
}

export interface RecipeCost {
  recipe: Recipe;
  ingredient_cost: number;
  selling_price: number;
  margin: number;
  margin_pct: number;
}

export interface InventoryValuation {
  total_value: number;
  item_count: number;
  low_stock_count: number;
}

// ============================================================
// Form types
// ============================================================

export interface InventoryItemForm {
  name: string;
  category_id: string;
  barcode: string;
  sku: string;
  unit: string;
  current_quantity: number;
  cost_per_unit: number;
  min_stock_threshold: number;
  notes: string;
  active: boolean;
}

export interface RecipeForm {
  name: string;
  description: string;
  selling_price: number;
  active: boolean;
  ingredients: RecipeIngredientForm[];
}

export interface RecipeIngredientForm {
  inventory_item_id: string;
  quantity: number;
  unit: string;
}

export interface CountForm {
  count_type: CountType;
  counted_by_name: string;
  notes: string;
}
