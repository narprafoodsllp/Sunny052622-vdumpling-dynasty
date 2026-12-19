import { allMenuPages } from './data/menuPages.js';
// Build-time entry: renders one URL of the site to HTML so each page can be
// shipped as a ready-made file. Used only by scripts/prerender.mjs.
import { Buffer } from 'node:buffer';
import ReactDOMStatic from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AppContent } from './App.jsx';
import { OUTLETS } from './data/outlets.js';
import { blogPosts } from './data/blogPosts.js';

export const SITE_URL = 'https://narprafoods.com';

/** Every public page that should exist as its own HTML file. */
export function publicRoutes() {
  return [
    '/',
    '/menu', ...allMenuPages.map(page => page.path),
    '/contact',
    '/outlets',
    ...OUTLETS.filter((o) => !o.comingSoon).map((o) => `/outlets/${o.id}`),
    '/blog',
    ...blogPosts.map((p) => `/blog/${p.slug}`),
    '/terms',
    '/privacy',
    '/refund',
    '/shipping',
  ];
}

export async function render(url) {
  const helmetContext = {};
  // Waits for every lazily loaded page to finish, so the HTML is complete.
  const { prelude } = await ReactDOMStatic.prerenderToNodeStream(
    <HelmetProvider context={helmetContext}>
      <StaticRouter location={url}>
        <AppContent />
      </StaticRouter>
    </HelmetProvider>
  );
  const chunks = [];
  for await (const chunk of prelude) chunks.push(chunk);
  const html = Buffer.concat(chunks).toString('utf8');
  return { html, helmet: helmetContext.helmet };
}
