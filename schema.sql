-- Inventory Check MVP Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Ingredients table
CREATE TABLE ingredients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    category TEXT,
    unit TEXT NOT NULL,
    par_level NUMERIC NOT NULL DEFAULT 0,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily counts table
CREATE TABLE daily_counts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    count_on_hand NUMERIC NOT NULL,
    entered_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(date, ingredient_id)
);

-- Restocks table
CREATE TABLE restocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL,
    ingredient_id UUID NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
    restock_qty NUMERIC NOT NULL,
    note TEXT,
    entered_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit log table
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type TEXT NOT NULL, -- 'ingredient', 'daily_count', 'restock'
    entity_id UUID NOT NULL,
    action TEXT NOT NULL, -- 'create', 'update', 'delete'
    field TEXT,
    old_value TEXT,
    new_value TEXT,
    changed_by TEXT NOT NULL,
    changed_at TIMESTAMPTZ DEFAULT NOW(),
    meta JSONB
);

-- Indexes for performance
CREATE INDEX idx_daily_counts_date ON daily_counts(date);
CREATE INDEX idx_daily_counts_ingredient ON daily_counts(ingredient_id);
CREATE INDEX idx_restocks_date ON restocks(date);
CREATE INDEX idx_restocks_ingredient ON restocks(ingredient_id);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_changed_at ON audit_log(changed_at DESC);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to ingredients
CREATE TRIGGER trigger_ingredients_updated_at
    BEFORE UPDATE ON ingredients
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- Sample data
INSERT INTO ingredients (name, category, unit, par_level) VALUES
    ('Taro Powder', 'Powder', 'g', 500),
    ('Black Tea Leaves', 'Tea', 'g', 300),
    ('Tapioca Pearls', 'Toppings', 'g', 1000),
    ('Whole Milk', 'Dairy', 'ml', 2000),
    ('Brown Sugar', 'Sweetener', 'g', 800),
    ('Strawberry Puree', 'Fruit', 'ml', 500),
    ('Matcha Powder', 'Powder', 'g', 200),
    ('Plastic Cups (Large)', 'Supplies', 'pcs', 200),
    ('Straws', 'Supplies', 'pcs', 500),
    ('Honey', 'Sweetener', 'ml', 300);
