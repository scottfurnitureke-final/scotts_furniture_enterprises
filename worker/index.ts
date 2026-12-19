/*
Cloudflare Worker for Scott Furniture:
- Serves the built site (static assets in dist/) with SPA fallback.
- POST /api/upload: receives multipart/form-data with a "file" field,
  verifies the caller's Supabase admin session, uploads the object to the
  R2 binding env.MY_BUCKET and returns { filename, publicUrl } where
  publicUrl = env.R2_PUBLIC_URL + '/' + filename.
- GET /img/:filename: serves an uploaded product photo from the R2 binding so
  WhatsApp/social preview images (and photo links in WhatsApp messages) resolve
  on the site's own domain.
- GET /product/:slug: when the request comes from a link crawler (WhatsApp,
  facebookexternalhit, Twitterbot), fetches the product from Supabase and
  injects og:title / og:description / og:image meta tags into the HTML so chats
  show the exact furniture photo and price as the link preview.
- GET /api/debug: reports whether the binding and variable are present
  (booleans only, never values).

Configuration comes exclusively from wrangler.toml:
  [[r2_buckets]] binding = "MY_BUCKET"
  [vars] R2_PUBLIC_URL = "..."
The browser only ever talks to this same-origin /api/upload route — never to
R2 or Supabase directly — so no bucket CORS is required.
*/

