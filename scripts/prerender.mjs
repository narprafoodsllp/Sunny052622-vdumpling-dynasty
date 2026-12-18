// Runs after `vite build`. Renders every public page to its own HTML file in
// dist/, so the title, description, canonical link and page text are in the
// raw HTML that crawlers and AI assistants read (they often do not run
// JavaScript). The browser still loads the app on top and takes over.
//
//   /              -> dist/index.html
//   /menu          -> dist/menu.html
//   /outlets/jatni -> dist/outlets/jatni.html
//   dist/shell.html = the empty app shell, for pages that are app-only
//   dist/404.html   = the not-found page, sent with a 404 status
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const ssrOut = join(root, '.ssr');

/** Tags in the template that a page's own head tags replace. */
const REPLACEABLE = [
  [/<title>[\s\S]*?<\/title>\s*/i, (h) => h.includes('<title')],
  [/<meta name="description"[^>]*>\s*/i, (h) => /name="description"/.test(h)],
  [/<meta name="keywords"[^>]*>\s*/i, (h) => /name="keywords"/.test(h)],
  [/<meta name="robots"[^>]*>\s*/i, (h) => /name="robots"/.test(h)],
  [/<meta property="og:type"[^>]*>\s*/i, (h) => /property="og:type"/.test(h)],
  [/<meta property="og:title"[^>]*>\s*/i, (h) => /property="og:title"/.test(h)],
  [/<meta property="og:description"[^>]*>\s*/i, (h) => /property="og:description"/.test(h)],
  [/<meta property="og:image"[^>]*>\s*/i, (h) => /property="og:image"/.test(h)],
  [/<meta property="og:url"[^>]*>\s*/i, () => true],
  [/<meta name="twitter:card"[^>]*>\s*/i, (h) => /name="twitter:card"/.test(h)],
  [/<meta name="twitter:title"[^>]*>\s*/i, (h) => /name="twitter:title"/.test(h)],
  [/<meta name="twitter:description"[^>]*>\s*/i, (h) => /name="twitter:description"/.test(h)],
  [/<meta name="twitter:image"[^>]*>\s*/i, (h) => /name="twitter:image"/.test(h)],
];

export function buildPage(template, { html, helmet }, pageUrl) {
  let head = [helmet?.title, helmet?.meta, helmet?.link, helmet?.script]
    .map((part) => (part ? part.toString() : ''))
    .filter(Boolean)
    .join('\n    ');
  if (pageUrl && !/property="og:url"/.test(head)) {
    head += `\n    <meta property="og:url" content="${pageUrl}" />`;
  }
  let page = template;
  for (const [pattern, applies] of REPLACEABLE) {
    if (applies(head)) page = page.replace(pattern, '');
  }
  page = page.replace('</head>', `    ${head}\n  </head>`);
  if (!page.includes('<div id="root"></div>')) throw new Error('Template has no empty #root');
  return page.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
}

const fileFor = (route) => (route === '/' ? 'index.html' : `${route.slice(1)}.html`);

async function main() {
  await build({
    root,
    configFile: false, // the site's own config splits vendor chunks, which a server build cannot do
    plugins: [react()],
    logLevel: 'warn',
    ssr: { noExternal: ['react-helmet-async'] },
    build: { ssr: 'src/entry-server.jsx', outDir: ssrOut, emptyOutDir: true },
  });
  const { render, publicRoutes, SITE_URL } = await import(pathToFileURL(join(ssrOut, 'entry-server.js')).href);

  const template = await readFile(join(dist, 'index.html'), 'utf8');

  // The empty shell, for app-only pages. Never indexed.
  const shell = template.replace(
    /<meta name="robots"[^>]*>/i,
    '<meta name="robots" content="noindex, nofollow" />'
  );
  await writeFile(join(dist, 'shell.html'), shell);

  const routes = publicRoutes();
  for (const route of routes) {
    const result = await render(route);
    if (!result.html || result.html.length < 500) throw new Error(`Nothing rendered for ${route}`);
    if (!result.helmet?.title?.toString().includes('<title')) throw new Error(`No title for ${route}`);
    const page = buildPage(template, result, `${SITE_URL}${route === '/' ? '/' : route}`);
    const out = join(dist, fileFor(route));
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, page);
  }
  // The not-found page: any address that is not a real page renders it.
  // The server sends this file with a 404 status.
  const missing = await render('/this-page-does-not-exist');
  if (!missing.html.includes('Page not found')) throw new Error('Not-found page did not render');
  await writeFile(join(dist, '404.html'), buildPage(template, missing, null));

  await rm(ssrOut, { recursive: true, force: true });
  console.log(`Pre-rendered ${routes.length} pages`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
