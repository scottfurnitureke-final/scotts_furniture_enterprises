import { Link } from 'react-router-dom';
import { Truck, Banknote, ShieldCheck, MessageCircle, Smartphone } from 'lucide-react';
import { useStoreSettings } from '@/context/SettingsContext';

const BADGES = [
  {
    icon: Truck,
    title: 'Countrywide Delivery',
    desc: 'From Nairobi to every corner of Kenya',
  },
  {
    icon: Banknote,
    title: 'Cash on Delivery',
    desc: 'Pay when your furniture arrives',
  },
  {
    icon: Smartphone,
    title: 'M-PESA Accepted',
    desc: 'Paybill 247247 · Account 560559',
  },
  {
    icon: MessageCircle,
    title: 'Easy WhatsApp Order',
    desc: 'Order in under a minute',
  },
];

export function TrustBadges() {
  return (
    <div className="border-y border-gold-500/15 bg-cream-dark">
      <div className="container-app grid grid-cols-2 gap-4 py-8 lg:grid-cols-4">
        {BADGES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-600">
              <Icon size={20} />
            </span>
            <div>
              <p className="text-xs font-bold text-wood-900 sm:text-sm">{title}</p>
              <p className="text-[11px] text-wood-900/60 sm:text-xs">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  linkTo,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  linkTo?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-gold-600">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-2xl font-bold text-wood-900 sm:text-3xl">{title}</h2>
      </div>
      {linkTo && (
        <Link
          to={linkTo}
          className="border-b-2 border-gold-500 pb-0.5 text-sm font-semibold text-wood-900 transition-colors hover:text-gold-600"
        >
          {linkLabel ?? 'View all'}
        </Link>
      )}
    </div>
  );
}

export function WhatsAppFloat() {
  const { whatsapp_number } = useStoreSettings();
  return (
    <a
      href={`https://wa.me/${whatsapp_number}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg shadow-whatsapp/30 transition-transform hover:scale-105"
    >
      <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current" aria-hidden>
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.2-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
      </svg>
    </a>
  );
}
