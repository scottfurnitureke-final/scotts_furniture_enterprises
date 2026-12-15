/*
# Seed catalog data for Scott Furniture Enterprises

1. Purpose
   The admin panel and storefront were built against empty tables. This migration
   seeds the catalog so the shop, admin product list, and dashboard have data.

2. Schema changes
   - Adds a UNIQUE constraint on `subcategories.slug` (table currently empty, so
     this cannot fail or lose data). This guarantees one row per subcategory slug
     and lets the seed below re-run safely without creating duplicates.

3. Data added
   - `categories`: 5 rows (Living Room, Bedroom, Dining, Office, Outdoor) with
     stable slugs, sort order and a stock hero image each.
   - `subcategories`: 16 rows across the five categories (sofas, TV stands, beds,
     wardrobes, dining tables, dining chairs, desks, office chairs, patio sets, etc.).
   - `products`: 17 rows (name, slug, description, KSh price, optional old price,
     category/subcategory links, Pexels stock image URL in image_url, stock counts,
     a few featured). Images are full URLs (https://...) so they display even before
     real photography is uploaded to the R2 bucket; the app already renders full
     URLs as-is and R2 filenames when present.

4. Security changes
   - None. Row level security and existing policies are untouched. Seeding runs as
     the migration owner (bypasses RLS), so no policy changes are needed.

5. Idempotency notes
   - Every insert uses ON CONFLICT (slug) DO UPDATE keyed on the unique slug columns,
     so re-running updates the seed rows in place (including links and prices) and
     never duplicates or loses data.
   - Category/subcategory links are resolved by joining on stable slugs, never by
     hardcoded generated UUIDs, so a rebuild on a fresh database replays correctly.

6. Important notes
   - Stock photos are placeholders; replacing image_url with R2 filenames via the
     admin panel will switch them to the real photography.
*/

-- Unique slug for subcategories (needed for safe, repeatable seeding)
ALTER TABLE subcategories
  ADD CONSTRAINT subcategories_slug_key UNIQUE (slug);

