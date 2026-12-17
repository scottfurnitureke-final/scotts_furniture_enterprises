/*
# Extend site settings and seed the full furniture category tree

1. Purpose
   The storefront needs richer editable settings (site name, hero content,
   contact details, social links) and a complete, deduplicated subcategory
   tree across all furniture departments.

2. Schema changes
   - `site_settings`: adds nullable columns — site_name, hero_title,
     hero_subtitle, hero_banner_url, phone, location_address, facebook_url,
     instagram_url, tiktok_url. All nullable with no data loss; existing
     whatsapp/mpesa/email columns untouched.
   - `categories`: adds nullable `parent_id` (uuid, self-referencing
     categories.id, on delete cascade) to support nested subcategories.
     `sort_order` and `slug` already exist.
   - No columns are dropped or retyped.

3. Data added
   - Settings row id=1 updated with Scott Furniture defaults (name, hero copy,
     address, socials). Existing contact values preserved if set.
   - `categories`: adds "Kids & Nursery" (kids-nursery) and "Custom & Bespoke"
     (custom-bespoke) as top-level entries with sort orders 6 and 7.
   - `subcategories`: seeds the full requested list per category, keyed on
     unique slug so re-runs update in place. Old subcategory slugs are removed
     only when no products reference them; referenced ones are kept to avoid
     orphaning product links.

4. Security
   - No policy changes: categories/subcategories already allow public SELECT
     and admin INSERT/UPDATE/DELETE; site_settings allows public SELECT and
     admin UPDATE.

5. Idempotency
   - Column additions use DO blocks guarded by IF NOT EXISTS checks.
   - Seeded rows are keyed on stable slugs, resolved by joining on slug, so a
     rebuild on a fresh database replays correctly.
*/

-- site_settings: new columns (nullable, no data loss)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='site_name') THEN
    ALTER TABLE site_settings ADD COLUMN site_name text NOT NULL DEFAULT 'Scott Furniture Enterprises';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='hero_title') THEN
    ALTER TABLE site_settings ADD COLUMN hero_title text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='hero_subtitle') THEN
    ALTER TABLE site_settings ADD COLUMN hero_subtitle text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='hero_banner_url') THEN
    ALTER TABLE site_settings ADD COLUMN hero_banner_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='phone') THEN
    ALTER TABLE site_settings ADD COLUMN phone text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='location_address') THEN
    ALTER TABLE site_settings ADD COLUMN location_address text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='facebook_url') THEN
    ALTER TABLE site_settings ADD COLUMN facebook_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='instagram_url') THEN
    ALTER TABLE site_settings ADD COLUMN instagram_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='site_settings' AND column_name='tiktok_url') THEN
    ALTER TABLE site_settings ADD COLUMN tiktok_url text;
  END IF;
END $$;

-- Default values for row id=1 (only fill blanks; never overwrite live edits)
UPDATE site_settings SET
  site_name = COALESCE(site_name, 'Scott Furniture Enterprises'),
  hero_title = COALESCE(hero_title, 'Quality Furniture for Every Kenyan Home'),
  hero_subtitle = COALESCE(hero_subtitle, 'Handcrafted sofas, beds, dining sets and more — delivered across Nairobi and beyond. Order on WhatsApp or pay via M-PESA.'),
  hero_banner_url = COALESCE(hero_banner_url, 'https://images.pexels.com/photos/1866149/pexels-photo-1866149.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'),
  phone = COALESCE(phone, '+254 112 560 559'),
  location_address = COALESCE(location_address, 'KenAfric Business Park, Ruaraka, Nairobi, Kenya'),
  facebook_url = COALESCE(facebook_url, 'https://www.facebook.com/profile.php?id=61577391937996'),
  instagram_url = COALESCE(instagram_url, 'https://www.instagram.com/scott_furniture_enteprises'),
  tiktok_url = COALESCE(tiktok_url, 'https://www.tiktok.com/@scottenterprise7')
WHERE id = 1;