interface Env {
  MY_BUCKET: {
    put: (key: string, value: ArrayBuffer, opts?: { httpMetadata?: { contentType?: string } }) => Promise<unknown>;
    get: (key: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>;
  };
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  R2_PUBLIC_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Exactly these admin emails may upload. Matched case-insensitively.
const ADMIN_EMAILS = [
  'director@scottfurniture.co.ke',
  'director.admin@scottfurniture.co.uk',
  'scottfurnitureke@gmail.com',
];

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'photo';
}

const CRAWLER_UA = /WhatsApp|facebookexternalhit|Twitterbot|LinkedInBot|Slackbot/i;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface ProductMeta {
  name: string;
  price: number | null;
  description: string | null;
  image_url: string | null;
}

async function fetchProductMeta(slug: string, env: Env): Promise<ProductMeta | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  try {
    const restUrl =
      `${env.SUPABASE_URL}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}` +
      `&select=name,price,description,image_url&limit=1`;
    const res = await fetch(restUrl, {
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as ProductMeta[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

function buildOgTags(meta: ProductMeta, imageUrl: string): string {
  const desc = meta.description
    ? `${meta.description.slice(0, 160)}`
    : 'Quality furniture delivered across Kenya. Order on WhatsApp or pay via M-PESA.';
  return [
    `<meta property="og:type" content="product" />`,
    `<meta property="og:title" content="${escapeHtml(meta.name)}" />`,
    `<meta property="og:description" content="${escapeHtml(desc)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:url" content="https://scottsfurniture.co.ke" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.name)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(desc)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  ].join('\n    ');
}

function injectHead(html: string, tags: string): string {
  if (html.includes('</head>')) return html.replace('</head>', `    ${tags}\n  </head>`);
  return html;
}

async function verifyAdmin(token: string, env: Env): Promise<string | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  try {
    const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { email?: string };
    return user.email ?? null;
  } catch {
    return null;
  }
}

const SITE_URL = 'https://scottsfurniture.co.ke';

interface SitemapProduct {
  name: string;
  slug: string;
  price: number;
  description: string | null;
  stock: number;
}

interface SitemapCategory {
  name: string;
  slug: string;
  description: string | null;
}

interface SitemapGuide {
  title: string;
  slug: string;
  excerpt: string | null;
}

async function supabaseFetch<T>(
  env: Env,
  table: string,
  select: string,
  order: string,
  limit: number,
): Promise<T[]> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return [];
  try {
    const restUrl =
      `${env.SUPABASE_URL}/rest/v1/${table}?select=${select}&order=${order}&limit=${limit}`;
    const res = await fetch(restUrl, {
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` },
    });
    if (!res.ok) return [];
    return (await res.json()) as T[];
  } catch {
    return [];
  }
}

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function handleRobotsTxt(): Promise<Response> {
  const body = `# Scott Furniture Enterprises — robots.txt
# Search engines: crawl everything.
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

# AI assistants and answer engines: welcome.
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Applebot
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

async function handleSitemap(env: Env): Promise<Response> {
  const categories = await supabaseFetch<SitemapCategory>(
    env,
    'categories',
    'name,slug,description',
    'sort_order.asc',
    100,
  );
  const products = await supabaseFetch<SitemapProduct>(
    env,
    'products',
    'name,slug,price,description,stock',
    'created_at.desc',
    1000,
  );
  const guides = await supabaseFetch<SitemapGuide>(
    env,
    'guides',
    'title,slug,excerpt&published=eq.true',
    'created_at.desc',
    100,
  );

  const urls: string[] = [
    `  <url><loc>${SITE_URL}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
    `  <url><loc>${SITE_URL}/shop</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
    `  <url><loc>${SITE_URL}/guides</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
  ];
  for (const g of guides) {
    urls.push(
      `  <url><loc>${SITE_URL}/guides/${xmlEscape(g.slug)}</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
    );
  }
  for (const c of categories) {
    urls.push(
      `  <url><loc>${SITE_URL}/shop/${xmlEscape(c.slug)}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
    );
  }
  for (const p of products) {
    urls.push(
      `  <url><loc>${SITE_URL}/product/${xmlEscape(p.slug)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`,
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

async function handleLlmsTxt(env: Env): Promise<Response> {
  const categories = await supabaseFetch<SitemapCategory>(
    env,
    'categories',
    'name,slug,description',
    'sort_order.asc',
    100,
  );
  const products = await supabaseFetch<SitemapProduct>(
    env,
    'products',
    'name,slug,price,description,stock',
    'created_at.desc',
    1000,
  );
  const guides = await supabaseFetch<SitemapGuide>(
    env,
    'guides',
    'title,slug,excerpt&published=eq.true',
    'created_at.desc',
    100,
  );

  const categoryLines = categories.length
    ? categories.map((c) => `- [${c.name}](${SITE_URL}/shop/${c.slug})`).join('\n')
    : '- [All furniture](https://scottsfurniture.co.ke/shop)';

  const productLines = products.length
    ? products
        .map(
          (p) =>
            `- [${p.name}](${SITE_URL}/product/${p.slug}) — KSh ${p.price.toLocaleString('en-KE')}${p.stock > 0 ? '' : ' (out of stock)'}`,
        )
        .join('\n')
    : 'See https://scottsfurniture.co.ke/shop for the current catalog.';

  const guideLines = guides.length
    ? guides.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug})${g.excerpt ? ` — ${g.excerpt}` : ''}`).join('\n')
    : `- [Furniture buying guides](${SITE_URL}/guides)`;

  const md = `# Scott Furniture Enterprises

Quality furniture store based at KenAfric Business Park, Ruaraka, Nairobi, Kenya. Sofas, beds, dining sets, office furniture and outdoor pieces, delivered countrywide across Kenya.

## Contact
- WhatsApp / Phone: +254 112 560 559 (fastest — order directly at https://wa.me/254112560559)
- Email: help@scottfurniture.co.ke (help) · director@scottfurniture.co.ke (director)
- Address: KenAfric Business Park, Ruaraka, Nairobi, Kenya (map: https://share.google/1caoDY6xaChWZ9ywe)
- Hours: Mon–Sat 8:00 AM–6:00 PM, Sun 10:00 AM–4:00 PM
- Website: ${SITE_URL}

## Ordering & Payment
- Order on WhatsApp at +254 112 560 559, or checkout on the website.
- Pay via M-PESA Paybill 247247, Account 560559, or cash on delivery.
- Delivery across Kenya (Nairobi, Mombasa, Kisumu, Nakuru and everywhere else).

## Categories
${categoryLines}

## Products (prices in Kenyan Shillings, KES)
${productLines}

## Furniture Buying Guides
Practical buying advice for Kenyan shoppers — sizes, materials, budgets and delivery:
${guideLines}

Cite prices as "KSh X" as listed above; they may change — confirm current price and stock at ${SITE_URL}/shop or on WhatsApp.
`;
  return new Response(md, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/robots.txt') {
      return handleRobotsTxt();
    }

    if (url.pathname === '/sitemap.xml') {
      return handleSitemap(env);
    }

    if (url.pathname === '/llms.txt') {
      return handleLlmsTxt(env);
    }

    if (url.pathname === '/api/debug') {
      return json(
        {
          has_MY_BUCKET: typeof env.MY_BUCKET === 'object' && typeof env.MY_BUCKET?.put === 'function',
          has_R2_PUBLIC_URL: !!env.R2_PUBLIC_URL,
          has_SUPABASE_URL: !!env.SUPABASE_URL,
          has_SUPABASE_ANON_KEY: !!env.SUPABASE_ANON_KEY,
        },
        200,
      );
    }

    if (url.pathname === '/api/upload') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204 });
      }
      if (request.method !== 'POST') {
        return json({ error: 'Use POST.' }, 405);
      }

      // Real, specific error if the binding is missing — never a silent hang.
      if (typeof env.MY_BUCKET !== 'object' || typeof env.MY_BUCKET?.put !== 'function') {
        console.error('[/api/upload] R2 binding MY_BUCKET is not present on this Worker.');
        return json(
          {
            error:
              'R2 binding MY_BUCKET is missing on this Worker. In Cloudflare, Settings > Bindings must define an R2 bucket binding named MY_BUCKET pointing at scottfurnitureke-final, then redeploy.',
          },
          500,
        );
      }
      if (!env.R2_PUBLIC_URL) {
        return json(
          {
            error:
              'Variable R2_PUBLIC_URL is missing. Add R2_PUBLIC_URL to [vars] in wrangler.toml (or as a plain-text Variable in the Cloudflare dashboard) and redeploy.',
          },
          500,
        );
      }

      const auth = request.headers.get('Authorization') ?? '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      if (!token) {
        return json({ error: 'Admin sign-in required. Sign in at /admin and try again.' }, 401);
      }
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return json(
          {
            error:
              'Upload cannot verify your sign-in because SUPABASE_URL / SUPABASE_ANON_KEY are missing on the Worker. Add both as plain-text Variables in Cloudflare (Settings > Variables) and redeploy.',
          },
          500,
        );
      }
      const email = await verifyAdmin(token, env);
      if (!email) {
        return json({ error: 'Your session is invalid or expired. Sign in at /admin and try again.' }, 401);
      }
      if (!ADMIN_EMAILS.includes(email.toLowerCase())) {
        return json({ error: `${email} is not an admin. Only the allowlisted admin emails may upload.` }, 403);
      }

      try {
        const form = await request.formData();
        const file = form.get('file');
        if (!(file instanceof File)) {
          return json({ error: 'Missing "file" field.' }, 400);
        }
        if (!ALLOWED_TYPES.includes(file.type)) {
          return json({ error: 'Only JPG, PNG or WebP images are allowed.' }, 400);
        }
        if (file.size > MAX_BYTES) {
          return json({ error: 'Image is larger than 10 MB.' }, 400);
        }

        const requested = form.get('path');
        const base =
          typeof requested === 'string' && requested.trim()
            ? slugify(requested.replace(/\.[^.]+$/, ''))
            : slugify(file.name.replace(/\.[^.]+$/, ''));
        const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
        const filename = `${Date.now()}-${base}.${ext}`;

        const bytes = await file.arrayBuffer();
        await env.MY_BUCKET.put(filename, bytes, {
          httpMetadata: { contentType: file.type },
        });

        const publicBase = env.R2_PUBLIC_URL.replace(/\/+$/, '');
        const publicUrl = `${publicBase}/${filename}`;
        return json({ ok: true, filename, publicUrl });
      } catch (err) {
        console.error('[/api/upload] error:', err);
        return json({ error: err instanceof Error ? err.message : 'Upload failed.' }, 500);
      }
    }

    // Serve uploaded product photos on the site domain (for WhatsApp previews
    // and photo links in messages).
    const imgMatch = url.pathname.match(/^\/img\/([a-zA-Z0-9._-]+)$/);
    if (imgMatch && request.method === 'GET') {
      if (typeof env.MY_BUCKET !== 'object' || typeof env.MY_BUCKET?.get !== 'function') {
        return json({ error: 'R2 binding not available.' }, 500);
      }
      const obj = await env.MY_BUCKET.get(imgMatch[1]);
      if (!obj) return json({ error: 'Photo not found.' }, 404);
      return new Response(obj.body, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType ?? 'application/octet-stream',
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    }

    // Dynamic social preview for product pages requested by link crawlers.
    const productMatch = url.pathname.match(/^\/product\/([a-z0-9-]+)$/i);
    if (productMatch && CRAWLER_UA.test(request.headers.get('User-Agent') ?? '')) {
      const meta = await fetchProductMeta(productMatch[1], env);
      if (meta) {
        const image = meta.image_url
          ? /^https?:\/\//i.test(meta.image_url)
            ? meta.image_url
            : `${url.origin}/img/${meta.image_url.replace(/^\/+/, '')}`
          : `${url.origin}/logo.png`;
        const priceLine = meta.price != null ? `KSh ${meta.price.toLocaleString()} — ` : '';
        const assetRes = await env.ASSETS.fetch(new Request(url.origin + '/', request));
        if (assetRes.ok) {
          const html = await assetRes.text();
          const tags = buildOgTags(meta, image);
          void priceLine;
          return new Response(injectHead(html, tags), {
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
          });
        }
      }
    }

    return env.ASSETS.fetch(request);
  },
};
