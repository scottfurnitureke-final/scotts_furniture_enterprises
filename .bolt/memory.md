# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, based at KenAfric Business Park, Ruaraka, Nairobi. No "Eldoret" references.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number: +254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled). Number admin-editable via Settings.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director). Both admin-editable.
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid"; admin-editable.
- Socials (new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — header, hero, Follow Us block, footer.
- Storefront + full admin at `/admin` (Supabase Auth). No admin link in main menu; small "Admin Login" in footer only.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` only as small accent (price tags, button accents); older gold `#C98A2B` retired.
- Header logo: user-uploaded image with 3D coin-flip animation (360° over 3s, 2s pause, loop; tap/hover flips once); small on mobile. Footer logo static; same image as favicon.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button.
- Product cards: image, name, category, KSh price (yellow tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Footer: Nairobi contact/phone/hours, quick links, socials, Admin Login, copyright.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Supabase for DB + auth only — never Supabase Storage; images on Cloudflare R2 (`VITE_R2_PUBLIC_URL`), storing filename in `image_url` unless value starts with `http`. Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories (unique index on slug), products, orders, settings, bulk quotes. Seeded: 5 categories, 16 subcategories, 17 products (stock photos pending real photography).
- RLS: anonymous can read catalog and submit orders/quotes; only authenticated admins can modify products, orders, settings — verified with live tests.
- Checkout: name, phone, location, notes → order saved with status "pending" (fixed from "new" so admin sees it) → M-PESA block → WhatsApp message.
- Shop: search, category/subcategory filters, price sort, price range; persisted slide-out cart.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_R2_PUBLIC_URL`; missing envs show config error, never blank screen. Note: platform once reverted `.env` to old variable names — recheck if auth/data fails.
- Admin built and verified: login, dashboard (total sales = paid+delivered, orders, product count, top products), product CRUD (prices, old prices, stock, featured, photo upload), category/subcategory CRUD, orders list with Pending/Paid/Delivered, bulk quotes (contacted/closed/delete), settings tab.
- Demo admin login: `director.admin@scottfurniture.co.uk` (see `.bolt/prompt`-style credentials; do not store password here). Requested `director@scottfurniture.co.ke` is rejected by Supabase Auth (no MX/mail records on .co.ke domain); .co.uk works.
- Manual auth user creation: `identities.provider_id` must equal the user's id, not `'email'` — otherwise sign-in fails.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Photo upload path not yet wired to the R2 bucket's actual upload endpoint.
- Real product photography to replace stock images (or replace via admin).
- Swap login email to director@scottfurniture.co.ke once that domain can receive mail.
- GitHub repo connection intended but not wired.
- Verify M-PESA checkout block final state after earlier duplicated-block fix.