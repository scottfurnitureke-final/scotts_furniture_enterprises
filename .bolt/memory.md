# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number confirmed correct: 254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled); checkout order messages go to the same number. Admin-editable via Settings.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Store location Google Maps share link (`https://share.google/1caoDY6xaChWZ9ywe`) shown as "Open in Google Maps" on Contact page Visit Us card and "Get Directions" in footer; opens new tab.
- Storefront + full admin at `/admin` (Supabase Auth). Admin access via footer "Admin Login" link AND small lock icon top-right in header next to cart icon.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` only as small accent; older gold `#C98A2B` retired.
- Header logo: user-uploaded image with 3D coin-flip animation (360° over 3s, 2s pause, loop; tap/hover flips once); small on mobile. Footer logo static; same image as favicon.
- Homepage hero: full-screen slideshow — up to 4 product photos (4s each, slow zoom + cross-fade), then centered-logo slide 4s, loop. Fallback logo slide + gradient. Dots + arrows, pause on hover, swipe on mobile.
- Product page: gallery carousel with thumbnails; auto-advance 4s, pause on hover/tap; single-photo products render plain image.
- Zoom: desktop hover magnifying lens + scroll wheel zoom; tap/click opens full-screen viewer with pinch zoom, swipe, thumbnails, close X.
- Shop cards: cycle gallery photos every 2s on hover with dots; single-photo cards unchanged.
- Product cards: image, name, category, KSh price (yellow tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button + admin lock icon.
- Shop by Category grid: main categories only, card backgrounds use category `image_url`, fallback placeholder only when empty; "Shop All" card fills last slot.
- Shop: main-category filter includes products from all its subcategories; horizontal subcategory pills row with an "All" pill.
- Guides hub `/guides`: card grid (cover image, category tag, excerpt, "Read the guide" link); guide detail `/guides/:slug` — breadcrumb back link, date, cover image, dark CTA block at end (Shop Furniture + WhatsApp), "More Guides" suggestions. Structured data injected per page and cleaned up on unmount. Linked from footer Quick Links ("Buying Guides").
- Checkout UX: pre-checkout details form with per-field red errors; confirmation screen ("Order Received — Tap Send in WhatsApp to complete") with reopen-WhatsApp button.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; product/category images on Cloudflare R2 (bucket `scottfurnitureke-final`). Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories, products, orders, settings, bulk quotes, guides. Products has `image_url` (main) + `images` array. Seeded: 5 categories, 16 subcategories, 17 products.
- Guides table: id uuid, title, slug unique, excerpt, content, cover_image, category_tag, meta_description, published default true, created_at; RLS public SELECT + authenticated admin ALL. Seeded with 4 comprehensive Kenyan buyer guides (sofa for Nairobi homes, beds, dining tables, furniture delivery) referencing local neighborhoods (Kahawa Sukari, Ruaka, Kilimani, Westlands, Syokimau, Thika Road) + countrywide delivery. New guides auto-appear on hub/detail pages.
- SEO: sitemap.xml and llms.txt auto-include guides hub + all published guides alongside categories/products; changes take effect on next Worker deploy. Guides linked in footer Quick Links.
- Category cover photos: uploaded via admin Categories panel; browser compresses to WebP, uploads via shared `/api/upload` helper; saved to categories `image_url` (legacy `image` column as fallback). Subcategories have own `image` column. Admin uploader shows thumbnail, Upload/Change/Remove, progress bar, real backend errors.
- RLS: anonymous read catalog, submit orders/quotes; only authenticated admins modify — verified live.
- Pre-checkout form: required Full Name, Phone (07xx / +2547xx), Delivery Location dropdown (Nairobi CBD, Westlands, Kilimani, Kileleshwa, Lavington, Karen, Ruiru, Thika, Mombasa, Kisumu, Nakuru, Other) + exact address; Pickup (Free) / Delivery; Pay on Delivery or M-Pesa (Paybill block + required M-Pesa Code pattern + Amount); optional note.
- Submit Order: saves with status "Pending", builds WhatsApp NEW ORDER message (contact, location, payment + code, per-product lines with photo + links, total) via `wa.me` using seller number from Settings; confirmation screen follows.
- Admin Orders tab shows M-Pesa code + amount, delivery details, customer phone, note, "Open WhatsApp to Reply" (wa.me to customer).
- Multi-photo gallery: admin form has 4 upload slots (Photo 1 = main) with progress bar, preview, replace, remove, reorder; saved to `image_url` + `images`. Hero pulls all gallery photos.
- R2 upload — RESOLVED: browser never talks to Cloudflare directly; an upload service on same host receives files in one request and forwards to R2 server-side. No bucket CORS changes needed. Response returns filename + public URL; only filename stored. All six R2 credentials stored as Bolt Secrets (never in `.env` or frontend code).
- Env: app reads `VITE_PUBLIC_SUPABASE_URL` / `VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (plus older `VITE_SUPABASE_*` variants); missing envs show config error on `/admin`. Platform has previously reverted `.env` names — recheck if auth/data fails.
- Admin access via email allowlist (no admins/roles table); admin profile auto-created. When recreating auth users directly, `identities.provider_id` must equal user id, not `'email'`. Second admin: scottfurnitureke@gmail.com (credentials omitted).
- Do NOT use stock/Pexels URLs for uploaded products.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Guides hub/detail pages built and guides verified in DB, but not visually reviewed by user; sitemap/llms.txt additions take effect on next Worker deploy.
- Category cover-photo feature: typechecks/builds but not visually tested — user should upload a cover in Admin Categories and confirm it appears after refresh.
- R2 upload flow still awaiting user end-to-end test via admin forms.
- Recreate director@scottfurniture.co.ke auth account (needs password from user or password reset) and re-verify allowlist migration is applied; test both `/admin` logins.
- Pre-checkout flow not yet visually verified end to end: validation, order save, WhatsApp message content, confirmation screen, admin order display + reply button.
- Multi-photo gallery tested on "Nairobi 3-Seater Fabric Sofa" but not visually verified (carousel, thumbnails, auto-advance, zoom, hover cycling).
- Real product photography to replace stock images.
- Swap contact email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify…