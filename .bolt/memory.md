# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number: +254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled). Number admin-editable via Settings.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Storefront + full admin at `/admin` (Supabase Auth). Admin access via footer "Admin Login" link AND small lock icon button top-right in header next to cart icon; no admin item in main nav menu.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` only as small accent (price tags, button accents); older gold `#C98A2B` retired.
- Header logo: user-uploaded image with 3D coin-flip animation (360° over 3s, 2s pause, loop; tap/hover flips once); small on mobile. Footer logo static; same image as favicon.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button + small admin lock icon.
- Product cards: image, name, category, KSh price (yellow tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Footer: Nairobi contact/phone/hours, quick links, socials, Admin Login, copyright.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; images on Cloudflare R2 via secrets (below). Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories (unique index on slug), products, orders, settings, bulk quotes. Seeded: 5 categories, 16 subcategories, 17 products (stock photos pending real photography).
- RLS: anonymous can read catalog and submit orders/quotes; only authenticated admins can modify products, orders, settings — verified live.
- Checkout: name, phone, location, notes → order saved "pending" → M-PESA block → WhatsApp message.
- Shop: search, category/subcategory filters, price sort, price range; persisted slide-out cart.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; missing/wrong envs show a clear config error on `/admin`, never blank screen. Note: platform once reverted `.env` to old variable names — recheck if auth/data fails.
- R2 uploads: direct browser-to-R2 rejected (tested). Solution: Supabase Edge Function as secure intermediary (requires admin sign-in); admin uploader sends photo to it with live progress bar (%), saves returned filename/URL to product.
- R2 secrets are stored as Bolt project secrets (never in `.env` or frontend code — user explicitly required this): `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ENDPOINT`, `R2_PUBLIC_URL` (6 total; user is pasting them into the Bolt Secrets form — database icon → Secrets). Edge Function updated to read these exact names, prefer `R2_ENDPOINT` directly, and use `R2_PUBLIC_URL` for saved links; redeployed, typecheck + build clean. End-to-end test upload still pending.
- Admin login fixed: `director@scottfurniture.co.ke` user exists in Supabase Auth, sign-in verified (3/3). Never store its password in memory. `.co.ke` domain lacks MX records (no inbound email) but auth works. Fallback account: `director.admin@scottfurniture.co.uk` also works. Friendly error messages for wrong password.
- Manual auth user creation: `identities.provider_id` must equal the user's id, not `'email'` — otherwise sign-in fails.
- Do NOT use stock/Pexels URLs for uploaded products.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Awaiting user saving the 6 R2 secrets in the Bolt Secrets form; then run a real end-to-end test photo upload via admin panel and confirm image appears on storefront.
- Real product photography to replace stock images (or replace via admin).
- Swap outbound/contact email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify M-PESA checkout block final state after earlier duplicated-block fix.