-- Categories (5)
INSERT INTO categories (name, slug, image, sort_order) VALUES
  ('Living Room', 'living-room', 'https://images.pexels.com/photos/4469171/pexels-photo-4469171.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 1),
  ('Bedroom', 'bedroom', 'https://images.pexels.com/photos/5644286/pexels-photo-5644286.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 2),
  ('Dining', 'dining', 'https://images.pexels.com/photos/7180275/pexels-photo-7180275.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 3),
  ('Office', 'office', 'https://images.pexels.com/photos/7071/space-desk-office-workspace.jpg?auto=compress&cs=tinysrgb&h=650&w=940', 4),
  ('Outdoor', 'outdoor', 'https://images.pexels.com/photos/14024758/pexels-photo-14024758.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 5)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, image = EXCLUDED.image, sort_order = EXCLUDED.sort_order;

-- Subcategories (16)
INSERT INTO subcategories (category_id, name, slug)
SELECT c.id, v.name, v.slug
FROM (VALUES
  ('living-room', 'Sofas', 'sofas'),
  ('living-room', 'TV Stands', 'tv-stands'),
  ('living-room', 'Coffee Tables', 'coffee-tables'),
  ('living-room', 'Armchairs', 'armchairs'),
  ('bedroom', 'Beds', 'beds'),
  ('bedroom', 'Wardrobes', 'wardrobes'),
  ('bedroom', 'Dressers', 'dressers'),
  ('bedroom', 'Bedside Tables', 'bedside-tables'),
  ('dining', 'Dining Tables', 'dining-tables'),
  ('dining', 'Dining Chairs', 'dining-chairs'),
  ('office', 'Desks', 'desks'),
  ('office', 'Office Chairs', 'office-chairs'),
  ('office', 'Bookshelves', 'bookshelves'),
  ('outdoor', 'Patio Sets', 'patio-sets'),
  ('outdoor', 'Garden Benches', 'garden-benches'),
  ('outdoor', 'Swings', 'swings')
) AS v(cat_slug, name, slug)
JOIN categories c ON c.slug = v.cat_slug
ON CONFLICT (slug) DO UPDATE
SET category_id = EXCLUDED.category_id, name = EXCLUDED.name;

-- Products (17)
INSERT INTO products (name, slug, description, price, old_price, category_id, subcategory_id, image_url, stock, featured)
SELECT v.name, v.slug, v.description, v.price, v.old_price, c.id, s.id, v.image_url, v.stock, v.featured
FROM (VALUES
  ('Nairobi 3-Seater Fabric Sofa', 'nairobi-3-seater-fabric-sofa',
   'A spacious three-seater with high-density foam cushions and a stain-resistant fabric weave, made for everyday family comfort.',
   54900::numeric, 64000::numeric, 'living-room', 'sofas',
   'https://images.pexels.com/photos/11295890/pexels-photo-11295890.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 12, true),
  ('Runda L-Shape Sectional', 'runda-l-shape-sectional',
   'A modular L-shaped sectional that seats five comfortably, with reversible corner cushions and solid hardwood framing.',
   89500::numeric, NULL::numeric, 'living-room', 'sofas',
   'https://images.pexels.com/photos/4112598/pexels-photo-4112598.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 6, true),
  ('Kilimani Velvet Armchair', 'kilimani-velvet-armchair',
   'A deep-seated accent armchair upholstered in soft velour with tapered wooden legs.',
   24500::numeric, 29000::numeric, 'living-room', 'armchairs',
   'https://images.pexels.com/photos/4846087/pexels-photo-4846087.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 8, false),
  ('Ruaraka TV Stand', 'ruaraka-tv-stand',
   'A low-profile TV stand with two media shelves and cable management, finished in warm walnut melamine.',
   18500::numeric, NULL::numeric, 'living-room', 'tv-stands',
   'https://images.pexels.com/photos/20418771/pexels-photo-20418771.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 15, false),
  ('Westlands Coffee Table', 'westlands-coffee-table',
   'A sturdy coffee table with a scratch-resistant top and lower display shelf.',
   14500::numeric, 17000::numeric, 'living-room', 'coffee-tables',
   'https://images.pexels.com/photos/13086783/pexels-photo-13086783.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 10, false),
  ('Karen Solid Mahogany Bed 5x6', 'karen-solid-mahogany-bed-5x6',
   'Hand-finished solid mahogany bed frame (5ft x 6ft) with a tall headboard and sprung slat base.',
   47500::numeric, NULL::numeric, 'bedroom', 'beds',
   'https://images.pexels.com/photos/9389329/pexels-photo-9389329.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 7, true),
  ('Nyali 6x6 Padded Bed', 'nyali-6x6-padded-bed',
   'A king-size bed with a button-tufted padded headboard in a neutral linen blend.',
   62000::numeric, 71000::numeric, 'bedroom', 'beds',
   'https://images.pexels.com/photos/7214474/pexels-photo-7214474.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4, false),
  ('Kileleshwa 3-Door Wardrobe', 'kileleshwa-3-door-wardrobe',
   'A roomy three-door wardrobe with a hanging rail, top shelf and full-length mirror.',
   38500::numeric, NULL::numeric, 'bedroom', 'wardrobes',
   'https://images.pexels.com/photos/41243070/pexels-photo-41243070.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 9, false),
  ('Parklands Dresser with Mirror', 'parklands-dresser-with-mirror',
   'A six-drawer dresser with a matching framed mirror, finished in a smooth matte laminate.',
   27500::numeric, 32000::numeric, 'bedroom', 'dressers',
   'https://images.pexels.com/photos/7445084/pexels-photo-7445084.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 6, false),
  ('Lavington Bedside Table', 'lavington-bedside-table',
   'A compact two-drawer bedside table with a laminate top and anti-scratch edge banding.',
   9500::numeric, NULL::numeric, 'bedroom', 'bedside-tables',
   'https://images.pexels.com/photos/5644286/pexels-photo-5644286.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 20, false),
  ('Thika Road 6-Seater Dining Set', 'thika-road-6-seater-dining-set',
   'A six-seater dining table with cushioned chairs, sealed against everyday spills.',
   58000::numeric, 66500::numeric, 'dining', 'dining-tables',
   'https://images.pexels.com/photos/6758283/pexels-photo-6758283.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 5, true),
  ('Gigiri 4-Seater Dining Table', 'gigiri-4-seater-dining-table',
   'A compact square dining table ideal for apartments, in a warm oak finish.',
   32500::numeric, NULL::numeric, 'dining', 'dining-tables',
   'https://images.pexels.com/photos/33326590/pexels-photo-33326590.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 8, false),
  ('Runda Dining Chair', 'runda-dining-chair',
   'A solid-wood dining chair with a contoured back and woven fabric seat pad.',
   7500::numeric, 9000::numeric, 'dining', 'dining-chairs',
   'https://images.pexels.com/photos/32914568/pexels-photo-32914568.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 24, false),
  ('Executive Desk 1.6m', 'executive-desk-1-6m',
   'A 1.6-metre executive desk with double pedestals, a locking drawer and a cable grommet.',
   34500::numeric, NULL::numeric, 'office', 'desks',
   'https://images.pexels.com/photos/5483245/pexels-photo-5483245.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 11, false),
  ('Ergonomic Mesh Office Chair', 'ergonomic-mesh-office-chair',
   'A breathable mesh-back chair with adjustable height, lumbar support and rolling casters.',
   13500::numeric, 16000::numeric, 'office', 'office-chairs',
   'https://images.pexels.com/photos/5824550/pexels-photo-5824550.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 18, true),
  ('Athi River 4-Seater Patio Set', 'athi-river-4-seater-patio-set',
   'A weather-ready patio set with four chairs and a slatted table, finished for outdoor shade use.',
   41000::numeric, NULL::numeric, 'outdoor', 'patio-sets',
   'https://images.pexels.com/photos/19435770/pexels-photo-19435770.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 6, false),
  ('Naivasha Garden Bench', 'naivasha-garden-bench',
   'A two-seater garden bench in treated hardwood that stands up to sun and rain.',
   16800::numeric, 19500::numeric, 'outdoor', 'garden-benches',
   'https://images.pexels.com/photos/16542778/pexels-photo-16542778.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 10, false)
) AS v(name, slug, description, price, old_price, cat_slug, sub_slug, image_url, stock, featured)
JOIN categories c ON c.slug = v.cat_slug
JOIN subcategories s ON s.slug = v.sub_slug AND s.category_id = c.id
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    price = EXCLUDED.price,
    old_price = EXCLUDED.old_price,
    category_id = EXCLUDED.category_id,
    subcategory_id = EXCLUDED.subcategory_id,
    image_url = EXCLUDED.image_url,
    stock = EXCLUDED.stock,
    featured = EXCLUDED.featured;
