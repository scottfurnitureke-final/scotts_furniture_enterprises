import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight } from 'lucide-react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { useGuides } from '@/lib/queries';
import { resolveImageUrl } from '@/lib/images';
import { setJsonLd } from '@/lib/seo';
import { SITE_URL } from '@/lib/seo';
import { WhatsAppFloat } from '@/components/common/Sections';

export default function Guides() {
  const { guides, loading, error } = useGuides();

  useEffect(() => {
    setJsonLd('guides-list', {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Furniture Buying Guides — Scott Furniture Enterprises',
      url: `${SITE_URL}/guides`,
      description:
        'Practical furniture buying guides for Kenyan homes: sofas, beds, dining tables and how delivery works across Nairobi and the rest of Kenya.',
      hasPart: guides.map((g) => ({
        '@type': 'Article',
        headline: g.title,
        url: `${SITE_URL}/guides/${g.slug}`,
        description: g.excerpt ?? g.meta_description ?? '',
      })),
    });
    return () => setJsonLd('guides-list', null);
  }, [guides]);

  return (
    <div className="container-app py-10">
      <header className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-gold-700">
          <BookOpen size={14} />
          Buying Guides
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold text-wood-900 sm:text-4xl">
          Furniture Buying Guides for Kenyan Homes
        </h1>
        <p className="mt-3 text-wood-900/65">
          Honest, practical advice for shoppers in Nairobi and across Kenya — how to choose
          sofas, beds and dining sets, and how countrywide delivery works.
        </p>
      </header>

      {error && (
        <p className="mx-auto mt-8 max-w-md rounded-lg bg-error/10 p-4 text-center text-sm text-error">
          Could not load guides: {error}
        </p>
      )}

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl bg-white" style={{ height: 320 }} />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {guides.map((g) => (
            <article
              key={g.id}
              className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
            >
              <Link to={`/guides/${g.slug}`} className="block aspect-[16/9] overflow-hidden bg-cream-dark">
                <img
                  src={resolveImageUrl(g.cover_image)}
                  alt={g.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5">
                {g.category_tag && (
                  <span className="text-xs font-bold uppercase tracking-wider text-gold-600">
                    {g.category_tag}
                  </span>
                )}
                <Link to={`/guides/${g.slug}`}>
                  <h2 className="mt-1.5 text-lg font-bold leading-snug text-wood-900 transition-colors hover:text-gold-600">
                    {g.title}
                  </h2>
                </Link>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-wood-900/65">
                  {g.excerpt}
                </p>
                <Link
                  to={`/guides/${g.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-600"
                >
                  Read the guide
                  <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <WhatsAppFloat />
    </div>
  );
}

export function renderGuideMarkdown(markdown: string): string {
  return DOMPurify.sanitize(marked.parse(markdown, { async: false }) as string);
}
