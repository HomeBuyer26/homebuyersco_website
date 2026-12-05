import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const business = 'Home Buyers CO';
const origin = 'https://homebuyersco.com';
const phone = '855-936-0175';
const call = 'tel:+18559360175';
const email = 'info@homebuyersco.com';
const mail = 'mailto:' + email;
const properties = JSON.parse(await readFile('content/properties.json', 'utf8'));
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const brand = `<a class="brand" href="/" aria-label="${business} home"><span class="brand-mark" aria-hidden="true"><i></i></span><span>HOME BUYERS<span class="brand-co"> CO.</span></span></a>`;
const arrow = '<span aria-hidden="true">↗</span>';
const button = (href, label, kind = '') => `<a class="button ${kind}" href="${href}">${label} ${arrow}</a>`;

const pages = {
  '/': {
    title: 'Sell Your Property As-Is for Cash | Home Buyers CO',
    description: 'Explore a direct cash sale for your house, rental property or land. Tell Chris about your property and discuss an offer and a closing date.',
    body: `
      <section class="hero shell">
        <div class="hero-copy">
          <p class="eyebrow">A direct cash sale</p>
          <h1>A simpler way to <em>sell your property.</em></h1>
          <p class="lede">Tell Chris about your house, rental or land. We’ll look at it as-is and talk through what a cash sale could look like for you.</p>
          <div class="actions">${button('/contact/', 'Request a cash offer')}<a class="quiet-link" href="${call}">Call ${phone}</a></div>
        </div>
        <figure class="hero-photo">
          <img src="/assets/bungalow.jpg" width="1120" height="746" alt="Illustration of a blue bungalow with a front porch at dusk" fetchpriority="high">
          <figcaption>AI-generated illustration</figcaption>
        </figure>
      </section>
      <div class="benefits">
        <ul class="shell"><li>Sell as-is</li><li>Review your offer with no obligation</li><li>Agree on a closing date</li></ul>
      </div>
      <section class="section shell" id="how-it-works">
        <div class="section-heading"><p class="eyebrow">How it works</p><h2>Three steps to a cash sale.</h2></div>
        ${steps()}
        <a class="text-link" href="/sell-your-home/">Explore the selling process ${arrow}</a>
      </section>
      <section class="section types" id="property-types">
        <div class="shell"><div class="section-heading"><p class="eyebrow">What we buy</p><h2>Houses, rentals and land.</h2></div>
          ${typeCards()}
        </div>
      </section>
      <section class="section shell intro">
        <div><p class="eyebrow">Home Buyers CO</p><h2>Meet Chris.</h2></div>
        <div><p class="lede">Chris is the person behind Home Buyers CO. Tell him what you own and what’s driving your timeline. He’ll review the property and explain the next steps if a cash sale is a fit.</p><a class="text-link" href="/properties/">Explore the property showcase ${arrow}</a></div>
      </section>
      ${contactBand()}
    `
  },
  '/sell-your-home/': {
    title: 'How to Sell Your House for Cash | Home Buyers CO',
    description: 'Learn how a direct cash sale works, from sharing property details to reviewing an offer and choosing a closing date.',
    body: `
      ${pageIntro('For property owners', 'Sell your home for cash.', 'A direct sale starts with a conversation about your property, its condition and when you’d like to sell.')}
      <section class="section shell" id="how-it-works"><div class="section-heading"><h2>From the first call to closing.</h2></div>${steps()}</section>
      <section class="section types"><div class="shell"><div class="section-heading"><h2>What you can ask us about.</h2></div>${typeCards()}</div></section>
      <section class="section shell faq"><div class="section-heading"><p class="eyebrow">Common questions</p><h2>Before you get started.</h2></div>
        <div>
          <details><summary>Do I need to fix up my house first?</summary><p>You can tell us about the property in its current condition. Chris considers its condition when reviewing a possible as-is offer.</p></details>
          <details><summary>Can I ask about an inherited property or a rental?</summary><p>Yes. Include any information that affects the sale, such as tenants or shared ownership, so Chris can discuss what might be possible.</p></details>
          <details><summary>How is the purchase price determined?</summary><p>Chris reviews the property details, its condition and comparable sales. If he makes an offer, you can review the price and terms before deciding.</p></details>
          <details><summary>What happens if I accept an offer?</summary><p>You review and sign a purchase agreement, then work with the buyer and title company on the closing date and paperwork.</p></details>
        </div>
      </section>
      ${contactBand()}
    `
  },
  '/properties/': {
    title: 'Property Showcase | Home Buyers CO',
    description: 'Explore the Home Buyers CO property showcase and learn about the types of properties Chris considers.',
    robots: properties.length ? '' : 'noindex,follow',
    body: `
      ${pageIntro('Property showcase', 'Properties Chris has bought.', 'See the kinds of properties Home Buyers CO considers, from single-family homes to rentals and vacant land.')}
      <section class="section shell" aria-label="Past purchases">
        ${properties.length ? `<div class="property-grid">${properties.map(propertyCard).join('')}</div>` : `
        <div class="empty-showcase"><h2>Purchase stories are coming.</h2><p>Check back for photos and details of past purchases.</p><a class="text-link" href="/#property-types">See what we buy ${arrow}</a></div>`}
      </section>
      ${contactBand()}
    `
  },
  '/contact/': {
    title: 'Request a Cash Offer | Contact Home Buyers CO',
    description: 'Contact Chris at Home Buyers CO to discuss a cash offer for your house, rental property or land.',
    body: `
      <section class="section shell contact-layout">
        <div class="contact-copy"><p class="eyebrow">Request a cash offer</p><h1>Tell Chris about your property.</h1><p class="lede">Share where it is, what condition it’s in and when you’re hoping to sell.</p>
          <div class="direct"><a href="${call}">${phone}</a><a href="${mail}">${email}</a></div>
        </div>
        <div class="form-card">
          <h2>Prepare an email</h2><p id="email-help">This form opens a draft in your email app. Review and send it there.</p>
          <form id="property-email" aria-describedby="email-help" hidden>
            <div class="fields">
              <label>Your name<input name="name" autocomplete="name" maxlength="100" required></label>
              <label>Callback number <span>(optional)</span><input type="tel" name="phone" autocomplete="tel" maxlength="40"></label>
              <label class="field-wide">Property address<input name="address" maxlength="180" required></label>
              <label class="field-wide">Property type<select name="type" required><option value="">Select a property type</option><option>Single-family house</option><option>Condo or townhouse</option><option>Rental or multi-unit property</option><option>Vacant land</option><option>Other</option></select></label>
              <label class="field-wide">Condition and timeline <span>(optional)</span><textarea name="details" rows="3" maxlength="500"></textarea></label>
            </div>
            <button class="button" type="submit">Open email draft ${arrow}</button>
            <p class="form-status" role="status"></p>
          </form>
          <a id="direct-email" class="text-link" href="${mail}">Email Home Buyers CO ${arrow}</a>
        </div>
      </section>
    `
  }
};

