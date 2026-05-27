-- ============================================================
-- Inventory MVP - Complete Database Schema
-- ============================================================
-- Run this in Supabase SQL editor after creating a project

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USER PROFILES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'manager' CHECK (role IN ('owner', 'manager')),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INVENTORY CATEGORIES
-- ============================================================
CREATE TABLE inventory_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  color TEXT DEFAULT '#6B7280',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INVENTORY ITEMS
-- ============================================================
CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  category_id UUID REFERENCES inventory_categories(id) ON DELETE SET NULL,
  barcode TEXT,
  sku TEXT,
  unit TEXT NOT NULL,
  current_quantity NUMERIC DEFAULT 0,
  cost_per_unit NUMERIC DEFAULT 0,
  min_stock_threshold NUMERIC DEFAULT 0,
  notes TEXT,
  active BOOLEAN DEFAULT TRUE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RECIPES
-- ============================================================
CREATE TABLE recipes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  selling_price NUMERIC DEFAULT 0,
  active BOOLEAN DEFAULT TRUE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RECIPE INGREDIENTS
-- ============================================================
CREATE TABLE recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipe_id UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
  quantity NUMERIC NOT NULL,
  unit TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(recipe_id, inventory_item_id)
);

-- ============================================================
-- INVENTORY COUNT SESSIONS
-- ============================================================
CREATE TABLE inventory_counts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  count_type TEXT NOT NULL DEFAULT 'full' CHECK (count_type IN ('full', 'daily')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'cancelled')),
  counted_by_name TEXT,
  notes TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INVENTORY COUNT ITEMS
-- ============================================================
CREATE TABLE inventory_count_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  count_id UUID NOT NULL REFERENCES inventory_counts(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  expected_quantity NUMERIC DEFAULT 0,
  counted_quantity NUMERIC,
  variance NUMERIC GENERATED ALWAYS AS (
    CASE WHEN counted_quantity IS NOT NULL
    THEN counted_quantity - expected_quantity
    ELSE NULL END
  ) STORED,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(count_id, inventory_item_id)
);

