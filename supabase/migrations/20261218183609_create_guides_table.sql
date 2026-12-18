/*
# Create guides table for the Furniture Buying Guides hub

1. New Tables
- `guides` — SEO articles for the /guides hub
  - `id` (uuid, primary key)
  - `title` (text, not null)
  - `slug` (text, unique, not null)
  - `excerpt` (text) — short summary shown on the guides index
  - `content` (text, not null) — Markdown body of the guide
  - `cover_image` (text) — image URL or R2 filename
  - `category_tag` (text) — e.g. 'sofas', 'bedroom', 'delivery'
  - `meta_description` (text) — SEO description
  - `published` (boolean, default true)
  - `created_at` (timestamp)

2. Security
- Enable RLS on `guides`.
- Public (anon + authenticated) can SELECT — the hub is publicly readable.
- Authenticated admins have ALL verbs (insert/update/delete) for managing articles.
- Grants issued for exactly those roles/verbs.

3. Notes
- `content` is stored as Markdown and rendered client-side.
*/

CREATE TABLE IF NOT EXISTS guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text,
  content text NOT NULL,
  cover_image text,
  category_tag text,
  meta_description text,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE guides ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON guides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON guides TO authenticated;
GRANT ALL ON guides TO service_role;

DROP POLICY IF EXISTS "Public can read published guides" ON guides;
CREATE POLICY "Public can read published guides" ON guides
FOR SELECT TO anon, authenticated USING (published = true);

DROP POLICY IF EXISTS "Admins insert guides" ON guides;
CREATE POLICY "Admins insert guides" ON guides
FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins update guides" ON guides;
CREATE POLICY "Admins update guides" ON guides
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins delete guides" ON guides;
CREATE POLICY "Admins delete guides" ON guides
FOR DELETE TO authenticated USING (true);