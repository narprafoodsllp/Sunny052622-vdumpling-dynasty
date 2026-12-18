import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ACTIVE_OUTLETS, getOutletPath } from '../data/outlets';

// Shown for any address that is not a real page. The server sends it with a
// 404 status (see public/.htaccess), so search engines do not index it.
const NotFoundPage = () => (
  <>
    <Helmet>
      <title>Page not found | VDumpling Dynasty</title>
      <meta name="description" content="This page does not exist. See the VDumpling Dynasty menu, outlets and contact details." />
      <meta name="robots" content="noindex, follow" />
    </Helmet>

    <div className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="max-w-2xl mx-auto text-center">
        <p className="text-nepal-red font-bold tracking-widest uppercase text-xs mb-3">Error 404</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">Page not found</h1>
        <p className="text-gray-600 mb-8">
          This address does not match a page on our site. The links below will take you to what most people are looking for.
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-10">
          <Link to="/menu" className="rounded-full bg-nepal-red text-white font-bold px-6 py-3">See the menu</Link>
          <Link to="/outlets" className="rounded-full bg-white border border-gray-300 text-gray-900 font-bold px-6 py-3">Find an outlet</Link>
          <Link to="/contact" className="rounded-full bg-white border border-gray-300 text-gray-900 font-bold px-6 py-3">Contact and order</Link>
        </div>

        <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3">Our outlets</h2>
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          {ACTIVE_OUTLETS.map((o) => (
            <li key={o.id}>
              <Link to={getOutletPath(o)} className="text-nepal-red font-semibold hover:underline">{o.area}</Link>
            </li>
          ))}
        </ul>

        <p className="mt-10">
          <Link to="/" className="text-gray-500 text-sm hover:underline">← Back to home</Link>
        </p>
      </div>
    </div>
  </>
);

export default NotFoundPage;
