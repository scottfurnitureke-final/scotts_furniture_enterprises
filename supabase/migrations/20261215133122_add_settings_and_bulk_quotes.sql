/*
# Add site settings and bulk quote requests

1. New Tables
- `site_settings` — single-row key/value store the admin edits (WhatsApp number, M-PESA
  paybill/account, help + director emails). One row with id=1, typed columns for clarity.
- `bulk_quotes` — customer requests for bulk/wholesale quotes
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `phone` (text, not null)
  - `email` (text)
  - `organization` (text) — company/institution
  - `message` (text, not null) — what items and quantities they need
  - `status` (text, default 'new') — new | contacted | closed
  - `created_at` (timestamp)

2. Security
- Enable RLS on both tables.
- `site_settings`: public can SELECT (the storefront needs the WhatsApp/M-PESA details);
  only authenticated admins can UPDATE. INSERT locked to service_role/bootstrap only.
- `bulk_quotes`: anyone (anon) can submit a quote request; only authenticated admins
  can view/update/delete.
- Grants issued for exactly those verbs for anon, authenticated, and service_role.

3. Notes
- One settings row is seeded with the current live values.
- No auth.users foreign keys; admin is a single Supabase Auth login.
*/

CREATE TABLE IF NOT EXISTS site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_number text NOT NULL DEFAULT '254112560559',
  mpesa_paybill text NOT NULL DEFAULT '247247',
  mpesa_account text NOT NULL DEFAULT '560559',
  email_help text NOT NULL DEFAULT 'help@scottfurniture.co.ke',
  email_director text NOT NULL DEFAULT 'director@scottfurniture.co.ke',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bulk_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  organization text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE bulk_quotes ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON site_settings TO anon, authenticated;
GRANT UPDATE ON site_settings TO authenticated;
GRANT INSERT, SELECT, UPDATE, DELETE ON bulk_quotes TO anon, authenticated;
GRANT ALL ON site_settings, bulk_quotes TO service_role;

INSERT INTO site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can read settings" ON site_settings;
CREATE POLICY "Public can read settings" ON site_settings
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins update settings" ON site_settings;
CREATE POLICY "Admins update settings" ON site_settings
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can submit bulk quotes" ON bulk_quotes;
CREATE POLICY "Anyone can submit bulk quotes" ON bulk_quotes
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins view bulk quotes" ON bulk_quotes;
CREATE POLICY "Admins view bulk quotes" ON bulk_quotes
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins update bulk quotes" ON bulk_quotes;
CREATE POLICY "Admins update bulk quotes" ON bulk_quotes
FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins delete bulk quotes" ON bulk_quotes;
CREATE POLICY "Admins delete bulk quotes" ON bulk_quotes
FOR DELETE TO authenticated USING (true);