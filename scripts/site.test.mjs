import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

execFileSync(process.execPath, ['scripts/build.mjs'], {
  env: { ...process.env, REVIEW_NOINDEX: '0' }
});

test('generated pages serve preserved routes, metadata and valid local links', async () => {
  const routes = ['/', '/sell-your-home/', '/properties/', '/contact/', '/get-my-offer/', '/areas-we-serve/', '/texas/', '/alabama/', '/florida/', '/seller-resources/', '/photo-credits/', '/privacy-policy/'];
  for (const route of routes) {
    const html = await readFile('dist' + route + 'index.html', 'utf8');
    assert.equal([...html.matchAll(/<h1(?:\s[^>]+)?>/g)].length, 1);
    assert.ok(html.includes('href="https://homebuyersco.com' + (route === '/contact/' ? '/get-my-offer/' : route) + '"'));
    assert.ok(html.includes('property="og:image" content="https://homebuyersco.com/assets/share-homebuyersco.jpg"'));
    assert.match(html, /rel="icon" href="\/favicon\.ico\?v=[0-9a-f]{10}"/);
    assert.ok(html.includes('tel:+12543421055'));
    assert.ok(html.includes('mailto:info@homebuyersco.com'));
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const { pathname: path, hash } = new URL(url, 'https://homebuyersco.com');
      const fragment = hash.slice(1);
      const target = 'dist' + (path.endsWith('/') ? path + 'index.html' : path);
      assert.ok(statSync(target).isFile(), target);
      if (fragment) assert.ok((await readFile(target, 'utf8')).includes('id="' + fragment + '"'));
    }
  }
  const home = await readFile('dist/index.html', 'utf8');
  const ownerSection = home.match(/<section class="about-chris">[\s\S]*?<\/section>/)?.[0];
  assert.match(ownerSection, /Chris Beckman owns The Home Buyers Company/);
  for (const route of routes) {
    const html = await readFile('dist' + route + 'index.html', 'utf8');
    assert.match(html, /aria-controls="question-panel"[^>]*>.*<\/span><span>Chat<\/span><\/button>/, route);
    assert.match(html, /data-chat-form="follow-up"/, route);
    assert.doesNotMatch(html, /question-header|data-topic=/, route);
    const publicCopy = html
      .replace(/<aside class="question-widget"[\s\S]*?<\/aside>/, '')
      .replace(/<h2>Questions for Chris<\/h2>\s*<p>[^<]*<\/p>/, '')
      .replace(route === '/' ? ownerSection : '', '')
      .replace(/\bclass="[^"]*"/g, '');
    assert.doesNotMatch(publicCopy, /\b(?:Chris|Beckman)\b/i, route);
  }
  assert.ok(home.includes('Get a cash offer'));
  assert.ok(home.includes('>Get an offer '));
  assert.match(home, /Get a cash offer <svg class="action-arrow"/);
  assert.ok(home.includes('data-src="/assets/neighborhood-loop.mp4"'));
  assert.match(home, /class="purchase-collage"/);
  assert.match(home, /href="\/properties\/">Explore the property gallery/);
  assert.doesNotMatch(home, /class="brand-mark"/);
  assert.ok(home.includes('id="conditions-title"'));
  assert.ok(!home.includes('<figcaption>'));
  assert.ok(!home.includes('Pause background video'));
  assert.ok(home.includes('Not ready to sell yet?'));
  const guide = await readFile('dist/seller-resources/index.html', 'utf8');
  assert.match(guide, /id="resource-signup"/);
  for (const page of [home, guide]) {
    assert.doesNotMatch(page, /Read the guide online|id="(?:get-ready|property-details|compare-offers)"/);
  }
  const showcase = await readFile('dist/properties/index.html', 'utf8');
  assert.match(showcase, /aria-controls="purchases" aria-label="Next properties"/);
  const inventory = JSON.parse(await readFile('content/properties.json', 'utf8'));
  assert.equal([...showcase.matchAll(/class="property-card"/g)].length, 7);
  for (const property of inventory) {
    assert.ok(showcase.includes(property.image));
    assert.match(property.imageSource, /^https:\/\/homebuyersco\.com\/wp-content\/uploads\//);
  }
  assert.doesNotMatch(showcase, /sample listings|listing-cottage/);
  assert.ok((await readFile('dist/sitemap.xml', 'utf8')).includes('/properties/'));
  const credits = await readFile('dist/photo-credits/index.html', 'utf8');
  assert.match(credits, /Purchase gallery photography courtesy of Home Buyers CO/);
  assert.doesNotMatch(credits, /Curtis Adams/);
  assert.ok(credits.includes('Some Houses We Have Bought'));
});

test('review builds add search indexing directives', async () => {
  execFileSync(process.execPath, ['scripts/build.mjs'], {
    env: { ...process.env, REVIEW_NOINDEX: '1', REVIEW_DIRECT_UPLOAD: '1', REVIEW_SITE_URL: 'https://homebuyersco-review.pages.dev' }
  });
  try {
    assert.match(await readFile('dist/index.html', 'utf8'), /name="robots" content="noindex, nofollow"/);
    assert.match(await readFile('dist/index.html', 'utf8'), /property="og:image" content="https:\/\/homebuyersco-review\.pages\.dev\/assets\/share-homebuyersco\.jpg"/);
    assert.match(await readFile('dist/_headers', 'utf8'), /X-Robots-Tag: noindex, nofollow/);
    const worker = await readFile('dist/_worker.js', 'utf8');
    assert.match(worker, /await env\.ASSETS\.fetch\(request\)/);
    assert.match(worker, /downloadGuide\(\{ request, env \}, guidePdf\)/);
    assert.match(worker, /url\.pathname === '\/api\/website-questions'/);
  } finally {
    execFileSync(process.execPath, ['scripts/build.mjs'], {
      env: { ...process.env, REVIEW_NOINDEX: '0' }
    });
  }
});

test('inquiry creates an encoded email draft without sending or clearing fields', async () => {
  const source = await readFile('public/assets/site.js', 'utf8');
  const status = {};
  const values = new Map([
    ['name', '   '], ['address', '12 Oak & Pine Road'], ['phone', ''],
    ['type', 'Vacant land'], ['details', 'Hope to sell this spring.']
  ]);
  const window = { location: {} };
  const form = {
    hidden: true, addEventListener(_event, callback) { this.submit = callback; },
    querySelector() { return status; },
    elements: { namedItem() { return { focus() {} }; } }
  };
  const email = { getAttribute: () => 'mailto:info@homebuyersco.com' };
  runInNewContext(source, {
    window, document: { querySelector: (selector) => ({
      '#property-email': form, '#direct-email': email
    })[selector] ?? null },
    FormData: function () { return values; }
  });
  assert.equal(form.hidden, false);
  form.submit({ preventDefault() {} });
  assert.equal(window.location.href, undefined);
  values.set('name', 'Taylor Example');
  let prevented = false;
  form.submit({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  const draft = new URL(window.location.href);
  assert.equal(draft.protocol, 'mailto:');
  assert.equal(draft.pathname, 'info@homebuyersco.com');
  assert.match(draft.searchParams.get('body'), /^Hi Home Buyers CO team,/);
  assert.match(draft.searchParams.get('body'), /12 Oak & Pine Road/);
  assert.equal(values.get('name'), 'Taylor Example');
  assert.match(status.textContent, /Review and send/);
});
