import { dishPages } from '../data/menuPages.js';
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, Navigate, useParams } from 'react-router-dom';
import NotFoundPage from './NotFoundPage';
import { MapPin, Phone, Clock, Navigation, UtensilsCrossed, Award } from 'lucide-react';
import { getOnlineChannels } from '../config/ordering';
import {
  OUTLETS,
  OUTLET_HOURS,
  OUTLET_HOURS_TEXT,
  SITE_URL,
  getMapUrl,
  getMapEmbedUrl,
  getOutletPath,
  getOutletById,
  ORGANIZATION_ID,
} from '../data';

// What each kitchen is known for — links through to the full menu
const SIGNATURES = [
  { name: 'Steamed Mo:Mo', note: 'Hand-folded, served with peanut chutney and red chutney' },
  { name: 'Jhol Mo:Mo', note: 'Steamed Mo:Mo in a thin pahadi jhol of tomato and sesame' },
  { name: 'Kothey & Teekho Mo:Mo', note: 'Pan-seared, or tossed in our spicy teekho sauce' },
  { name: 'Thukpa', note: 'A warm noodle soup bowl, veg or chicken' },
  { name: 'Laphing', note: 'Cold, spicy Tibetan street noodles' },
  { name: 'Noodles, fried rice & starters', note: 'Garlic noodles, chilli chicken, wontons, cigar rolls' },
];

// Outlets flagged momoOnly show the Mo:Mo and dumpling range only
const MOMO_SIGNATURES = [
  SIGNATURES[0],
  SIGNATURES[1],
  SIGNATURES[2],
  { name: 'Himalayan Mo:Mo', note: 'Chicken, paneer or aloo, with pahadi spices' },
  { name: 'Shaphaley', note: 'A crisp, pan-fried Tibetan stuffed bread' },
  { name: 'Dumplings & shumai', note: 'Open-top shumai and steamed dumplings' },
];

// Pilot broader food discovery in two markets. Keep public paths, verified
// business names, address/hours, schema IDs and ordering configuration unchanged.
const MENU_DISCOVERY_PILOT = {
  saheednagar: {
    heading: 'Momos, noodles & fried rice in Saheed Nagar, Bhubaneswar',
    title: 'Momos, Noodles & Rice in Saheed Nagar | VDumpling Dynasty',
    description: 'Explore momos, garlic noodles, fried rice, chilli chicken and meal combos at VDumpling Dynasty, Station Road, Saheed Nagar, Bhubaneswar. View the menu and prices.',
    intro: 'Choose garlic or Schezwan noodles, veg or chicken fried rice, and meal combos with starters. Tibetan thukpa and laphing are also on the menu alongside our Mo:Mo range.',
  },
  jatni: {
    heading: 'Momos, thukpa & noodles in Jatni',
    title: 'Momos, Thukpa & Noodles in Jatni | VDumpling Dynasty',
    description: 'Explore Himalayan momos, thukpa, Schezwan noodles, fried rice and starters at VDumpling Dynasty, near Union Bank, Jatni. View the menu and prices.',
    intro: 'Near Union Bank on Kolkata Sweet Lane, explore Tibetan thukpa, veg or chicken noodles, fried rice, laphing and Pan-Asian starters alongside Himalayan Mo:Mo.',
  },
};

const placeLabel = (outlet) =>
  outlet.city === outlet.area ? outlet.area : `${outlet.area}, ${outlet.city}`;

const buildSchema = (outlet) => ({
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  '@id': `${SITE_URL}${getOutletPath(outlet)}#restaurant`,
  name: 'VDumpling Dynasty',
  alternateName: `VDumpling Dynasty ${outlet.area}`,
  url: `${SITE_URL}${getOutletPath(outlet)}`,
  image: `${SITE_URL}/images/hero/main-hero.jpg`,
  logo: `${SITE_URL}/images/logo-circle.png`,
  telephone: outlet.phone,
  priceRange: '₹₹',
  servesCuisine: ['Momo', 'Nepalese', 'Tibetan', 'Pan-Asian'],
  menu: `${SITE_URL}/menu`,
  hasMap: getMapUrl(outlet),
  address: {
    '@type': 'PostalAddress',
    streetAddress: outlet.streetAddress,
    addressLocality: outlet.city,
    addressRegion: 'Odisha',
    postalCode: outlet.postalCode,
    addressCountry: 'IN',
  },
  openingHoursSpecification: OUTLET_HOURS.map((h) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: h.opens,
    closes: h.closes,
  })),
  // Ordering actions appear only for online channels that are switched on in
  // src/config/ordering.js. With none on, there is no ordering action at all.
  ...(getOnlineChannels(outlet).length > 0 && {
    potentialAction: getOnlineChannels(outlet).map((channel) => ({
      '@type': 'OrderAction',
      name: channel.label,
      target: channel.href,
    })),
  }),
  // The brand itself is described once, site-wide, in index.html
  parentOrganization: { '@id': ORGANIZATION_ID },
});

