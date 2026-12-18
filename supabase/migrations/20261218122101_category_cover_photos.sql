/*
# Cover photo columns for categories and subcategories

1. Purpose
   Lets the admin upload a custom cover photo for each main category and each
   subcategory from the Admin Categories panel. The photo is compressed to
   WebP in the browser, uploaded through the site's own /api/upload route
   (which forwards to the Cloudflare R2 bucket), and the returned URL is
   saved here.

2. Schema changes
   - `categories`: adds nullable `image_url` (text) — the uploaded cover photo
     URL/filename. The existing `image` column is kept untouched; the app
     prefers image_url and falls back to image.
   - `subcategories`: adds nullable `image` (text) — same purpose for
     subcategory cover photos.

3. Security
   - None. Policies and grants are unchanged; the new columns are covered by
     the existing admin UPDATE policies and public SELECT.

4. Notes
   - Purely additive (ADD COLUMN IF NOT EXISTS, nullable), so re-running is
     safe and no data is lost.
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='categories' AND column_name='image_url') THEN
    ALTER TABLE categories ADD COLUMN image_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subcategories' AND column_name='image') THEN
    ALTER TABLE subcategories ADD COLUMN image text;
  END IF;
END $$;
