/*
# Create Scotts Furniture shop tables

1. New Tables
- `categories` — top-level product categories (Living Room, Bedroom, Dining, Office, Outdoor)
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `slug` (text, unique, not null)
  - `image` (text) — Cloudflare R2 filename or full URL
  - `description` (text)
  - `sort_order` (integer, default 0) — display ordering
- `subcategories` — sub-groups under each category (Sofas, Beds, Dining Tables, etc.)
  - `id` (uuid, primary key)
  - `category_id` (uuid, foreign key to categories, on delete cascade)
  - `name` (text, not null)
  - `slug` (text, not null)
- `products` — furniture items for sale
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `slug` (text, unique, not null)
  - `description` (text)
  - `price` (numeric(12,2), not null) — in KES
  - `old_price` (numeric(12,2)) — optional strikethrough price
  - `category_id` (uuid, foreign key to categories)
  - `subcategory_id` (uuid, foreign key to subcategories)
  - `image_url` (text) — R2 filename or full URL
  - `images` (jsonb) — array of extra image refs
  - `stock` (integer, default 0)
  - `featured` (boolean, default false)
  - `created_at` (timestamp)
- `orders` — customer checkout submissions
  - `id` (uuid, primary key)
  - `customer_name` (text, not null)
  - `phone` (text, not null)
  - `location` (text, not null)
  - `items` (jsonb, not null) — array of {product_id, name, price, qty}
  - `total` (numeric(12,2), not null)
  - `status` (text, default 'new')
  - `created_at` (timestamp)

2. Security
- Enable RLS on all four tables.
- Catalog reads (categories, subcategories, products): public SELECT for anon + authenticated —
  the storefront must be browsable without signing in.
- Product/category/subcategory writes: authenticated-only (the admin panel signs in via Supabase Auth).
- Orders: anyone (anon) can place an order; only authenticated admins can view/update them.
- Grants issued to anon / authenticated / service_role for the exact verbs the app uses.

3. Notes
- No auth.users foreign keys on shop data; the app is single-tenant with one admin login.
- R2 filenames are stored as plain strings; the frontend composes the public URL.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  image text,
  description text,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  price numeric(12,2) NOT NULL,
  old_price numeric(12,2),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  subcategory_id uuid REFERENCES subcategories(id) ON DELETE SET NULL,
  image_url text,
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  stock integer NOT NULL DEFAULT 0,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  phone text NOT NULL,
  location text NOT NULL,
  items jsonb NOT NULL,
  total numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subcategories_category ON subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON products(subcategory_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON categories, subcategories, products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON categories, subcategories, products TO authenticated;
GRANT INSERT ON orders TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories, subcategories, products, orders TO service_role;

DROP POLICY IF EXISTS "Public can read categories" ON categories;
CREATE POLICY "Public can read categories" ON categories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage categories" ON categories;
CREATE POLICY "Admins manage categories" ON categories
FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Admins update categories" ON categories;
CREATE POLICY "Admins update categories" ON categories
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admins delete categories" ON categories;
CREATE POLICY "Admins delete categories" ON categories
FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Public can read subcategories" ON subcategories;
CREATE POLICY "Public can read subcategories" ON subcategories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins insert subcategories" ON subcategories;
CREATE POLICY "Admins insert subcategories" ON subcategories
FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Admins update subcategories" ON subcategories;
CREATE POLICY "Admins update subcategories" ON subcategories
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admins delete subcategories" ON subcategories;
CREATE POLICY "Admins delete subcategories" ON subcategories
FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Public can read products" ON products;
CREATE POLICY "Public can read products" ON products
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins insert products" ON products;
CREATE POLICY "Admins insert products" ON products
FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Admins update products" ON products;
CREATE POLICY "Admins update products" ON products
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admins delete products" ON products;
CREATE POLICY "Admins delete products" ON products
FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can place orders" ON orders;
CREATE POLICY "Anyone can place orders" ON orders
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins view orders" ON orders;
CREATE POLICY "Admins view orders" ON orders
FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Admins update orders" ON orders;
CREATE POLICY "Admins update orders" ON orders
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admins delete orders" ON orders;
CREATE POLICY "Admins delete orders" ON orders
FOR DELETE TO authenticated USING (true);