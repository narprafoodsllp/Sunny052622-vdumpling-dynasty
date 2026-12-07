import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { OUTLETS, getMapUrl, getOutletPath } from '../data';

const ContactPage = () => (
  <>
    <Helmet>
      <title>Contact &amp; Order | VDumpling Dynasty</title>
      <meta name="description" content="Order from VDumpling Dynasty — call us, visit your nearest outlet, or place a dine-in order. Outlets in Bhubaneswar, Cuttack and Jatni." />
      <link rel="canonical" href="https://narprafoods.com/contact" />
    </Helmet>

    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">

        <div className="mb-8">
          <Link to="/" className="text-nepal-red text-sm font-semibold hover:underline">← Back to Home</Link>
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Contact &amp; Order</h1>
        <p className="text-gray-500 mb-8">Ready to order? Call us or walk into your nearest outlet. We're open every day.</p>

        {/* How to Order */}
        <div className="bg-nepal-red rounded-2xl p-6 sm:p-8 mb-6 text-white">
          <h2 className="text-xl font-bold mb-4">How to Order</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold text-sm">1</div>
              <p>Browse our <Link to="/menu" className="underline font-semibold">full menu</Link> to pick your favourites</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold text-sm">2</div>
              <p>Call <a href="tel:+919040018192" className="underline font-semibold">+91 9040018192</a> or walk into your nearest outlet</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold text-sm">3</div>
              <p>Enjoy your Mo:Mo, steamed to order!</p>
            </div>
          </div>
        </div>

        {/* General Contact */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-5">General Enquiries</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                <Phone className="w-4 h-4 text-nepal-red" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Phone</p>
                <a href="tel:+919040018192" className="text-gray-900 font-semibold hover:text-nepal-red transition-colors">+91 9040018192</a>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4 text-nepal-red" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Email</p>
                <a href="mailto:ceo@narprafoods.com" className="text-gray-900 font-semibold hover:text-nepal-red transition-colors">ceo@narprafoods.com</a>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                <Clock className="w-4 h-4 text-nepal-red" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Hours</p>
                <p className="text-gray-900 font-semibold">12:00 PM – 2:30 PM and 4:30 PM – 11:00 PM, All Days</p>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-xs text-gray-400 uppercase font-semibold tracking-wide mb-1">Legal Entity</p>
            <p className="text-gray-600 text-sm">Narprabha Foods LLP</p>
            <p className="text-gray-500 text-xs mt-1">GSTIN: 21AAXFN0327N1ZZ</p>
            <p className="text-gray-500 text-xs">FSSAI: 12025033000662</p>
          </div>
        </div>

        {/* Outlet Locations */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-5">Our Outlets</h2>
          <div className="space-y-5">
            {OUTLETS.map((outlet) => (
              <div key={outlet.id} className={`flex items-start gap-3 ${outlet.comingSoon ? 'opacity-70' : ''}`}>
                <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${outlet.comingSoon ? 'bg-gray-100' : 'bg-red-50'}`}>
                  <MapPin className={`w-4 h-4 ${outlet.comingSoon ? 'text-gray-400' : 'text-nepal-red'}`} />
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {outlet.name}
                    {outlet.comingSoon && (
                      <span className="ml-2 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold tracking-widest uppercase px-2.5 py-0.5 align-middle">
                        Opening Soon
                      </span>
                    )}
                  </p>
                  <p className="text-gray-500 text-sm mt-0.5">{outlet.shortAddress}</p>
                  {!outlet.comingSoon && (
                    <Link to={getOutletPath(outlet)} className="text-nepal-red text-xs font-semibold hover:underline mt-1 mr-4 inline-block">
                      Outlet details →
                    </Link>
                  )}
                  {!outlet.comingSoon && (
                    <a
                      href={getMapUrl(outlet)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-nepal-red text-xs font-semibold hover:underline mt-1 inline-block"
                    >
                      View on Google Maps →
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  </>
);

export default ContactPage;