const OutletPage = () => {
  const { outletId } = useParams();
  const outlet = getOutletById(outletId);

  if (!outlet) {
    return <NotFoundPage />;
  }
  if (outlet.comingSoon) {
    return <Navigate to="/outlets" replace />;
  }

  const place = placeLabel(outlet);
  const dishes = outlet.momoOnly ? MOMO_SIGNATURES : SIGNATURES;
  const cuisineLine = outlet.momoOnly
    ? 'Mo:Mo and dumplings'
    : 'Mo:Mo, thukpa, laphing, noodles and Pan-Asian starters';
  const pageUrl = `${SITE_URL}${getOutletPath(outlet)}`;
  const pilot = outlet.momoOnly ? undefined : MENU_DISCOVERY_PILOT[outlet.id];
  const title = pilot?.title ?? `Mo:Mo in ${place} | VDumpling Dynasty ${outlet.area}`;
  const heading = pilot?.heading ?? `Mo:Mo in ${place}`;
  const description = pilot?.description ?? `VDumpling Dynasty ${outlet.area}: ${cuisineLine} at ${outlet.shortAddress}. Open ${OUTLET_HOURS_TEXT}. No mayo. Omfed or Amul paneer. Swiggy Best in Mo:Mo '25 & '26.`;
  const others = OUTLETS.filter((o) => o.id !== outlet.id && !o.comingSoon);

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={pageUrl} />
        <script type="application/ld+json">{JSON.stringify(buildSchema(outlet))}</script>
      </Helmet>

      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-3xl mx-auto">

          <div className="mb-8">
            <Link to="/outlets" className="text-nepal-red text-sm font-semibold hover:underline">← All outlets</Link>
          </div>

          <p className="text-nepal-red text-xs font-extrabold tracking-widest uppercase mb-2">
            VDumpling Dynasty · {outlet.city}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">
            {heading}
          </h1>
          <p className="text-gray-600 mb-6 leading-relaxed">{outlet.intro}</p>
          {pilot && (
            <div className="bg-white rounded-xl border border-gray-100 px-5 py-4 mb-6">
              <p className="text-sm text-gray-700 leading-relaxed">{pilot.intro}</p>
              <nav className="mt-3 flex flex-wrap gap-x-4 gap-y-2" aria-label="Explore our menu with prices">
                <Link className="text-nepal-red font-semibold underline text-sm" to="/menu/mains">Noodles &amp; fried rice</Link>
                <Link className="text-nepal-red font-semibold underline text-sm" to="/menu/starters">Starters &amp; sides</Link>
                <Link className="text-nepal-red font-semibold underline text-sm" to="/menu/combos">Meal combos</Link>
                <Link className="text-nepal-red font-semibold underline text-sm" to="/menu/tibetan-delights">Tibetan dishes</Link>
              </nav>
            </div>
          )}

          <div className="flex items-center gap-2 text-sm text-gray-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 mb-6">
            <Award className="w-4 h-4 text-lantern flex-shrink-0" />
            <span>Swiggy <strong>Best in Mo:Mo</strong>, 2025 and 2026. Odisha's first home-grown Mo:Mo brand.</span>
          </div>

          {/* Our promise */}
          <ul className="grid grid-cols-2 gap-3 mb-6">
            <li className="bg-white rounded-xl border border-gray-100 px-4 py-3">
              <p className="font-extrabold text-gray-900">No mayo</p>
              <p className="text-gray-500 text-xs mt-0.5">Mo:Mo comes with our peanut chutney and red chutney.</p>
            </li>
            <li className="bg-white rounded-xl border border-gray-100 px-4 py-3">
              <p className="font-extrabold text-gray-900">Omfed or Amul paneer</p>
              <p className="text-gray-500 text-xs mt-0.5">Packaged paneer in every paneer Mo:Mo. No analogue.</p>
            </li>
          </ul>

          {/* Visit */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-5">Visit us in {outlet.area}</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4 text-nepal-red" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Address</p>
                  <address className="not-italic text-gray-900 font-semibold">
                    VDumpling Dynasty, {outlet.streetAddress}, {outlet.city}
                    {outlet.district ? `, ${outlet.district}` : ''}, Odisha {outlet.postalCode}
                  </address>
                  <p className="text-gray-500 text-sm mt-0.5">Landmark: {outlet.landmark}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-4 h-4 text-nepal-red" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Hours, all seven days</p>
                  {OUTLET_HOURS.map((h) => (
                    <p key={h.opens} className="text-gray-900 font-semibold">{h.label}</p>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4 text-nepal-red" />
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Phone</p>
                  <a href={`tel:${outlet.phone}`} className="text-gray-900 font-semibold hover:text-nepal-red transition-colors">
                    {outlet.phoneDisplay}
                  </a>
                  {outlet.altPhone && (
                    <a href={`tel:${outlet.altPhone}`} className="block text-gray-700 hover:text-nepal-red transition-colors">
                      {outlet.altPhoneDisplay}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 mt-6">
              <a
                href={getMapUrl(outlet)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-nepal-red text-white font-bold text-sm rounded-full px-5 py-2.5 hover:bg-crimson-deep transition-colors"
              >
                <Navigation className="w-4 h-4" /> Get directions
              </a>
              <a
                href={`tel:${outlet.phone}`}
                className="inline-flex items-center gap-2 border border-gray-300 text-gray-900 font-bold text-sm rounded-full px-5 py-2.5 hover:border-nepal-red hover:text-nepal-red transition-colors"
              >
                <Phone className="w-4 h-4" /> Call the outlet
              </a>
              {getOnlineChannels(outlet).map((channel) => (
                <a
                  key={channel.id}
                  href={channel.href}
                  data-channel={channel.id}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-gray-300 text-gray-900 font-bold text-sm rounded-full px-5 py-2.5 hover:border-nepal-red hover:text-nepal-red transition-colors"
                >
                  <UtensilsCrossed className="w-4 h-4" /> {channel.label}
                </a>
              ))}
            </div>
            {getOnlineChannels(outlet).length === 0 && (
              <p className="mt-4 text-sm text-gray-600 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3">
                To order from {outlet.area}, call {outlet.phoneDisplay} or walk in. The full menu with prices is on our <Link to="/menu" className="text-nepal-red font-semibold hover:underline">menu page</Link>.
              </p>
            )}
          </div>

          {/* Map */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
            <iframe
              title={`Map of VDumpling Dynasty ${outlet.area}`}
              src={getMapEmbedUrl(outlet)}
              className="w-full h-72 border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          {/* Menu */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-2">What to eat at {outlet.area}</h2>
            <p className="text-gray-500 text-sm mb-5">
              {outlet.momoOnly
                ? 'Our Mo:Mo and dumpling range, steamed to order. The menu varies a little by outlet.'
                : 'More than Mo:Mo: soups, noodles, rice and starters from the same kitchen.'}
            </p>
            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
              {dishes.map((dish) => (
                <li key={dish.name}>
                  <p className="font-bold text-gray-900">{dish.name}</p>
                  <p className="text-gray-500 text-sm">{dish.note}</p>
                </li>
              ))}
            </ul>
            {!outlet.momoOnly && (
              <nav className="flex flex-wrap gap-x-5 gap-y-3 mt-5" aria-label="Browse dishes and prices">
                {dishPages.map(d => <Link key={d.path} className="text-nepal-red font-semibold underline text-sm" to={d.path}>{d.title}</Link>)}
              </nav>
            )}
            <Link to="/menu" className="inline-block mt-6 text-nepal-red font-bold text-sm hover:underline">
              See the full menu with prices →
            </Link>
          </div>

          {/* Good to know */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-5">Good to know</h2>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-bold text-gray-900">Is VDumpling Dynasty {outlet.area} open every day?</dt>
                <dd className="text-gray-600 mt-1">Yes. We are open {OUTLET_HOURS_TEXT}.</dd>
              </div>
              <div>
                <dt className="font-bold text-gray-900">Are there vegetarian options?</dt>
                <dd className="text-gray-600 mt-1">
                  {outlet.momoOnly
                    ? 'Yes. Veg, paneer and aloo Mo:Mo are on the menu.'
                    : 'Yes. Veg and paneer Mo:Mo, veg thukpa, veg noodles, fried rice and starters are on the menu.'}{' '}
                  Our paneer Mo:Mo uses packaged paneer from Omfed or Amul.
                </dd>
              </div>
              <div>
                <dt className="font-bold text-gray-900">Do you serve mayo with Mo:Mo?</dt>
                <dd className="text-gray-600 mt-1">No. Every plate comes with our peanut chutney and red chutney.</dd>
              </div>
              {outlet.loyalty !== false && (
                <div>
                  <dt className="font-bold text-gray-900">Do I earn rewards here?</dt>
                  <dd className="text-gray-600 mt-1">Yes. Give your mobile number at the counter and earn 1 Tangka for every ₹10 you spend. Tell us before billing if you want to redeem.</dd>
                </div>
              )}
              <div>
                <dt className="font-bold text-gray-900">Which areas is this outlet closest to?</dt>
                <dd className="text-gray-600 mt-1">{outlet.nearby.join(', ')}.</dd>
              </div>
            </dl>
          </div>

          {/* Other outlets */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Our other outlets</h2>
            <ul className="grid sm:grid-cols-2 gap-3">
              {others.map((o) => (
                <li key={o.id}>
                  <Link to={getOutletPath(o)} className="block rounded-xl border border-gray-100 px-4 py-3 hover:border-nepal-red transition-colors">
                    <span className="font-bold text-gray-900">{placeLabel(o)}</span>
                    <span className="block text-gray-500 text-xs mt-0.5">{o.shortAddress}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>
    </>
  );
};

export default OutletPage;
