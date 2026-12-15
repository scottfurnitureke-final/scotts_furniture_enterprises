import { Link } from 'react-router-dom';
import { WhatsAppFloat, TrustBadges } from '@/components/common/Sections';

export default function About() {
  return (
    <>
      <section className="bg-wood-900 py-16">
        <div className="container-app text-center">
          <h1 className="font-display text-3xl font-bold text-cream sm:text-4xl">
            About <span className="text-gold-400">Scott Furniture</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-cream/75">
            Quality furniture in Nairobi, delivered across Kenya.
          </p>
        </div>
      </section>

      <section className="container-app py-14">
        <div className="mx-auto max-w-3xl space-y-6 leading-relaxed text-wood-900/75">
          <p>
            Scott Furniture Enterprises began with one simple belief: every Kenyan home deserves
            furniture that is beautiful, affordable and built to last. From our base at KenAfric
            Business Park in Ruaraka, Nairobi, we have grown into one of the region's most trusted
            furniture stores.
          </p>
          <p>
            We hand-pick every sofa, bed, dining set and office piece for solid construction and
            honest pricing. Whether you are furnishing your first apartment or upgrading the
            family home, our team helps you choose pieces that fit your space and your budget.
          </p>
          <p>
            Order online, over the phone, or straight through WhatsApp — pay via M-PESA (Paybill
            247247, Account 560559) or cash on delivery, and enjoy reliable countrywide shipping.
            We stand behind every piece we sell.
          </p>
          <div className="pt-4">
            <Link to="/shop" className="btn-gold">Shop Our Collection</Link>
          </div>
        </div>
      </section>

      <TrustBadges />
      <WhatsAppFloat />
    </>
  );
}
