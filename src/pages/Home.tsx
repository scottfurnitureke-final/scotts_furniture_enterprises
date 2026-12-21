import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Truck, Smartphone, ShieldCheck, Quote, Star, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCategories, useProducts } from '@/lib/queries';
import { resolveImageUrl } from '@/lib/images';
import { DEFAULT_WHATSAPP } from '@/lib/config';
import ProductCard from '@/components/product/ProductCard';
import HeroSlideshow from '@/components/home/HeroSlideshow';
import { SectionHeading, TrustBadges, WhatsAppFloat } from '@/components/common/Sections';
import SocialIcons from '@/components/common/SocialIcons';

const TESTIMONIALS = [
  {
    name: 'Grace W.',
    location: 'Nairobi',
    text: 'The sofa set is even better than the pictures. Delivery was fast within Nairobi. Truly quality furniture.',
  },
  {
    name: 'James K.',
    location: 'Nakuru',
    text: 'Ordered a dining table on WhatsApp on Monday and it reached Nakuru by Friday. Solid wood, fair price, smooth process.',
  },
  {
    name: 'Achieng’ O.',
    location: 'Kisumu',
    text: 'The king bed transformed my bedroom. Cash on delivery meant zero risk. I recommend Scotts to all my friends.',
  },
  {
    name: 'Brian M.',
    location: 'Mombasa',
    text: 'My L-shaped sofa was delivered to Mombasa safely packed and on time. The fabric quality is excellent for this price.',
  },
  {
    name: 'Faith N.',
    location: 'Thika',
    text: 'The orthopedic mattress has changed my sleep completely. Order via WhatsApp was easy and they kept me updated until delivery.',
  },
  {
    name: 'Peter K.',
    location: 'Kiambu',
    text: 'Bought a mahogany coffee table and it is beautiful — solid wood, smooth finish. Great value compared to other shops.',
  },
  {
    name: 'Mary A.',
    location: 'Machakos',
    text: 'They delivered my wardrobe all the way to Machakos with no stress. Sturdy, spacious and exactly as shown on the website.',
  },
  {
    name: 'Samuel O.',
    location: 'Eldoret',
    text: 'I furnished my whole home office — desk and chair are top quality. M-PESA payment was simple and delivery was on schedule.',
  },
  {
    name: 'Cynthia R.',
    location: 'Nyeri',
    text: 'The outdoor patio set makes my garden look amazing. Friendly service on WhatsApp and honest pricing. Highly recommended.',
  },
  {
    name: 'Dennis M.',
    location: 'Naivasha',
    text: 'Ordered a 6-seater dining set and it arrived in Naivasha well protected. Assembly tips were clear. Five stars from me.',
  },
  {
    name: 'Wanjiru K.',
    location: 'Kitengela',
    text: 'My TV stand and coffee table look premium in my sitting room. Paying on delivery gave me confidence to order.',
  },
  {
    name: 'Kelvin T.',
    location: 'Ruiru',
    text: 'Fast delivery to Ruiru and the recliner is so comfortable. This is my third order from Scotts — they never disappoint.',
  },
];

