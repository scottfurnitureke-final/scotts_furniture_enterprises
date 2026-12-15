import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { resolveImageUrl } from '@/lib/images';

const AUTO_MS = 4000;

interface Props {
  photos: string[];
  alt: string;
}

/**
 * Product photo gallery: main photo + thumbnails, auto-advances every 4s
 * (pause on hover/touch), desktop magnifier lens + wheel zoom, and a
 * full-screen pinch-zoom / swipe viewer on touch devices.
 */
export default function ProductGallery({ photos, alt }: Props) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  // Desktop lens state
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const [wheelZoom, setWheelZoom] = useState(1);
  const [imageSize, setImageSize] = useState<{ w: number; h: number } | null>(null);
  // Fullscreen viewer state (mobile / click-to-open)
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerZoom, setViewerZoom] = useState(1);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchMoved = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const many = photos.length > 1;
  const go = useCallback(
    (dir: number) => setActive((i) => (i + dir + photos.length) % photos.length),
    [photos.length],
  );

  useEffect(() => {
    setActive(0);
    setFailed(false);
    setWheelZoom(1);
  }, [photos]);

  useEffect(() => {
    if (!many || paused || viewerOpen) return;
    const t = window.setInterval(() => go(1), AUTO_MS);
    return () => window.clearInterval(t);
  }, [many, paused, viewerOpen, go]);

  // Reset wheel zoom when the photo changes.
  useEffect(() => setWheelZoom(1), [active]);

  useEffect(() => {
    if (!viewerOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [viewerOpen]);

  const updateLens = (e: React.MouseEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    setLens({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!lens) return;
    e.preventDefault();
    setWheelZoom((z) => Math.min(4, Math.max(1, z + (e.deltaY < 0 ? 0.4 : -0.4))));
  };

  const src = resolveImageUrl(photos[active] ?? photos[0]);

  const viewerClose = () => {
    setViewerOpen(false);
    setViewerZoom(1);
    pinchRef.current = null;
  };

  if (failed || !photos.length) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl bg-white text-wood-900/30 shadow-card">
        <span className="text-sm">Image unavailable</span>
      </div>
    );
  }

  return (
    <div>
      {/* Main photo */}
      <div
        ref={wrapRef}
        className="group relative aspect-[4/3] cursor-zoom-in overflow-hidden rounded-xl bg-white shadow-card"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          setPaused(false);
          setLens(null);
          setWheelZoom(1);
        }}
        onMouseMove={updateLens}
        onMouseDown={updateLens}
        onWheel={onWheel}
        onClick={() => {
          setViewerOpen(true);
          setViewerZoom(1);
        }}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          draggable={false}
          className="h-full w-full select-none object-cover transition-transform duration-300"
          style={{ transform: `scale(${wheelZoom})` }}
        />

        {/* Magnifier lens (desktop hover) */}
        {lens && imageSize && (
          <div
            className="pointer-events-none absolute hidden rounded-full border-2 border-white bg-cream-dark shadow-lg md:block"
            style={{
              width: 180,
              height: 180,
              left: lens.x - 90,
              top: lens.y - 90,
              backgroundImage: `url("${src}")`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: `${imageSize.w * (wheelZoom > 1 ? wheelZoom : 2.2)}px auto`,
              backgroundPosition: `${-lens.x * (wheelZoom > 1 ? wheelZoom : 2.2) + 90}px ${
                -lens.y * (wheelZoom > 1 ? wheelZoom : 2.2) + 90
              }px`,
            }}
          />
        )}

        {/* Zoom hint */}
        <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-wood-950/60 px-3 py-1.5 text-xs font-medium text-cream opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <ZoomIn size={14} />
          {wheelZoom > 1 ? `${wheelZoom.toFixed(1)}× — scroll to zoom out` : 'Hover + scroll to zoom'}
        </span>

        {/* Arrows */}
        {many && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-wood-950/45 p-2 text-cream opacity-0 transition-opacity hover:bg-wood-950/75 focus-visible:opacity-100 group-hover:opacity-100"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-wood-950/45 p-2 text-cream opacity-0 transition-opacity hover:bg-wood-950/75 focus-visible:opacity-100 group-hover:opacity-100"
            >
              <ChevronRight size={18} />
            </button>
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-wood-950/60 px-2.5 py-1 text-xs font-semibold text-cream">
              {active + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {/* Hidden sizing probe for the lens background math */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="hidden"
        onLoad={(e) => {
          const el = e.currentTarget;
          // Natural size scaled to cover a 4/3 box of 800px width (typical render)
          setImageSize({ w: 800, h: 800 * (el.naturalHeight / el.naturalWidth || 0.75) });
        }}
      />

      {/* Thumbnails */}
      {many && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((p, i) => (
            <button
              key={`${p}-${i}`}
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all sm:h-20 sm:w-20 ${
                active === i ? 'border-gold-500 opacity-100' : 'border-transparent opacity-60 hover:opacity-90'
              }`}
            >
              <img src={resolveImageUrl(p)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen viewer */}
      {viewerOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-wood-950/95"
          onClick={viewerClose}
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const [a, b] = [e.touches[0], e.touches[1]];
              pinchRef.current = {
                dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
                zoom: viewerZoom,
              };
              touchStartX.current = null;
            } else {
              touchStartX.current = e.touches[0].clientX;
              touchMoved.current = false;
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchRef.current) {
              const [a, b] = [e.touches[0], e.touches[1]];
              const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
              setViewerZoom(
                Math.min(5, Math.max(1, pinchRef.current.zoom * (dist / pinchRef.current.dist))),
              );
            }
          }}
          onTouchEnd={(e) => {
            if (e.touches.length < 2) pinchRef.current = null;
            if (touchStartX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(dx) > 50 && !touchMoved.current) go(dx > 0 ? -1 : 1);
            touchMoved.current = true;
            touchStartX.current = null;
          }}
        >
          <button
            onClick={viewerClose}
            aria-label="Close zoom view"
            className="absolute right-4 top-4 z-10 rounded-full bg-wood-900/70 p-2.5 text-cream hover:bg-wood-800"
          >
            <X size={22} />
          </button>
          <span className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-wood-900/70 px-3 py-1 text-xs font-semibold text-cream">
            {active + 1} / {photos.length}
          </span>
          {many && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                  setViewerZoom(1);
                }}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-wood-900/70 p-3 text-cream hover:bg-wood-800"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                  setViewerZoom(1);
                }}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-wood-900/70 p-3 text-cream hover:bg-wood-800"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
          <img
            src={src}
            alt={alt}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
            className="max-h-full max-w-full select-none object-contain transition-transform duration-150"
            style={{ transform: `scale(${viewerZoom})` }}
          />
          {photos.length > 1 && (
            <div
              className="absolute inset-x-0 bottom-6 flex justify-center gap-2 px-4"
              onClick={(e) => e.stopPropagation()}
            >
              {photos.map((p, i) => (
                <button
                  key={`${p}-${i}`}
                  onClick={() => {
                    setActive(i);
                    setViewerZoom(1);
                  }}
                  aria-label={`View image ${i + 1}`}
                  className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 ${
                    active === i ? 'border-gold-500' : 'border-transparent opacity-60'
                  }`}
                >
                  <img src={resolveImageUrl(p)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
