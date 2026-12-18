// Checks the structured data and brand facts in the built site
// (run `npm run build` first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUTLETS, getMapUrl } from '../src/data/outlets.js';
import { ORGANIZATION_ID, SOCIAL_LINKS } from '../src/data/brand.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const htmlFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return ['assets', 'images', 'videos'].includes(name) ? [] : htmlFiles(full);
    return name.endsWith('.html') && !name.startsWith('google') ? [full] : [];
  });
const blocks = (html) =>
  [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const ofType = (html, type) => blocks(html).filter((b) => b['@type'] === type);
const open = OUTLETS.filter((o) => !o.comingSoon);
const SAHEED_NAGAR = '109, Station Road, Saheed Nagar';

test('every page describes the brand once, as an Organization', () => {
  const files = htmlFiles(dist);
  assert.ok(files.length >= 24);
  for (const file of files) {
    const orgs = ofType(readFileSync(file, 'utf8'), 'Organization');
    assert.equal(orgs.length, 1, file);
    assert.equal(orgs[0]['@id'], ORGANIZATION_ID);
    assert.equal(orgs[0].address, undefined, 'the brand block carries no outlet address');
  }
});

test('official profile links are real profiles, never a generic home page', () => {
  const org = ofType(readFileSync(join(dist, 'index.html'), 'utf8'), 'Organization')[0];
  const confirmed = Object.values(SOCIAL_LINKS).filter(Boolean);
  assert.deepEqual(org.sameAs, confirmed);
  for (const url of org.sameAs) assert.match(url, /^https:\/\/[^/]+\/[^/]+/, `${url} must point to a profile`);
  for (const file of htmlFiles(dist)) {
    const html = readFileSync(file, 'utf8');
    assert.ok(!/href="https?:\/\/(www\.)?facebook\.com\/?"/.test(html), `${file} links to the Facebook home page`);
  }
});

test('there are exactly five Restaurant entities, one per outlet page, one address each', () => {
  const seen = [];
  for (const file of htmlFiles(dist)) {
    for (const r of ofType(readFileSync(file, 'utf8'), 'Restaurant')) seen.push({ file, r });
  }
  assert.equal(seen.length, open.length);
  assert.equal(open.length, 5);
  for (const outlet of open) {
    const html = readFileSync(join(dist, 'outlets', `${outlet.id}.html`), 'utf8');
    const [r] = ofType(html, 'Restaurant');
    assert.ok(r, outlet.id);
    assert.equal(r['@id'], `https://narprafoods.com/outlets/${outlet.id}#restaurant`);
    assert.equal(Array.isArray(r.address), false);
    assert.equal(r.address.streetAddress, outlet.streetAddress);
    assert.equal(r.address.postalCode, outlet.postalCode);
    assert.equal(r.address.addressLocality, outlet.city);
    assert.equal(r.telephone, outlet.phone);
    assert.deepEqual(r.parentOrganization, { '@id': ORGANIZATION_ID });
    assert.equal(r.hasMap, getMapUrl(outlet));
    assert.equal(r.openingHoursSpecification.length, 2);
  }
});

test('Jatni is described like every other outlet', () => {
  const [r] = ofType(readFileSync(join(dist, 'outlets', 'jatni.html'), 'utf8'), 'Restaurant');
  assert.equal(r.address.addressLocality, 'Jatni');
  assert.equal(r.address.postalCode, '752050');
});

test('Saheed Nagar uses the verified address everywhere', () => {
  const outlet = OUTLETS.find((o) => o.id === 'saheednagar');
  assert.equal(outlet.streetAddress, SAHEED_NAGAR);
  assert.equal(outlet.postalCode, '751007');
  assert.ok(outlet.address.includes(`${SAHEED_NAGAR}, Bhubaneswar, Odisha`));
  for (const file of htmlFiles(dist)) {
    const html = readFileSync(file, 'utf8');
    assert.ok(!html.includes('Near Water Tank, Saheed Nagar'), `${file} still has the old address`);
  }
  const page = readFileSync(join(dist, 'outlets', 'saheednagar.html'), 'utf8');
  assert.ok(page.replace(/<[^>]+>/g, '').includes(SAHEED_NAGAR));
});

test('a verified Google Maps link replaces the search link when one is set', () => {
  const sample = { ...open[0], mapsUrl: 'https://maps.app.goo.gl/example' };
  assert.equal(getMapUrl(sample), 'https://maps.app.goo.gl/example');
  assert.match(getMapUrl(open[0]), /^https:\/\/www\.google\.com\/maps\/search\//);
});
