import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, Mail } from 'lucide-react';
import SocialIcons from '@/components/common/SocialIcons';
import { STORE_ADDRESS, STORE_MAP_URL, DEFAULT_WHATSAPP, DEFAULT_EMAIL_HELP, DEFAULT_EMAIL_DIRECTOR } from '@/lib/config';

const QUICK_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/shop/living-room', label: 'Living Room' },
  { to: '/shop/bedroom', label: 'Bedroom' },
  { to: '/shop/dining', label: 'Dining' },
  { to: '/shop/office', label: 'Office' },
  { to: '/shop/outdoor', label: 'Outdoor' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/guides', label: 'Buying Guides' },
  { to: '/admin', label: 'Admin Login' },
];

export default function Footer() {
  return (
    <footer className="bg-wood-950 text-cream/70">
      <div className="container-app grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Scott Furniture logo" className="h-11 w-11 rounded-full" />
            <h3 className="font-display text-xl font-bold text-gold-400">
              SCOTT <span className="text-gold-200">FURNITURE</span>
            </h3>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">
            Scott Furniture Enterprises is your trusted home of quality, affordable furniture.
            From plush sofas to solid dining sets, every piece is crafted to make your house feel
            like home — delivered to your doorstep anywhere in Kenya.
          </p>
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold-400">
              Follow Us
            </p>
            <SocialIcons />
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gold-400">
            Quick Links
          </h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {QUICK_LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="transition-colors hover:text-gold-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gold-400">Contact</h3>
          <ul className="mt-3 space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="mt-0.5 shrink-0 text-gold-400" />
              <span>
                {STORE_ADDRESS}
                <br />
                <a
                  href={STORE_MAP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-gold-300 hover:text-gold-200"
                >
                  Get Directions
                </a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone size={16} className="mt-0.5 shrink-0 text-gold-400" />
              <a href={`https://wa.me/${DEFAULT_WHATSAPP}`} target="_blank" rel="noreferrer" className="hover:text-gold-300">
                +254 112 560 559 (WhatsApp)
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail size={16} className="mt-0.5 shrink-0 text-gold-400" />
              <span>
                Help: <a href={`mailto:${DEFAULT_EMAIL_HELP}`} className="hover:text-gold-300">{DEFAULT_EMAIL_HELP}</a>
                <br />
                Director: <a href={`mailto:${DEFAULT_EMAIL_DIRECTOR}`} className="hover:text-gold-300">{DEFAULT_EMAIL_DIRECTOR}</a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock size={16} className="mt-0.5 shrink-0 text-gold-400" />
              <span>
                Mon – Sat: 8:00 AM – 6:00 PM
                <br />
                Sun: 10:00 AM – 4:00 PM
              </span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-wood-800 py-4">
        <div className="container-app flex flex-col items-center justify-between gap-2 text-xs text-cream/50 sm:flex-row">
          <p>© {new Date().getFullYear()} Scott Furniture Enterprises — Nairobi, Kenya. All rights reserved.</p>
          <p>
            Designed by{' '}
            <a
              href="https://www.facebook.com/dhahabuicthub/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold-300 transition-colors hover:text-gold-200"
            >
              Alexiosys ICT Hub
            </a>
          </p>
          <Link to="/admin" className="transition-colors hover:text-gold-300">
            Admin Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
