import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Menu, X, Phone, Lock } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import SocialIcons from '@/components/common/SocialIcons';
import { useStoreSettings } from '@/context/SettingsContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/shop/living-room', label: 'Living Room' },
  { to: '/shop/bedroom', label: 'Bedroom' },
  { to: '/shop/dining', label: 'Dining' },
  { to: '/shop/office', label: 'Office' },
  { to: '/shop/outdoor', label: 'Outdoor' },
  { to: '/shop/kids-nursery', label: 'Kids' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { count, openCart } = useCart();
  const { whatsapp_number } = useStoreSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap border-b-2 px-1 py-0.5 text-sm font-medium transition-colors ${
      isActive
        ? 'border-gold-400 text-gold-300'
        : 'border-transparent text-cream/80 hover:text-gold-300'
    }`;

  return (
    <header className="sticky top-0 z-40">
      {/* Top bar */}
      <div className="bg-wood-950 text-cream">
        <div className="container-app flex items-center justify-between py-1.5">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Scott Furniture home">
            <span className="logo-flip-stage hidden xs:block sm:block">
              <img
                src="/logo.png"
                alt="Scott Furniture logo"
                className="logo-flip h-9 w-9 rounded-full sm:h-10 sm:w-10"
              />
            </span>
            <span className="font-display text-base font-bold tracking-wide text-gold-400 sm:text-xl">
              SCOTT <span className="text-gold-200">FURNITURE</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <a
              href={`https://wa.me/${whatsapp_number}`}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-2 text-xs text-cream/70 transition-colors hover:text-gold-300 sm:flex"
            >
              <Phone size={13} />
              <span>+254 112 560 559</span>
            </a>
            <SocialIcons className="hidden sm:flex" />
          </div>
        </div>
      </div>

      {/* Main nav */}
      <nav className="border-b border-gold-500/20 bg-wood-900/95 backdrop-blur supports-[backdrop-filter]:bg-wood-900/85">
        <div className="container-app flex h-14 items-center justify-between gap-4">
          <div className="hidden flex-1 items-center gap-5 lg:flex">
            {NAV_LINKS.map((l) => (
              <NavLink key={l.label} to={l.to} className={navLinkClass} end={l.to === '/'}>
                {l.label}
              </NavLink>
            ))}
          </div>

          <div className="flex flex-1 items-center justify-end gap-1 lg:flex-none">
            <Link
              to="/admin"
              aria-label="Admin"
              title="Admin"
              className="rounded-full p-2 text-cream/60 transition-colors hover:bg-wood-800 hover:text-gold-300"
            >
              <Lock size={16} />
            </Link>
            <button
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search products"
              className="rounded-full p-2 text-cream/80 transition-colors hover:bg-wood-800 hover:text-gold-300"
            >
              <Search size={20} />
            </button>
            <button
              onClick={openCart}
              aria-label="Open cart"
              className="relative rounded-full p-2 text-cream/80 transition-colors hover:bg-wood-800 hover:text-gold-300"
            >
              <ShoppingCart size={20} />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-[11px] font-bold text-wood-950">
                  {count}
                </span>
              )}
            </button>
            <a
              href={`https://wa.me/${whatsapp_number}`}
              target="_blank"
              rel="noreferrer"
              className="ml-1 hidden items-center gap-2 rounded-lg bg-whatsapp px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-whatsapp-dark sm:inline-flex"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.2-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
              </svg>
              WhatsApp Us
            </a>
            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-full p-2 text-cream/80 transition-colors hover:bg-wood-800 hover:text-gold-300 lg:hidden"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-wood-800 bg-wood-900">
            <form onSubmit={submitSearch} className="container-app flex gap-2 py-3">
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sofas, beds, tables..."
                className="flex-1 rounded-lg border border-wood-700 bg-wood-800 px-4 py-2 text-sm text-cream placeholder-cream/40 outline-none focus:border-gold-500"
              />
              <button type="submit" className="btn-gold">
                Search
              </button>
            </form>
          </div>
        )}

        {mobileOpen && (
          <div className="border-t border-wood-800 bg-wood-900 lg:hidden">
            <div className="container-app flex flex-col py-2">
              {NAV_LINKS.map((l) => (
                <NavLink
                  key={l.label}
                  to={l.to}
                  end={l.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-wood-800 text-gold-300' : 'text-cream/85'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              <a
                href={`https://wa.me/${whatsapp_number}`}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-whatsapp px-4 py-2.5 text-sm font-semibold text-white"
              >
                WhatsApp Us
              </a>
              <SocialIcons className="mt-3 justify-center pb-2" />
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
