# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number: +254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled). Admin-editable via Settings. (User once typed "255112 560559" — treated as typo for the Kenyan number; confirmed with user if different.)
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Storefront + full admin at `/admin` (Supabase Auth). Admin access via footer "Admin Login" link AND small lock icon button top-right in header next to cart icon; no admin item in main nav menu.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` only as small accent; older gold `#C98A2B` retired.
- Header logo: user-uploaded image with 3D coin-flip animation (360° over 3s, 2s pause, loop; tap/hover flips once); small on mobile. Footer logo static; same image as favicon.
- Homepage hero: full-screen slideshow behind welcome text — up to 4 product photos (4s each, slow zoom + cross-fade), then centered-logo slide 4s, loop. Fallback to logo slide + gradient so hero is never empty. Dots + arrows, pause on hover, swipe on mobile.
- Product page: gallery carousel — large main photo + thumbnails below; thumbnail click switches photo; auto-advance every 4s, pause on hover/tap. Single-photo products render as plain image, no carousel UI.
- Zoom: desktop hover = magnifying lens following cursor, scroll wheel zoom in/out; tap/click opens full-screen viewer with pinch zoom, swipe between photos, thumbnails, X to close.
- Shop cards: cycle through gallery photos every 2s on hover with dots; single-photo cards unchanged.
- Product cards: image, name, category, KSh price (yellow tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button + admin lock icon.
- Checkout UX: pre-checkout details form with per-field red error messages; confirmation screen after submit ("Order Received — Tap Send in WhatsApp to complete") with reopen-WhatsApp button.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; product images on Cloudflare R2. Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories, products, orders, settings, bulk quotes. Products has `image_url` (main) + `images` array. Orders table extended via additive migration with customer name, phone, delivery location/option, payment method, M-Pesa code/amount, notes — no data loss. Seeded: 5 categories, 16 subcategories, 17 products.
- RLS: anonymous can read catalog and submit orders/quotes; only authenticated admins can modify products, orders, settings — verified live.
- Pre-checkout flow (new): form shown on Buy/Checkout with required Full Name, Phone (validate 07xx / +2547xx), Delivery Location dropdown (Nairobi CBD, Westlands, Kilimani, Kileleshwa, Lavington, Karen, Ruiru, Thika, Mombasa, Kisumu, Nakuru, Other) + required free-text exact address; Delivery Option Pickup (Free) / Delivery (fee note, confirmed on WhatsApp); Payment: Pay on Delivery / Pay Now via M-Pesa (reveals Paybill block + required M-Pesa Code validated like QK123ABC + required Amount Paid); optional note. All required fields validated before submission.
- Submit Order: saves to orders with status "Pending", builds WhatsApp NEW ORDER message (name, phone, location, delivery option, payment + M-Pesa code, per-product Name–Price–Qty with photo link + product-page link, total) opened via `wa.me` using seller number from Settings; confirmation screen follows.
- Admin Orders tab shows M-Pesa code + amount, delivery option/location, customer phone, note, and "Open WhatsApp to Reply" button (wa.me to customer's phone).
- Shop: search, category/subcategory filters, price sort, price range; persisted slide-out cart.
- Multi-photo gallery: admin form has 4 upload slots (Photo 1 = main), each with upload via `r2-upload` Edge Function (progress bar), preview, replace, remove, left/right reorder; URLs saved to `image_url` + `images`. Shared helper + dedicated gallery component. Hero pulls all gallery photos.
- Env/secrets: app reads `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (plus older `VITE_SUPABASE_*` variants). Missing/wrong envs show a clear config error on `/admin`. Platform has previously reverted `.env` names — recheck if auth/data fails.
- All six R2 credentials saved as Bolt Secrets (never in `.env` or frontend code — explicit user requirement), including the public URL used to build `R2_PUBLIC_URL/filename`. Secret var names must match the Edge Function's expectations.
- R2 uploads: direct browser-to-R2 rejected (tested); solution is Supabase Edge Function `r2-upload` (requires admin sign-in), deployed, surfacing real R2 errors; 60s timeout; expired sessions prompt re-login. Bucket CORS for PUT not needed; reads work from any domain.
- Admin login model: no admin table; access via approved email allowlist (director@scottfurniture.co.ke, director.admin@scottfurniture.co.uk); allowlisted successful sign-in gets immediate access, others rejected. Admin profile auto-created.
- Recreated director auth account via direct DB insert; `identities.provider_id` must equal the user's id, not `'email'`. `.co.ke` domain lacks MX records but auth works.
- Do NOT use stock/Pexels URLs for uploaded products.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Pre-checkout checkout flow not yet visually verified end to end: form validation, order save with new fields, WhatsApp message content (photo + product links), confirmation screen, admin order display + reply button.
- Multi-photo gallery: test photos set on "Nairobi 3-Seater Fabric Sofa" (main + 3 angles) but not visually verified — carousel, thumbnails, auto-advance, lens zoom, mobile pinch/swipe, shop-card hover cycling.
- Admin login end-to-end still unconfirmed (recreated account + allowlist); admin password change outstanding.
- Confirm R2 photo upload works end to end.
- Real product photography to replace stock images.
- Swap outbound/contact email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify M-PESA checkout block final state; confirm seller WhatsApp number choice (254 vs the user's typed 255 prefix).