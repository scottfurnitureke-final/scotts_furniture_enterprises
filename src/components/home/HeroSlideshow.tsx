import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FALLBACK_IMAGE } from '@/lib/images';

const SLIDE_MS = 4000;

export default function HeroSlideshow({ imageUrls }: { imageUrls: (string | null | undefined)[] }) {
  const slides = useMemo<string[]>(() => {
    const withPhotos = imageUrls.filter((u): u is string => !!u);
    const picked: string[] = [];
    if (withPhotos.length) {
      for (let i = 0; i < 4; i++) picked.push(withPhotos[i % withPhotos.length]);
    } else {
      picked.push(FALLBACK_IMAGE);
    }
    return picked;
  }, [imageUrls]);

  // Last slide is always the centered logo on dark background.
  const count = slides.length + 1;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearInterval(t);
  }, [paused, count]);

  const go = (dir: number) => setIndex((i) => (i + dir + count) % count);
  const isLogo = index === slides.length;
  const current = isLogo ? undefined : slides[index];

  return (
    <div
      className="absolute inset-0"
      data-slide={current === undefined ? 'logo' : 'photo'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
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
      {slides.map((url, i) => (
        <div
          key={`${url}-${i}`}
          className={`absolute inset-0 transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden={i !== index}
        >
          <img
            src={url}
            alt=""
            loading={i === 0 ? 'eager' : 'lazy'}
            className={`h-full w-full object-cover ${i === index ? 'scale-105' : 'scale-100'} transition-transform duration-[4000ms] ease-linear`}
          />
        </div>
      ))}

      {/* Logo slide (shown after the photo slots) */}
      <div
        className={`absolute inset-0 flex items-center justify-center bg-wood-950 transition-opacity duration-1000 ${isLogo ? 'opacity-100' : 'opacity-0'}`}
        aria-hidden={!isLogo}
      >
        <img src="/logo.png" alt="Scott Furniture Enterprises" className="h-28 w-28 rounded-full shadow-card sm:h-40 sm:w-40" />
      </div>

      {/* Readability overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-wood-950/90 via-wood-950/60 to-wood-950/30" />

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
          {Array.from({ length: count }).map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-gold-500' : 'w-2 bg-cream/50 hover:bg-cream/80'}`}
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
