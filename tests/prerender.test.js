import { menuPages, dishPages, includesDish } from '../src/data/menuPages.js';
// Checks the built site (run `npm run build` first): every public page must
// exist as its own HTML file with its own title, description, canonical link
// and readable text, without relying on JavaScript.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUTLETS, getMapUrl } from '../src/data/outlets.js';
import { blogPosts } from '../src/data/blogPosts.js';
import { MENU_ITEMS, MENU_CATEGORIES } from '../src/data/menuData.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const SITE = 'https://narprafoods.com';
const page = (route) => readFileSync(join(dist, route === '/' ? 'index.html' : `${route.slice(1)}.html`), 'utf8');
const count = (html, re) => (html.match(re) || []).length;
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');

const routes = [
  '/', '/menu', ...menuPages.map(page => page.path), ...dishPages.map(page => page.path), '/contact', '/outlets', '/blog', '/terms', '/privacy', '/refund', '/shipping',
  ...OUTLETS.filter((o) => !o.comingSoon).map((o) => `/outlets/${o.id}`),
  ...blogPosts.map((p) => `/blog/${p.slug}`),
];

test('the build exists', () => {
  assert.ok(existsSync(join(dist, 'index.html')), 'run `npm run build` before `npm test`');
});

for (const route of routes) {
  test(`${route} is a complete page in raw HTML`, () => {
    const html = page(route);
    assert.equal(count(html, /<title[\s>]/g), 1, 'exactly one title');
    assert.equal(count(html, /<meta[^>]+name="description"/g), 1, 'exactly one description');
    assert.equal(count(html, /<link[^>]+rel="canonical"/g), 1, 'exactly one canonical');
    assert.equal(count(html, /<meta[^>]+property="og:url"/g), 1, 'exactly one og:url');
    const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/)[1];
    assert.equal(canonical, `${SITE}${route}`);
    const ogUrl = html.match(/<meta[^>]+property="og:url"[^>]+content="([^"]+)"/)[1];
    assert.equal(ogUrl.replace(/\/$/, ''), `${SITE}${route}`.replace(/\/$/, ''));
    assert.ok(count(html, /<h1[\s>]/g) >= 1, 'has a main heading');
    assert.ok(text(html.split('<div id="root">')[1]).trim().length > 300, 'has readable text');
    assert.ok(!/noindex/.test(html), 'is indexable');
    assert.match(html, /<script type="module"[^>]+src="\/assets\//, 'still loads the app');
  });
}

test('titles are unique across pages', () => {
  const titles = routes.map((r) => page(r).match(/<title[^>]*>([\s\S]*?)<\/title>/)[1]);
  assert.equal(new Set(titles).size, titles.length);
});

test('/menu lists every dish and every category in raw HTML', () => {
  const body = text(page('/menu')).replace(/Mo:Mo/g, 'Momo').toLowerCase();
  const missing = MENU_ITEMS.filter((i) => !body.includes(i.name.replace(/momos?/gi, 'Momo').toLowerCase()));
  assert.deepEqual(missing.map((i) => i.name), []);
  assert.ok(MENU_CATEGORIES.length >= 10);
  assert.ok(body.includes('garlic noodles'));
});

test('each outlet page carries its own address, phone and structured data', () => {
  for (const outlet of OUTLETS.filter((o) => !o.comingSoon)) {
    const html = page(`/outlets/${outlet.id}`);
    const body = text(html);
    assert.ok(body.includes(outlet.streetAddress), `${outlet.id} street address`);
    assert.ok(body.includes(outlet.postalCode), `${outlet.id} postcode`);
    assert.ok(html.includes(outlet.phone) || body.includes(outlet.phoneDisplay), `${outlet.id} phone`);
    const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(blocks.some((b) => b['@id'] && String(b['@id']).includes(outlet.id)), `${outlet.id} structured data`);
  }
  assert.ok(text(page('/outlets/jatni')).includes('Kolkata Sweet Lane'));
});

test('the app shell for app-only pages is not indexable and is empty', () => {
  const shell = readFileSync(join(dist, 'shell.html'), 'utf8');
  assert.match(shell, /name="robots" content="noindex, nofollow"/);
  assert.match(shell, /<div id="root"><\/div>/);
});

test('the not-found page is built, not indexable, and links back into the site', () => {
  const html = readFileSync(join(dist, '404.html'), 'utf8');
  assert.match(html, /<title[^>]*>Page not found/);
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.equal(count(html, /<link[^>]+rel="canonical"/g), 0, 'no canonical on a missing page');
  assert.equal(count(html, /<meta[^>]+property="og:url"/g), 0);
  for (const href of ['/menu', '/outlets', '/contact']) assert.ok(html.includes(`href="${href}"`), href);
});

