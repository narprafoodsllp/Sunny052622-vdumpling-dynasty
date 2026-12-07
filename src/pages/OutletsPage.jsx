import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { MapPin, Clock } from 'lucide-react';
import { OUTLETS, OUTLET_HOURS_TEXT, SITE_URL, getMapUrl, getOutletPath } from '../data';

const placeLabel = (outlet) =>
  outlet.city === outlet.area ? outlet.area : `${outlet.area}, ${outlet.city}`;

const OutletsPage = () => {
  const open = OUTLETS.filter((o) => !o.comingSoon);
  const title = 'VDumpling Dynasty Outlets | Mo:Mo in Bhubaneswar, Cuttack & Jatni';
  const description = `Find your nearest VDumpling Dynasty: Kalinganagar, Patia and Saheed Nagar in Bhubaneswar, CDA Sector-9 in Cuttack, and Jatni. Open ${OUTLET_HOURS_TEXT}.`;

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`${SITE_URL}/outlets`} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`${SITE_URL}/outlets`} />
      </Helmet>

      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-3xl mx-auto">

          <div className="mb-8">
            <Link to="/" className="text-nepal-red text-sm font-semibold hover:underline">← Back to Home</Link>
          </div>

          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Our outlets</h1>
          <p className="text-gray-500 mb-3">
            Five kitchens across Bhubaneswar, Cuttack and Jatni. Pick the one nearest you.
          </p>
          <p className="flex items-center gap-2 text-sm text-gray-700 mb-8">
            <Clock className="w-4 h-4 text-nepal-red flex-shrink-0" />
            Open {OUTLET_HOURS_TEXT}
          </p>

          <ul className="space-y-4">
            {open.map((outlet) => (
              <li key={outlet.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4 text-nepal-red" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-gray-900">
                      <Link to={getOutletPath(outlet)} className="hover:text-nepal-red transition-colors">
                        {placeLabel(outlet)}
                      </Link>
                    </h2>
                    <p className="text-gray-500 text-sm mt-0.5">{outlet.shortAddress}</p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-sm font-semibold">
                      <Link to={getOutletPath(outlet)} className="text-nepal-red hover:underline">
                        Outlet details →
                      </Link>
                      <a
                        href={getMapUrl(outlet)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-700 hover:text-nepal-red hover:underline"
                      >
                        Directions
                      </a>
                      <a href={`tel:${outlet.phone}`} className="text-gray-700 hover:text-nepal-red hover:underline">
                        {outlet.phoneDisplay}
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

        </div>
      </div>
    </>
  );
};

export default OutletsPage;
