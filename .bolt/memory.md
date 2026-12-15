# Project memory

## Product intent & audience

- Scott Furniture Enterprises (scottsfurniture.co.ke): furniture e-commerce for Kenya, now based at KenAfric Business Park, Ruaraka, Nairobi. All "Eldoret" references removed per user.
- Kenyan shoppers; KSh pricing; ordering via Cash on Delivery and WhatsApp is central.
- WhatsApp number: +254112560559 — all WhatsApp buttons open `http://wa.me/254112560559` (cart details prefilled). Number must be admin-editable.
- Emails: help@scottfurniture.co.uk (help), director@scottfurniture.co.ke (director).
- M-PESA Paybill 247247, Account 560559 shown at checkout with Copy buttons + "I Have Paid" confirmation; Paybill/account also admin-editable.
- Socials (open in new tab): Facebook profile.php?id=61577391937996, Instagram @scott_furniture_enteprises, TikTok @scottenterprise7 — icons in header, hero, Follow Us block, footer.
- Storefront + admin at `/admin` (Supabase Auth email/password). No admin link in main menu; only small "Admin Login" in footer.

## Brand personality & voice

- Warm, premium, elegant furniture brand; local Kenyan trust; easy WhatsApp ordering and M-PESA payment.

## Visual design & UX direction

- Theme: dark brown `#2B1A12` + white + cream `#F9F5F0`; yellow `#F5B301` ONLY as small accent (price tags, small button accents) — replaced older gold `#C98A2B` scheme.
- Header logo: user-uploaded image, 3D coin-flip animation — 360° horizontal flip over 3s, 2s pause, loops; tap/hover flips immediately once; small on mobile so it doesn't crowd menu. Footer logo static. Same image as favicon.
- Navbar: Home, Shop, Living Room, Bedroom, Dining, Office, Outdoor, About, Contact + search + cart badge + WhatsApp button (no Admin link).
- Product cards: image, name, category, KSh price (yellow-accent tag), strikethrough old price, Add to Cart + WhatsApp buttons.
- Footer: contact (Nairobi address, phone/hours), quick links, socials, small Admin Login, copyright.
- Fully responsive; admin must work well on phones; images lazy-load with fallback.

## Decisions, constraints & rationale

- Stack: Vite + React + TS + Tailwind; Lucide icons; `@/` alias. Per `.bolt/prompt`, no extra UI/icon packages.
- Supabase for DB + auth only — never Supabase Storage; images on Cloudflare R2 (`VITE_R2_PUBLIC_URL`). R2 convention: store filename in `image_url`, render as `VITE_R2_PUBLIC_URL + '/' + filename` unless value starts with `http`. Build outputs `index.html` at `dist/` root.
- Tables: categories, subcategories, products, orders, plus new migration for settings (WhatsApp/M-PESA/emails) and bulk quotes. Seeded: 5 categories, 16 subcategories, 17 products (stock photos pending real photography).
- Checkout: name, phone, location, notes → save order → M-PESA payment block (copy buttons + I Have Paid) → WhatsApp order message.
- Shop: search, category/subcategory filters, price sort, price range; slide-out persisted cart.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_R2_PUBLIC_URL`; missing envs show clear config error, never blank screen.
- User instruction: UPDATE in place, do NOT rebuild.

## Open questions & assumptions

- Expanded admin not yet built (planned): CRUD for products, prices, stock status (In Stock/Out of Stock), categories, subcategories; photo upload to R2 saving filename to Supabase; orders view with Paid/Delivered/Pending status; bulk quotes view; editable WhatsApp/M-PESA/email settings; dashboard with Total Sales, Total Orders, Top Products.
- M-PESA checkout block added but may need polish (earlier edit had a duplicated block/broken literal that was fixed; verify final state).
- R2 uploads not yet live; demo login user must be created in Supabase (credentials exist in `.bolt/prompt` — do not store them here).
- GitHub repo connection intended but not wired.
- Real product photography to replace stock images.