-- ============================================================
-- INVENTORY TRANSACTIONS
-- ============================================================
CREATE TABLE inventory_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE RESTRICT,
  transaction_type TEXT NOT NULL CHECK (
    transaction_type IN ('adjustment', 'count_correction', 'recipe_deduction', 'waste', 'restock', 'initial')
  ),
  quantity_change NUMERIC NOT NULL,
  quantity_before NUMERIC NOT NULL DEFAULT 0,
  quantity_after NUMERIC NOT NULL DEFAULT 0,
  reference_id UUID,
  reference_type TEXT,
  notes TEXT,
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- APP SETTINGS
-- ============================================================
CREATE TABLE app_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_inventory_items_category ON inventory_items(category_id);
CREATE INDEX idx_inventory_items_barcode ON inventory_items(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_inventory_items_active ON inventory_items(active) WHERE deleted_at IS NULL;
CREATE INDEX idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX idx_recipe_ingredients_item ON recipe_ingredients(inventory_item_id);
CREATE INDEX idx_count_items_count ON inventory_count_items(count_id);
CREATE INDEX idx_transactions_item ON inventory_transactions(inventory_item_id);
CREATE INDEX idx_transactions_created ON inventory_transactions(created_at DESC);

-- ============================================================
-- TRIGGERS: updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_user_profiles_updated BEFORE UPDATE ON user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_inventory_items_updated BEFORE UPDATE ON inventory_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_recipes_updated BEFORE UPDATE ON recipes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_count_items_updated BEFORE UPDATE ON inventory_count_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_count_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth_all" ON user_profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON inventory_categories FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON inventory_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON recipes FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON recipe_ingredients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON inventory_counts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON inventory_count_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON inventory_transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_all" ON app_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT INTO inventory_categories (name, color, sort_order) VALUES
  ('Ingredients', '#F59E0B', 1),
  ('Packaging',   '#6366F1', 2),
  ('Meat',        '#EF4444', 3),
  ('Frozen',      '#3B82F6', 4),
  ('Sauces',      '#F97316', 5),
  ('Cleaning',    '#10B981', 6),
  ('Merchandise', '#8B5CF6', 7);

INSERT INTO inventory_items (name, unit, current_quantity, cost_per_unit, min_stock_threshold, notes, category_id)
SELECT i.name, i.unit, i.qty::numeric, i.cost::numeric, i.threshold::numeric, i.notes,
       (SELECT id FROM inventory_categories WHERE name = i.cat)
FROM (VALUES
  ('Black Tea Leaves',  'g',   '500', '0.05',  '200', 'Assam blend',        'Ingredients'),
  ('Taro Powder',       'g',   '300', '0.08',  '150', NULL,                 'Ingredients'),
  ('Matcha Powder',     'g',   '200', '0.15',  '100', 'Grade A ceremonial', 'Ingredients'),
  ('Brown Sugar',       'g',   '800', '0.003', '300', NULL,                 'Ingredients'),
  ('Whole Milk',        'ml',  '3000','0.002', '1000','Fresh daily',        'Ingredients'),
  ('Tapioca Pearls',    'g',   '1000','0.01',  '400', 'Cook daily',         'Ingredients'),
  ('Strawberry Puree',  'ml',  '500', '0.008', '200', NULL,                 'Ingredients'),
  ('Honey',             'ml',  '400', '0.006', '150', NULL,                 'Ingredients'),
  ('Plastic Cups 16oz', 'pcs', '300', '0.12',  '100', NULL,                 'Packaging'),
  ('Plastic Cups 24oz', 'pcs', '200', '0.15',  '100', NULL,                 'Packaging'),
  ('Lids (Flat)',       'pcs', '400', '0.05',  '150', NULL,                 'Packaging'),
  ('Lids (Dome)',       'pcs', '300', '0.06',  '150', NULL,                 'Packaging'),
  ('Straws (Regular)',  'pcs', '500', '0.02',  '200', NULL,                 'Packaging'),
  ('Straws (Wide)',     'pcs', '300', '0.03',  '100', NULL,                 'Packaging'),
  ('Paper Bags',        'pcs', '200', '0.08',  '80',  NULL,                 'Packaging')
) AS i(name, unit, qty, cost, threshold, notes, cat);

INSERT INTO recipes (name, description, selling_price) VALUES
  ('Brown Sugar Milk Tea', 'Classic brown sugar milk tea with tapioca', 5.50),
  ('Taro Milk Tea',        'Creamy taro-flavored milk tea',             5.50),
  ('Matcha Latte',         'Premium matcha with steamed milk',          6.00),
  ('Strawberry Fruit Tea', 'Refreshing strawberry fruit tea',           5.00);

INSERT INTO recipe_ingredients (recipe_id, inventory_item_id, quantity, unit)
SELECT r.id, i.id, ri.qty::numeric, ri.unit
FROM (VALUES
  ('Brown Sugar Milk Tea', 'Black Tea Leaves',  '200', 'ml'),
  ('Brown Sugar Milk Tea', 'Brown Sugar',       '30',  'g'),
  ('Brown Sugar Milk Tea', 'Whole Milk',        '100', 'ml'),
  ('Brown Sugar Milk Tea', 'Tapioca Pearls',    '50',  'g'),
  ('Brown Sugar Milk Tea', 'Plastic Cups 16oz', '1',   'pcs'),
  ('Brown Sugar Milk Tea', 'Lids (Flat)',       '1',   'pcs'),
  ('Brown Sugar Milk Tea', 'Straws (Wide)',     '1',   'pcs'),
  ('Taro Milk Tea',        'Taro Powder',       '40',  'g'),
  ('Taro Milk Tea',        'Whole Milk',        '150', 'ml'),
  ('Taro Milk Tea',        'Brown Sugar',       '20',  'g'),
  ('Taro Milk Tea',        'Tapioca Pearls',    '50',  'g'),
  ('Taro Milk Tea',        'Plastic Cups 16oz', '1',   'pcs'),
  ('Taro Milk Tea',        'Lids (Flat)',       '1',   'pcs'),
  ('Taro Milk Tea',        'Straws (Wide)',     '1',   'pcs'),
  ('Matcha Latte',         'Matcha Powder',     '8',   'g'),
  ('Matcha Latte',         'Whole Milk',        '200', 'ml'),
  ('Matcha Latte',         'Honey',             '20',  'ml'),
  ('Matcha Latte',         'Plastic Cups 16oz', '1',   'pcs'),
  ('Matcha Latte',         'Lids (Dome)',       '1',   'pcs'),
  ('Matcha Latte',         'Straws (Regular)',  '1',   'pcs'),
  ('Strawberry Fruit Tea', 'Black Tea Leaves',  '150', 'ml'),
  ('Strawberry Fruit Tea', 'Strawberry Puree',  '60',  'ml'),
  ('Strawberry Fruit Tea', 'Brown Sugar',       '15',  'g'),
  ('Strawberry Fruit Tea', 'Plastic Cups 24oz', '1',   'pcs'),
  ('Strawberry Fruit Tea', 'Lids (Dome)',       '1',   'pcs'),
  ('Strawberry Fruit Tea', 'Straws (Regular)',  '1',   'pcs')
) AS ri(recipe_name, item_name, qty, unit)
JOIN recipes r ON r.name = ri.recipe_name
JOIN inventory_items i ON i.name = ri.item_name;

INSERT INTO app_settings (key, value) VALUES
  ('store_name', 'My Bubble Tea Shop'),
  ('currency', 'USD'),
  ('timezone', 'America/Los_Angeles');
