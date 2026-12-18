import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarDays } from 'lucide-react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { useGuideBySlug, useGuides } from '@/lib/queries';
import { resolveImageUrl } from '@/lib/images';
import { setJsonLd, SITE_URL } from '@/lib/seo';
import { WhatsAppFloat } from '@/components/common/Sections';

export default function GuideDetail() {
  const { slug } = useParams();
  const { guide, loading, error } = useGuideBySlug(slug);
  const { guides: allGuides } = useGuides();
  const others = useMemo(
    () => allGuides.filter((g) => g.slug !== slug).slice(0, 3),
    [allGuides, slug],
  );

  const html = useMemo(
    () => (guide ? DOMPurify.sanitize(marked.parse(guide.content, { async: false }) as string) : ''),
    [guide],
  );

  useEffect(() => {
    if (guide) {
      setJsonLd('guide-article', {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.title,
        description: guide.meta_description ?? guide.excerpt ?? '',
        image: guide.cover_image ? [resolveImageUrl(guide.cover_image)] : [`${SITE_URL}/logo.png`],
        author: { '@type': 'Organization', name: 'Scott Furniture Enterprises' },
        publisher: {
          '@type': 'Organization',
          name: 'Scott Furniture Enterprises',
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
        },
        datePublished: guide.created_at,
        dateModified: guide.created_at,
        mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
      });
    }
    return () => setJsonLd('guide-article', null);
  }, [guide]);

  if (loading) {
    return (
      <div className="container-app py-16">
        <div className="mx-auto max-w-3xl animate-pulse rounded-xl bg-white" style={{ height: 400 }} />
      </div>
    );
  }

  if (error || !guide) {
    return (
      <div className="container-app py-24 text-center">
        <h1 className="text-2xl font-bold text-wood-900">Guide not found</h1>
        <Link to="/guides" className="btn-gold mt-6">All Guides</Link>
      </div>
    );
  }

  return (
    <article className="container-app py-8 sm:py-10">
      <Link
        to="/guides"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-wood-900/60 transition-colors hover:text-gold-600"
      >
        <ArrowLeft size={15} />
        All Guides
      </Link>

      <header className="mx-auto mt-6 max-w-3xl">
        {guide.category_tag && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-gold-700">
            <BookOpen size={12} />
            {guide.category_tag}
          </p>
        )}
        <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-wood-900 sm:text-4xl">
          {guide.title}
        </h1>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-wood-900/50">
          <CalendarDays size={13} />
          {new Date(guide.created_at).toLocaleDateString('en-KE', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
          {' · Scott Furniture Enterprises'}
        </p>
      </header>

      {guide.cover_image && (
        <img
          src={resolveImageUrl(guide.cover_image)}
          alt={guide.title}
          className="mx-auto mt-8 aspect-[16/7] w-full max-w-4xl rounded-xl object-cover shadow-card"
        />
      )}

      <div
        className="guide-content mx-auto mt-10 max-w-3xl text-wood-900/80 [&_a]:font-semibold [&_a]:text-gold-600 [&_h2]:mb-3 [&_h2]:mt-9 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-wood-900 [&_h3]:mb-2 [&_h3]:mt-7 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-wood-900 [&_li]:mt-1.5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_p]:leading-relaxed [&_strong]:text-wood-900 [&_table]:mt-4 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-wood-900/10 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-wood-900/10 [&_th]:bg-cream-dark [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      <div className="mx-auto mt-12 max-w-3xl rounded-xl bg-wood-900 p-6 text-center">
        <h2 className="font-display text-xl font-bold text-cream">Ready to shop?</h2>
        <p className="mt-2 text-sm text-cream/75">
          Browse our furniture or order on WhatsApp at +254 112 560 559 — delivered across Kenya.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link to="/shop" className="btn-gold">Shop Furniture</Link>
          <a
            href="https://wa.me/254112560559"
            target="_blank"
            rel="noreferrer"
            className="btn-whatsapp"
          >
            WhatsApp Us
          </a>
        </div>
      </div>

      {others.length > 0 && (
        <section className="mx-auto mt-14 max-w-4xl">
          <h2 className="mb-5 font-display text-2xl font-bold text-wood-900">More Guides</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {others.map((g) => (
              <Link
                key={g.id}
                to={`/guides/${g.slug}`}
                className="rounded-xl bg-white p-4 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
              >
                <p className="text-sm font-bold leading-snug text-wood-900">{g.title}</p>
                <p className="mt-1.5 line-clamp-2 text-xs text-wood-900/60">{g.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <WhatsAppFloat />
    </article>
  );
}