function steps() {
  return `<ol class="steps">
    <li><span aria-hidden="true">01</span><h3>Tell us about the property</h3><p>Share the address, its condition and the timeframe you have in mind.</p></li>
    <li><span aria-hidden="true">02</span><h3>Review a cash offer</h3><p>Chris looks at the details and may arrange a walkthrough. If it’s a fit, review the offer and decide at your own pace.</p></li>
    <li><span aria-hidden="true">03</span><h3>Agree on a closing date</h3><p>If you accept, agree on a date that works for you and coordinate the paperwork with the title company.</p></li>
  </ol>`;
}

function typeCards() {
  return `<ul class="type-grid">
    <li><h3>Houses &amp; condos</h3><p>Single-family homes, townhomes and condos, including inherited homes and properties that need repairs.</p></li>
    <li><h3>Rentals &amp; multi-unit</h3><p>Vacant or tenant-occupied properties you’re ready to sell.</p></li>
    <li><h3>Vacant land</h3><p>Lots and parcels. Share the location and any information you have about the land.</p></li>
  </ul>`;
}

function pageIntro(topic, heading, copy) {
  return `<section class="page-intro"><div class="shell"><p class="eyebrow">${topic}</p><h1>${heading}</h1><p class="lede">${copy}</p></div></section>`;
}

function contactBand() {
  return `<section class="contact-band"><div class="shell"><div><h2>Let’s talk about your property.</h2><p>Share a few details to get the conversation started.</p></div>${button('/contact/', 'Request a cash offer', 'light')}</div></section>`;
}

function propertyCard(property) {
  const { title, location, description, image, alt, source, verification } = property;
  if (![title, location, description, alt, verification].every((v) => typeof v === 'string' && v.trim())
      || !/^\/assets\/[a-z0-9-]+\.(jpg|webp|png)$/.test(image)
      || typeof source !== 'string' || !source.trim()) {
    throw new Error('Each showcase entry requires photo provenance, purchase verification and accessible copy.');
  }
  return `<article class="property-card"><img src="${escape(image)}" alt="${escape(alt)}" loading="lazy"><div><p class="eyebrow">${escape(location)}</p><h3>${escape(title)}</h3><p>${escape(description)}</p></div></article>`;
}

function layout(path, page) {
  const nav = [['/sell-your-home/', 'How it works'], ['/#property-types', 'What we buy'], ['/properties/', 'Showcase'], ['/contact/', 'Contact']];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(page.title)}</title>
  <meta name="description" content="${escape(page.description)}">
  ${page.robots ? `<meta name="robots" content="${page.robots}">` : ''}
  ${path === '/404/' ? '' : `<link rel="canonical" href="${origin + path}">`}
  <meta property="og:site_name" content="${business}">
  <meta property="og:title" content="${escape(page.title)}">
  <meta property="og:description" content="${escape(page.description)}">
  <meta name="theme-color" content="#101e34">
  <link rel="stylesheet" href="/assets/site.css">
  <script src="/assets/site.js" defer></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="header"><div class="shell header-inner">
    ${brand}
    <nav aria-label="Main navigation">${nav.map(([href, label]) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <a class="header-call" href="${call}">${phone}</a>
  </div></header>
  <main id="main">${page.body}</main>
  <footer class="footer"><div class="shell footer-inner">${brand}
    <div><a href="${call}">${phone}</a><a href="${mail}">${email}</a></div>
    <div><a href="/sell-your-home/">Sell your home</a><a href="/properties/">Property showcase</a></div>
  </div></footer>
</body>
</html>`;
}

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
for (const property of properties) await readFile(join('dist', property.image));
for (const [path, page] of Object.entries(pages)) {
  const directory = join('dist', path);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), layout(path, page));
}
await writeFile('dist/404.html', layout('/404/', {
  title: 'Page not found | Home Buyers CO',
  description: 'Find the Home Buyers CO home page and contact information.',
  robots: 'noindex', body: pageIntro('Page not found', 'This page is unavailable.', '<a href="/">Return to the homepage</a>')
}));
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.entries(pages).filter(([, page]) => !page.robots).map(([path]) => `\n  <url><loc>${origin + path}</loc></url>`).join('')}\n</urlset>\n`);
