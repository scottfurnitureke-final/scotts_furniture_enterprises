import { useState } from 'react';
import { MapPin, Clock, Mail, MessageCircle } from 'lucide-react';
import { WhatsAppFloat } from '@/components/common/Sections';
import SocialIcons from '@/components/common/SocialIcons';
import { STORE_ADDRESS, STORE_MAP_URL, DEFAULT_WHATSAPP, DEFAULT_EMAIL_HELP, DEFAULT_EMAIL_DIRECTOR } from '@/lib/config';

export default function Contact() {
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="container-app py-10">
      <h1 className="font-display text-3xl font-bold text-wood-900">Contact Us</h1>
      <p className="mt-2 text-wood-900/65">Reach us any time — we deliver across Kenya.</p>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          <div className="flex gap-4 rounded-xl bg-white p-5 shadow-card">
            <MapPin size={22} className="shrink-0 text-gold-600" />
            <div>
              <h3 className="font-bold text-wood-900">Visit Us</h3>
              <p className="mt-1 text-sm text-wood-900/65">{STORE_ADDRESS}</p>
              <a
                href={STORE_MAP_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-gold-600 hover:text-gold-500"
              >
                <MapPin size={15} />
                Open in Google Maps
              </a>
            </div>
          </div>
          <div className="flex gap-4 rounded-xl bg-white p-5 shadow-card">
            <MessageCircle size={22} className="shrink-0 text-gold-600" />
            <div>
              <h3 className="font-bold text-wood-900">WhatsApp Us</h3>
              <a
                href={`https://wa.me/${DEFAULT_WHATSAPP}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block text-sm text-wood-900/65 hover:text-gold-600"
              >
                +254 112 560 559
              </a>
            </div>
          </div>
          <div className="flex gap-4 rounded-xl bg-white p-5 shadow-card">
            <Mail size={22} className="shrink-0 text-gold-600" />
            <div>
              <h3 className="font-bold text-wood-900">Email</h3>
              <p className="mt-1 text-sm text-wood-900/65">
                Help: <a href={`mailto:${DEFAULT_EMAIL_HELP}`} className="hover:text-gold-600">{DEFAULT_EMAIL_HELP}</a>
              </p>
              <p className="text-sm text-wood-900/65">
                Director: <a href={`mailto:${DEFAULT_EMAIL_DIRECTOR}`} className="hover:text-gold-600">{DEFAULT_EMAIL_DIRECTOR}</a>
              </p>
            </div>
          </div>
          <div className="flex gap-4 rounded-xl bg-white p-5 shadow-card">
            <Clock size={22} className="shrink-0 text-gold-600" />
            <div>
              <h3 className="font-bold text-wood-900">Opening Hours</h3>
              <p className="mt-1 text-sm text-wood-900/65">Mon – Sat: 8:00 AM – 6:00 PM</p>
              <p className="text-sm text-wood-900/65">Sun: 10:00 AM – 4:00 PM</p>
            </div>
          </div>
          <div className="rounded-xl bg-white p-5 shadow-card">
            <h3 className="mb-3 font-bold text-wood-900">Follow Us</h3>
            <SocialIcons />
          </div>
          <a
            href={`https://wa.me/${DEFAULT_WHATSAPP}`}
            target="_blank"
            rel="noreferrer"
            className="btn-whatsapp w-full"
          >
            <MessageCircle size={17} />
            Chat on WhatsApp
          </a>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-card">
          <h2 className="mb-4 text-lg font-bold text-wood-900">Send Us a Message</h2>
          {sent ? (
            <div className="rounded-lg border border-success/30 bg-success/5 p-4 text-sm text-success">
              Thank you! Your message has been noted — for the fastest reply, message us on
              WhatsApp.
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label htmlFor="ct-name" className="label">Name</label>
                <input id="ct-name" className="input" required placeholder="Your name" />
              </div>
              <div>
                <label htmlFor="ct-phone" className="label">Phone</label>
                <input id="ct-phone" className="input" required type="tel" placeholder="0712 345 678" />
              </div>
              <div>
                <label htmlFor="ct-msg" className="label">Message</label>
                <textarea id="ct-msg" className="input min-h-28" required placeholder="How can we help?" />
              </div>
              <button type="submit" className="btn-gold w-full">Send Message</button>
            </form>
          )}
        </div>
      </div>

      <WhatsAppFloat />
    </div>
  );
}