test('category pages cover the POS menu, are linked and contain the correct number of dishes', () => {
  assert.deepEqual(menuPages.map(p => p.category).sort(), [...MENU_CATEGORIES].sort());
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  for (const { category, path } of menuPages) {
    const items = MENU_ITEMS.filter(item => item.category === category);
    assert.ok(items.length && page('/menu').includes(`href="${path}"`), path);
    assert.ok(sitemap.includes(`<loc>${SITE}${path}</loc>`), path);
    for (const item of items) assert.ok(page(path).replaceAll('<!-- -->', '').includes('₹' + item.price), item.name);
    assert.equal(count(page(path), /<article\b/g), items.length, path);
  }
});

test('dish collections match the menu, sitemap, category and outlet links', () => {
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  for (const dish of dishPages) {
    const items = MENU_ITEMS.filter(item => includesDish(dish, item));
    const html = page(dish.path);
    assert.ok(items.length > 0);
    assert.equal(count(html, /<article\b/g), items.length);
    for (const item of items) assert.ok(html.includes(item.name), item.name);
    const link = 'href="' + dish.path + '"';
    assert.ok(page(menuPages.find(m => m.category === dish.category).path).includes(link));
    assert.ok(sitemap.includes('<loc>' + SITE + dish.path + '</loc>'));
    for (const outlet of OUTLETS.filter(o => !o.comingSoon && !o.momoOnly)) {
      assert.ok(page('/outlets/' + outlet.id).includes(link));
    }
  }
});

test('two outlet pages pilot broader dish discovery without changing the other three titles', () => {
  const pilotExpect = {
    saheednagar: ['Momos, Noodles & Rice in Saheed Nagar', 'Momos, noodles & fried rice in Saheed Nagar'],
    jatni: ['Momos, Thukpa & Noodles in Jatni', 'Momos, thukpa & noodles in Jatni'],
  };
  for (const outlet of OUTLETS.filter(o => !o.comingSoon)) {
    const html = page('/outlets/' + outlet.id);
    const title = text(html.match(/<title[^>]*>[\s\S]*?<\/title>/)[0]).trim();
    const h1 = text(html.match(/<h1[\s\S]*?<\/h1>/)[0]).trim();
    if (pilotExpect[outlet.id]) {
      const [expectedTitle, expectedHeading] = pilotExpect[outlet.id];
      assert.ok(title.startsWith(expectedTitle), title);
      assert.ok(h1.startsWith(expectedHeading), h1);
      for (const href of ['/menu/mains', '/menu/starters', '/menu/combos', '/menu/tibetan-delights']) {
        assert.ok(html.includes(`href="${href}"`), outlet.id + ' ' + href);
      }
    } else {
      assert.ok(title.startsWith('Mo:Mo in '), title);
      assert.ok(h1.startsWith('Mo:Mo in '), h1);
    }
  }
});

test('all five outlets use matched Google Maps listing links', () => {
  const expected = {
  "patia": "ChIJ088Mi3cJGToRg22w732OcCE",
  "kalinganagar": "ChIJm1hReQWpGToRwIgwbymhK8M",
  "saheednagar": "ChIJPSQXNnwJGToR88rJuFLJ3Rs",
  "cuttack": "ChIJSxgEHvQRGToRC0aXgJAKVkg"
};
  for (const outlet of OUTLETS.filter(o => !o.comingSoon)) {
    const url = new URL(getMapUrl(outlet));
    assert.equal(url.hostname, 'www.google.com');
    if (outlet.id === 'jatni') {
      assert.equal(getMapUrl(outlet), 'https://www.google.com/maps/place/VDumpling+Dynasty/data=!4m2!3m1!1s0x3a19af8eeb2d3941:0x6087af563ec97536');
      assert.ok(page('/outlets/jatni').includes(getMapUrl(outlet)));
      continue;
    }
    assert.equal(url.searchParams.get('api'), '1');
    assert.ok(url.searchParams.get('query').includes('VDumpling Dynasty'));
    const id = expected[outlet.id];
    assert.equal(url.searchParams.get('query_place_id'), id ?? null);
    assert.ok(page('/outlets/' + outlet.id).includes(getMapUrl(outlet).replaceAll('&', '&amp;')));
  }
});

test('dish collection titles support local searches and the full menu links directly to them', () => {
  for (const dish of dishPages) {
    const html = page(dish.path);
    const title = text(html.match(/<title[^>]*>[\s\S]*?<\/title>/)[0]).trim();
    assert.equal(title, `${dish.title} in Bhubaneswar, Cuttack & Jatni | VDumpling Dynasty`);
    assert.ok(page('/menu').includes(`href="${dish.path}"`), dish.path);
  }
});

test('every menu collection has an accessible outlet chooser with current location links', () => {
  for (const collection of [...menuPages, ...dishPages]) {
    const html = page(collection.path);
    const section = html.match(/<section[^>]*aria-labelledby="menu-outlets-heading"[^>]*>[\s\S]*?<\/section>/);
    assert.ok(section, collection.path);
    assert.match(text(section[0]), /standard menu is served at all five/);
    for (const outlet of OUTLETS.filter(o => !o.comingSoon)) {
      assert.ok(section[0].includes(`href="/outlets/${outlet.id}"`), outlet.id);
      assert.ok(text(section[0]).includes(outlet.shortAddress), outlet.shortAddress);
    }
  }
});
