# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number: +254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled). Number admin-editable via Settings.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Storefront + full admin at `/admin` (Supabase Auth). Admin access via footer "Admin Login" link AND small lock icon button top-right in header next to cart icon (subtle, doesn't affect mobile menu); no admin item in main nav menu.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` only as small accent (price tags, button accents); older gold `#C98A2B` retired.
- Header logo: user-uploaded image with 3D coin-flip animation (360° over 3s, 2s pause, loop; tap/hover flips once); small on mobile. Footer logo static; same image as favicon.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button + small admin lock icon (top-right).
- Product cards: image, name, category, KSh price (yellow tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Footer: Nairobi contact/phone/hours, quick links, socials, Admin Login, copyright.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; images on Cloudflare R2 (`VITE_R2_PUBLIC_URL`), storing filename in `image_url` unless value starts with `http`. Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories (unique index on slug), products, orders, settings, bulk quotes. Seeded: 5 categories, 16 subcategories, 17 products (stock photos pending real photography).
- RLS: anonymous can read catalog and submit orders/quotes; only authenticated admins can modify products, orders, settings — verified with live tests.
- Checkout: name, phone, location, notes → order saved with status "pending" → M-PESA block → WhatsApp message.
- Shop: search, category/subcategory filters, price sort, price range; persisted slide-out cart.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_R2_PUBLIC_URL`; missing/wrong envs show a clear config error on `/admin` (which value to fix), never blank screen. Note: platform once reverted `.env` to old variable names — recheck if auth/data fails.
- Admin login fixed: `director@scottfurniture.co.ke` user now exists in Supabase Auth and sign-in verified repeatedly (3/3). Never store its password in memory. The `.co.ke` domain lacks MX records (email can't be received), but auth on it works. Fallback account: `director.admin@scottfurniture.co.uk` also works. Friendly error messages for wrong password.
- Manual auth user creation: `identities.provider_id` must equal the user's id, not `'email'` — otherwise sign-in fails.
- R2 uploads: bucket's public URL rejects direct uploads (tested). Solution: deployed a Supabase Edge Function as secure intermediary (requires admin sign-in); admin uploader sends photo to it, shows live progress bar with %, saves returned filename to product. Blocked on user adding Cloudflare secrets: `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ACCOUNT_ID`, `R2_BUCKET` (if bucket ≠ "scottsfurniture"). End-to-end test upload not yet done.
- Do NOT use stock/Pexels URLs for uploaded products.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Awaiting user's R2 secrets (see above), then confirm one real test upload works end to end.
- Real product photography to replace stock images (or replace via admin).
- Swap outbound/contact email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify M-PESA checkout block final state after earlier duplicated-block fix.