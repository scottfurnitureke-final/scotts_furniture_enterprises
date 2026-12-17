# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number confirmed correct: 254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled); checkout order messages go to the same number. Admin-editable via Settings.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Storefront + full admin at `/admin` (Supabase Auth). Admin access via footer "Admin Login" link AND small lock icon top-right in header next to cart icon; no admin item in main nav.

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
- Checkout UX: pre-checkout details form with per-field red errors; confirmation screen ("Order Received — Tap Send in WhatsApp to complete") with reopen-WhatsApp button.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; product images on Cloudflare R2 (bucket `scottfurnitureke-final`). Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories, products, orders, settings, bulk quotes. Products has `image_url` (main) + `images` array. Orders extended via additive migration. Seeded: 5 categories, 16 subcategories, 17 products.
- RLS: anonymous read catalog, submit orders/quotes; only authenticated admins modify — verified live.
- Pre-checkout form: required Full Name, Phone (07xx / +2547xx), Delivery Location dropdown (Nairobi CBD, Westlands, Kilimani, Kileleshwa, Lavington, Karen, Ruiru, Thika, Mombasa, Kisumu, Nakuru, Other) + exact address; Pickup (Free) / Delivery; Pay on Delivery or M-Pesa (reveals Paybill block + required M-Pesa Code pattern + Amount); optional note.
- Submit Order: saves with status "Pending", builds WhatsApp NEW ORDER message (contact, location, payment + code, per-product lines with photo + links, total) via `wa.me` using seller number from Settings; confirmation screen follows.
- Admin Orders tab shows M-Pesa code + amount, delivery details, customer phone, note, "Open WhatsApp to Reply" (wa.me to customer).
- Shop: search, category/subcategory filters, price sort, price range; persisted slide-out cart.
- Multi-photo gallery: admin form has 4 upload slots (Photo 1 = main) with progress bar, preview, replace, remove, reorder; saved to `image_url` + `images`. Hero pulls all gallery photos.
- R2 upload — RESOLVED: direct browser-to-R2 upload failed ("Failed to fetch", cross-origin). Fix deployed: upload service (same host as app) receives the file in one request and forwards to R2 server-side; browser never talks to Cloudflare. No bucket CORS or Cloudflare variable/binding changes needed. Response returns filename + public URL; only filename stored on product. Form now surfaces the service's real error messages. All six R2 credentials stored as Bolt Secrets (never in `.env` or frontend code) — confirmed present.
- Env: app reads `VITE_PUBLIC_SUPABASE_URL` / `VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (plus older `VITE_SUPABASE_*` variants); missing envs show config error on `/admin`. Platform has previously reverted `.env` names — recheck if auth/data fails.
- Admin access via email allowlist (no admins/roles table — same rights automatic for allowlisted emails); admin profile auto-created. When recreating auth users directly, `identities.provider_id` must equal user id, not `'email'`.
- Second admin added: scottfurnitureke@gmail.com (password set via Supabase Auth only; credentials omitted from memory). No changes to existing admin or site rebuild.
- Discovery (unresolved): Supabase auth data appears to have been reset — director@scottfurniture.co.ke account is currently missing and needs recreation (needs a new password or "Forgot Password" flow).
- Do NOT use stock/Pexels URLs for uploaded products.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- R2 upload fix deployed but not yet tested by user: upload a photo via admin form, save, refresh, confirm photo appears in admin list / shop card / product page. If it fails, the form now shows the specific cause.
- Recreate director@scottfurniture.co.ke auth account (needs password from user or password reset) and re-verify allowlist migration is applied.
- User must test both `/admin` logins; director login will likely fail until that account is recreated.
- Pre-checkout flow not yet visually verified end to end: validation, order save, WhatsApp message content, confirmation screen, admin order display + reply button.
- Multi-photo gallery tested on "Nairobi 3-Seater Fabric Sofa" but not visually verified (carousel, thumbnails, auto-advance, zoom, hover cycling).
- Real product photography to replace stock images.
- Swap contact email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify M-PESA checkout block final state.