function TestimonialCarousel() {
  const [perView, setPerView] = useState(() => (typeof window !== 'undefined' && window.innerWidth >= 768 ? 3 : 1));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const onResize = () => setPerView(window.innerWidth >= 768 ? 3 : 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const maxIndex = TESTIMONIALS.length - perView;

  useEffect(() => {
    setIndex((i) => Math.min(i, maxIndex));
  }, [maxIndex]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setIndex((i) => (i >= maxIndex ? 0 : i + 1));
    }, 5000);
    return () => clearInterval(id);
  }, [paused, maxIndex]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${index * (100 / perView)}%)` }}
        >
          {TESTIMONIALS.map((t) => (
            <div key={`${t.name}-${t.location}`} className="shrink-0 px-3" style={{ width: `${100 / perView}%` }}>
              <figure className="h-full rounded-xl bg-wood-800 p-6 shadow-card">
                <Quote size={22} className="text-gold-400" />
                <blockquote className="mt-3 text-sm leading-relaxed text-cream/85">{t.text}</blockquote>
                <div className="mt-4 flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} className="fill-gold-400 text-gold-400" />
                  ))}
                </div>
                <figcaption className="mt-3 text-sm font-semibold text-gold-300">
                  {t.name} <span className="font-normal text-cream/50">— {t.location}</span>
                </figcaption>
              </figure>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-6">
        <button
          type="button"
          aria-label="Previous testimonials"
          onClick={() => setIndex((i) => (i <= 0 ? maxIndex : i - 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/50 text-gold-400 transition-colors hover:bg-gold-500 hover:text-wood-950"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: maxIndex + 1 }).map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to testimonials ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? 'w-6 bg-gold-400' : 'w-2 bg-cream/30 hover:bg-cream/50'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          aria-label="Next testimonials"
          onClick={() => setIndex((i) => (i >= maxIndex ? 0 : i + 1))}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/50 text-gold-400 transition-colors hover:bg-gold-500 hover:text-wood-950"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const { categories } = useCategories();
  const { products: featured, loading } = useProducts({ featuredOnly: true, sort: 'featured', limit: 8 });
  const { products: allProducts } = useProducts({ limit: 12 });

  // Hero playlist: featured products, newest first, 2 photos each.
  const heroPlaylist = useMemo(() => {
    const byNewest = [...featured].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
    return byNewest.length ? byNewest : allProducts.slice(0, 4);
  }, [featured, allProducts]);

  return (
    <>
      {/* Hero */}
      <section className="relative">
        <HeroSlideshow products={heroPlaylist} />
        <div className="container-app relative flex min-h-[70vh] items-center py-20 sm:min-h-[78vh]">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl font-bold leading-tight text-cream sm:text-5xl lg:text-6xl">
              Comfort That <span className="text-gold-400">Feels Like Home</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/85 sm:text-lg">
              Quality furniture in Nairobi, delivered across Kenya.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-gold px-7 py-3 text-base">
                Shop Now
              </Link>
              <a
                href={`https://wa.me/${DEFAULT_WHATSAPP}`}
                target="_blank"
                rel="noreferrer"
                className="btn-whatsapp px-7 py-3 text-base"
              >
                <MessageCircle size={18} />
                WhatsApp Us
              </a>
            </div>
            <SocialIcons className="mt-6" />
          </div>
        </div>

        {/* Floating contact badge: rotating logo + tap-to-call pill */}
        <div className="pointer-events-none absolute bottom-20 right-4 z-20 flex flex-col items-center gap-3 sm:bottom-24 sm:right-8">
          <img
            src="/logo.png"
            alt="Scott Furniture logo"
            className="hero-badge-logo h-16 w-16 rounded-full sm:h-20 sm:w-20"
          />
          <a
            href="tel:+254112560559"
            aria-label="Call Scott Furniture: +254 112 560 559"
            className="hero-badge-pill pointer-events-auto flex items-center gap-2 rounded-lg border border-gold-500 bg-wood-950/95 px-3 py-2 shadow-lg shadow-black/40 transition-transform hover:scale-105 sm:px-4"
          >
            <span aria-hidden>☎️</span>
            <span className="text-xs font-bold tracking-wide text-gold-300 sm:text-sm">
              +254 112 560 559
            </span>
          </a>
        </div>
      </section>

      <TrustBadges />

      {/* Categories */}
      <section className="container-app py-14 sm:py-16">
        <SectionHeading eyebrow="Browse" title="Shop by Category" linkTo="/shop" linkLabel="View all furniture" />
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {categories
            .filter((c) => !c.parent_id)
            .map((cat) => {
              const cover = cat.image_url ?? cat.image;
              return (
                <Link
                  key={cat.id}
                  to={`/shop/${cat.slug}`}
                  className="group relative overflow-hidden rounded-xl shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-cream-dark">
                    <img
                      src={resolveImageUrl(cover)}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-wood-950/85 via-wood-950/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="font-display text-base font-bold text-cream sm:text-xl">{cat.name}</h3>
                    <p className="mt-0.5 text-[11px] text-cream/70 sm:text-xs">
                      Explore collection →
                    </p>
                  </div>
                </Link>
              );
            })}
          {/* Fill 4-col grid evenly: a "Shop All" card when 7 items leave a gap */}
          <Link
            to="/shop"
            className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-wood-900 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
          >
            <div className="text-center">
              <p className="font-display text-base font-bold text-gold-400 sm:text-xl">Shop All</p>
              <p className="mt-0.5 text-[11px] text-cream/60 sm:text-xs">Everything, one place</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-white py-14 sm:py-16">
        <div className="container-app">
          <SectionHeading
            eyebrow="Handpicked"
            title="Featured Products"
            linkTo="/shop"
            linkLabel="Browse the full shop"
          />
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-xl bg-cream-dark" style={{ height: 320 }} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why us */}
      <section className="container-app py-14 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Why Scott" title="Furniture Built for Kenyan Homes" />
            <ul className="space-y-5">
              {[
                {
                  icon: Truck,
                  title: 'Nationwide delivery',
                  desc: 'From our Nairobi base to Kisumu, Mombasa, Nakuru and beyond.',
                },
                {
                  icon: Smartphone,
                  title: 'Pay with M-PESA or on delivery',
                  desc: 'Paybill 247247 · Account 560559, or cash when your furniture arrives.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Craftsmanship guarantee',
                  desc: 'Solid frames, quality fabrics and a guarantee on every piece we sell.',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gold-100 text-gold-600">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-wood-900">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-wood-900/65">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/about" className="btn-outline mt-8">
              Learn More About Us
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <img
              src={resolveImageUrl('https://images.pexels.com/photos/6580416/pexels-photo-6580416.jpeg?auto=compress&cs=tinysrgb&h=650&w=940')}
              alt="Coffee table detail"
              loading="lazy"
              decoding="async"
              className="aspect-[3/4] w-full rounded-xl object-cover shadow-card"
            />
            <img
              src={resolveImageUrl('https://images.pexels.com/photos/7587809/pexels-photo-7587809.jpeg?auto=compress&cs=tinysrgb&h=650&w=940')}
              alt="Bedroom furniture"
              loading="lazy"
              decoding="async"
              className="mt-8 aspect-[3/4] w-full rounded-xl object-cover shadow-card"
            />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-wood-900 py-14 sm:py-16">
        <div className="container-app">
          <div className="mb-10 text-center">
            <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-gold-400">
              Testimonials
            </p>
            <h2 className="font-display text-2xl font-bold text-cream sm:text-3xl">
              Loved Across Kenya
            </h2>
          </div>
          <div className="-mx-3">
            <TestimonialCarousel />
          </div>
        </div>
      </section>

      <WhatsAppFloat />
    </>
  );
}
