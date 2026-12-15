# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number: +254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled). Admin-editable via Settings.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Storefront + full admin at `/admin` (Supabase Auth). Admin access via footer "Admin Login" link AND small lock icon button top-right in header next to cart icon; no admin item in main nav menu.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` only as small accent (price tags, button accents); older gold `#C98A2B` retired.
- Header logo: user-uploaded image with 3D coin-flip animation (360° over 3s, 2s pause, loop; tap/hover flips once); small on mobile. Footer logo static; same image as favicon.
- Homepage hero is a full-screen slideshow behind the welcome text: up to 4 product main photos (4s each, slow zoom + cross-fade), then a centered-logo slide on dark background for 4s, then loop. Fewer than 4 products → reuse photos to fill slots; no photos → logo slide + default gradient fallback so the hero is never empty.
- Slideshow controls: dots + arrows at bottom, pause on hover (desktop), swipe on mobile. Dark gradient/overlay behind welcome text/buttons guarantees readability.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button + small admin lock icon.
- Product cards: image, name, category, KSh price (yellow tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Footer: Nairobi contact/phone/hours, quick links, socials, Admin Login, copyright.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; product images on Cloudflare R2. Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories (unique index on slug), products, orders, settings, bulk quotes. Seeded: 5 categories, 16 subcategories, 17 products (stock photos pending real photography).
- RLS: anonymous can read catalog and submit orders/quotes; only authenticated admins can modify products, orders, settings — verified live.
- Checkout: name, phone, location, notes → order saved "pending" → M-PESA block → WhatsApp message.
- Shop: search, category/subcategory filters, price sort, price range; persisted slide-out cart.
- Hero slideshow implemented as its own component wired into the homepage, pulling product main photos from Supabase/R2; typecheck and build pass, but visual verification in browser is pending.
- Env/secrets: app reads `VITE_PUBLIC_SUPABASE_URL` and `VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (also older `VITE_SUPABASE_*` variants). Missing/wrong envs show a clear config error on `/admin`, never a blank screen. Platform has previously reverted `.env` variable names — recheck if auth/data fails.
- All six R2 credentials are saved as Bolt Secrets (never in `.env` or frontend code — user explicitly required secrets), including the public URL used to build `R2_PUBLIC_URL/filename` for saved image links. Exact secret var names must match the Edge Function's expectations.
- R2 uploads: direct browser-to-R2 rejected (tested). Solution: Supabase Edge Function `r2-upload` as secure intermediary (requires admin sign-in); admin uploader sends photo to it with live progress bar (%), saves returned URL to product.
- `r2-upload` Edge Function: earlier "Upload failed - network error" was the function never being deployed; since deployed. It surfaces real R2 errors in admin panel/console; 60s uploads report timeout; expired admin sessions prompt re-login.
- Bucket CORS for PUT is NOT needed — browser never uploads to R2 directly. Read access works from any domain by default.
- Admin login model: no admin table/row required. Admin access granted on first login via an approved email allowlist (director@scottfurniture.co.ke and director.admin@scottfurniture.co.uk); successful Auth sign-in with an allowlisted email gets immediate access, other emails rejected. Admin profile created if missing.
- Auth account for director@scottfurniture.co.ke was missing from Supabase Auth; recreated via direct DB insert. Manual user creation: `identities.provider_id` must equal the user's id, not `'email'` — otherwise sign-in fails. `.co.ke` domain lacks MX records (no inbound email) but auth works.
- Do NOT use stock/Pexels URLs for uploaded products.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Hero slideshow: implemented and building, but not visually verified — confirm logo slide renders, text readability, and swipe/dots behavior in preview.
- User has never successfully logged in as admin yet — confirm the recreated account + allowlist login works end to end. Admin password change still outstanding.
- Confirm the R2 photo upload works end to end after the `r2-upload` deployment fix (user asked to retry; result not yet confirmed).
- Real product photography to replace stock images (or replace via admin).
- Swap outbound/contact email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify M-PESA checkout block final state after earlier duplicated-block fix.