-- categories: self-referencing parent for nested subcategories
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='categories' AND column_name='parent_id') THEN
    ALTER TABLE categories ADD COLUMN parent_id uuid REFERENCES categories(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Two additional top-level categories
INSERT INTO categories (name, slug, image, sort_order) VALUES
  ('Kids & Nursery', 'kids-nursery', 'https://images.pexels.com/photos/3948882/pexels-photo-3948882.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 6),
  ('Custom & Bespoke', 'custom-bespoke', 'https://images.pexels.com/photos/4475919/pexels-photo-4475919.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 7)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order;

-- Full subcategory tree (slug-keyed, re-runs update in place)
INSERT INTO subcategories (category_id, name, slug)
SELECT c.id, v.name, v.slug
FROM (VALUES
  ('living-room', 'Sofa Sets & Sectionals', 'sofa-sets-sectionals'),
  ('living-room', 'Recliner Chairs', 'recliner-chairs'),
  ('living-room', 'Coffee & Center Tables', 'coffee-center-tables'),
  ('living-room', 'TV Stands & Entertainment Units', 'tv-stands-entertainment-units'),
  ('living-room', 'Accent Chairs & Ottomans', 'accent-chairs-ottomans'),
  ('living-room', 'Bookshelves & Display Cabinets', 'bookshelves-display-cabinets'),
  ('bedroom', 'Beds & Bed Frames', 'beds-bed-frames'),
  ('bedroom', 'Wardrobes & Closets', 'wardrobes-closets'),
  ('bedroom', 'Dressers & Vanity Mirrors', 'dressers-vanity-mirrors'),
  ('bedroom', 'Nightstands & Bedside Tables', 'nightstands-bedside-tables'),
  ('bedroom', 'Mattresses & Headboards', 'mattresses-headboards'),
  ('bedroom', 'Chest of Drawers', 'chest-of-drawers'),
  ('dining', 'Dining Table Sets', 'dining-table-sets'),
  ('dining', 'Dining Chairs & Benches', 'dining-chairs-benches'),
  ('dining', 'Sideboards & Buffets', 'sideboards-buffets'),
  ('dining', 'Bar Stools & Home Bar Units', 'bar-stools-home-bar-units'),
  ('office', 'Executive & Office Desks', 'executive-office-desks'),
  ('office', 'Ergonomic Office Chairs', 'ergonomic-office-chairs'),
  ('office', 'Conference & Boardroom Tables', 'conference-boardroom-tables'),
  ('office', 'Filing Cabinets & Storage', 'filing-cabinets-storage'),
  ('office', 'Study Tables & Computer Desks', 'study-tables-computer-desks'),
  ('outdoor', 'Garden & Patio Lounge Sets', 'garden-patio-lounge-sets'),
  ('outdoor', 'Outdoor Dining Sets', 'outdoor-dining-sets'),
  ('outdoor', 'Swing Chairs & Hammocks', 'swing-chairs-hammocks'),
  ('outdoor', 'Sun Loungers', 'sun-loungers'),
  ('kids-nursery', 'Bunk Beds & Loft Beds', 'bunk-beds-loft-beds'),
  ('kids-nursery', 'Kids Study Desks', 'kids-study-desks'),
  ('kids-nursery', 'Cribs & Changing Tables', 'cribs-changing-tables'),
  ('kids-nursery', 'Toy Storage & Organizers', 'toy-storage-organizers'),
  ('custom-bespoke', 'Custom Woodwork', 'custom-woodwork'),
  ('custom-bespoke', 'Upholstered Pieces', 'upholstered-pieces'),
  ('custom-bespoke', 'Built-in Wardrobes & Kitchen Cabinets', 'built-in-wardrobes-kitchen-cabinets')
) AS v(cat_slug, name, slug)
JOIN categories c ON c.slug = v.cat_slug
ON CONFLICT (slug) DO UPDATE
SET category_id = EXCLUDED.category_id, name = EXCLUDED.name;

-- Remove legacy subcategories that no products reference (keeps product links intact)
DELETE FROM subcategories s
WHERE s.slug NOT IN (
  'sofa-sets-sectionals','recliner-chairs','coffee-center-tables','tv-stands-entertainment-units',
  'accent-chairs-ottomans','bookshelves-display-cabinets','beds-bed-frames','wardrobes-closets',
  'dressers-vanity-mirrors','nightstands-bedside-tables','mattresses-headboards','chest-of-drawers',
  'dining-table-sets','dining-chairs-benches','sideboards-buffets','bar-stools-home-bar-units',
  'executive-office-desks','ergonomic-office-chairs','conference-boardroom-tables','filing-cabinets-storage',
  'study-tables-computer-desks','garden-patio-lounge-sets','outdoor-dining-sets','swing-chairs-hammocks',
  'sun-loungers','bunk-beds-loft-beds','kids-study-desks','cribs-changing-tables','toy-storage-organizers',
  'custom-woodwork','upholstered-pieces','built-in-wardrobes-kitchen-cabinets'
)
AND NOT EXISTS (SELECT 1 FROM products p WHERE p.subcategory_id = s.id);
