DROP TABLE IF EXISTS stock_movements, products, suppliers, categories, users CASCADE;
DROP TYPE IF EXISTS user_role, movement_type;

CREATE TYPE user_role AS ENUM ('admin', 'manager', 'staff');
CREATE TYPE movement_type AS ENUM ('in', 'out', 'adjustment');

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'staff',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE suppliers (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL,
  email TEXT,
  phone TEXT
);

CREATE TABLE products (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  sku           TEXT NOT NULL UNIQUE,
  description   TEXT,
  unit_price    NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  category_id   INT REFERENCES categories(id) ON DELETE SET NULL,
  supplier_id   INT REFERENCES suppliers(id) ON DELETE SET NULL,
  quantity      INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  reorder_level INT NOT NULL DEFAULT 5 CHECK (reorder_level >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit trail: rows here are only ever inserted, never updated or deleted.
CREATE TABLE stock_movements (
  id              SERIAL PRIMARY KEY,
  product_id      INT NOT NULL REFERENCES products(id),
  type            movement_type NOT NULL,
  quantity_change INT NOT NULL,
  quantity_after  INT NOT NULL,
  reason          TEXT,
  performed_by    INT NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_name ON products (name);
CREATE INDEX idx_movements_product ON stock_movements (product_id, created_at DESC);
