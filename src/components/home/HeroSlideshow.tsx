import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FALLBACK_IMAGE, resolveImageUrl } from '@/lib/images';
import type { Product } from '@/lib/types';

const PHOTO_MS = 3000;
const LOGO_MS = 2000;
const PHOTOS_PER_BATCH = 4;
// After a manual arrow/dot tap, autoplay stays paused for this long.
const MANUAL_RESUME_MS = 10000;

type Slide =
  | { type: 'photo'; url: string; slug: string | null; name: string | null }
  | { type: 'logo' };

export default function HeroSlideshow({ products }: { products: Product[] }) {
  const slides = useMemo<Slide[]>(() => {
    const list = Array.isArray(products) ? products : [];
    const photos: Slide[] = [];
    for (const p of list) {
      const extra: string[] = Array.isArray(p.images) ? p.images : [];
      const urls = [p.image_url, ...extra]
        .filter((u): u is string => !!u)
        .slice(0, 2);
      for (const url of urls) {
        photos.push({ type: 'photo', url: resolveImageUrl(url), slug: p.slug, name: p.name });
      }
    }
    if (!photos.length) photos.push({ type: 'photo', url: FALLBACK_IMAGE, slug: null, name: null });

    // A flipping-logo intermission after every 4 product photos.
    const sequence: Slide[] = [];
    for (let i = 0; i < photos.length; i++) {
      sequence.push(photos[i]);
      if ((i + 1) % PHOTOS_PER_BATCH === 0) sequence.push({ type: 'logo' });
    }
    return sequence;
  }, [products]);

  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const paused = hoverPaused || manualPaused;
  const resumeTimer = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Per-slide duration: photos 3s, logo intermission 2s.
  useEffect(() => {
    if (paused) return;
    const slide = slides[index];
    const ms = slide?.type === 'logo' ? LOGO_MS : PHOTO_MS;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % count), ms);
    return () => window.clearTimeout(t);
  }, [index, paused, count, slides]);

  const pauseManually = () => {
    setManualPaused(true);
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setManualPaused(false), MANUAL_RESUME_MS);
  };

  const go = (dir: number) => {
    pauseManually();
    setIndex((i) => (i + dir + count) % count);
  };

  const goTo = (i: number) => {
    pauseManually();
    setIndex(i);
  };

  useEffect(() => {
    return () => {
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    };
  }, []);

  const slide = slides[index] ?? slides[0];
  const isLogo = slide?.type === 'logo';

  return (
    <div
      className="absolute inset-0"
      data-slide={isLogo ? 'logo' : 'photo'}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(dx) > 40) go(dx > 0 ? -1 : 1);
        touchStartX.current = null;
      }}
    >
      {slides.map((s, i) =>
        s.type === 'photo' ? (
          <div
            key={`photo-${i}-${s.url}`}
            className={`absolute inset-0 transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden={i !== index}
          >
            <img
              src={s.url}
              alt={s.name ?? ''}
              loading={i === 0 ? 'eager' : 'lazy'}
              className={`h-full w-full object-cover ${i === index ? 'scale-105' : 'scale-100'} transition-transform duration-[3000ms] ease-linear`}
            />
          </div>
        ) : (
          <div
            key={`logo-${i}`}
            className={`absolute inset-0 flex items-center justify-center bg-[#2A1810] transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden={i !== index}
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,179,1,0.22),transparent_60%)]" />
            <img
              src="/logo.png"
              alt="Scott Furniture Enterprises"
              className={`h-28 w-28 rounded-full shadow-[0_0_80px_rgba(245,179,1,0.35)] sm:h-40 sm:w-40 ${
                i === index ? 'hero-logo-intermission' : ''
              }`}
            />
          </div>
        ),
      )}

      {/* Readability overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-wood-950/90 via-wood-950/60 to-wood-950/30" />

      {/* Subtle badge linking to the featured product on screen */}
      {!isLogo && slide.type === 'photo' && slide.slug && (
        <div className="absolute inset-x-0 bottom-16 z-10 flex justify-center">
          <a
            href={`/product/${slide.slug}`}
            className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-gold-500/60 bg-wood-950/70 px-3.5 py-1.5 text-xs font-semibold text-gold-300 backdrop-blur transition-colors hover:bg-wood-950/90 hover:text-gold-200"
          >
            Shop this piece →
          </a>
        </div>
      )}

      {/* Controls */}
      <div className="absolute inset-x-0 bottom-5 z-10 flex items-center justify-center gap-4">
        <button
          onClick={() => go(-1)}
          aria-label="Previous slide"
          className="rounded-full bg-wood-950/50 p-2 text-cream transition-colors hover:bg-wood-950/80"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="flex items-center gap-2">
          {slides.map((s, i) => (
            <button
              key={`dot-${i}`}
              onClick={() => goTo(i)}
              aria-label={s.type === 'logo' ? `Logo slide ${i + 1}` : `Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index
                  ? 'w-6 bg-gold-500'
                  : s.type === 'logo'
                    ? 'w-2 bg-cream/30 hover:bg-cream/60'
                    : 'w-2 bg-cream/50 hover:bg-cream/80'
              }`}
            />
          ))}
        </div>
        <button
          onClick={() => go(1)}
          aria-label="Next slide"
          className="rounded-full bg-wood-950/50 p-2 text-cream transition-colors hover:bg-wood-950/80"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
