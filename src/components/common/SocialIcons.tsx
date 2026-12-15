import { Facebook, Instagram, Music2 } from 'lucide-react';
import { SOCIALS } from '@/lib/config';

const ICONS: Record<string, typeof Facebook> = {
  Facebook,
  Instagram,
  TikTok: Music2,
};

export default function SocialIcons({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {SOCIALS.map((s) => {
        const Icon = ICONS[s.name] ?? Music2;
        return (
          <a
            key={s.name}
            href={s.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Follow us on ${s.name}`}
            title={s.name}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-gold-500/40 text-gold-400 transition-colors hover:bg-gold-500 hover:text-wood-950"
          >
            <Icon size={15} />
          </a>
        );
      })}
    </div>
  );
}
