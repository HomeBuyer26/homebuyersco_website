import { appendFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const business = 'Home Buyers CO';
const origin = 'https://homebuyersco.com';
const phone = '855-936-0175';
const call = 'tel:+18559360175';
const email = 'info@homebuyersco.com';
const mail = 'mailto:' + email;
const reviewNoIndex = process.env.REVIEW_NOINDEX === '1';
const shareOrigin = reviewNoIndex
  ? new URL(process.env.REVIEW_SITE_URL || process.env.CF_PAGES_URL || 'https://homebuyersco-review.pages.dev').origin
  : origin;
const shareImage = shareOrigin + '/assets/share-homebuyersco.jpg';
const shareImageAlt = 'Home Buyers Co. and Sell your house as-is, over a house exterior';
const faviconVersion = createHash('sha256').update(await readFile('public/favicon.ico')).digest('hex').slice(0, 10);
const properties = JSON.parse(await readFile('content/properties.json', 'utf8'));
const examples = JSON.parse(await readFile('content/showcase-examples.json', 'utf8'));
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const brand = `<a class="brand" href="/" aria-label="${business} home">
  <svg class="brand-mark" aria-hidden="true" viewBox="0 0 60 52" fill="none">
    <path class="brand-eave" d="M7 23 30 6l23 17M14 23v-4M46 23v-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6 34h48M6 42h48" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path class="brand-pickets" d="m12 28 2.7-3.4 2.7 3.4v17H12V28Zm10.6 0 2.7-3.4 2.7 3.4v17h-5.4V28Zm10.6 0 2.7-3.4 2.7 3.4v17h-5.4V28Zm10.6 0 2.7-3.4 2.7 3.4v17h-5.4V28Z" fill="currentColor"/>
  </svg>
  <span>Home Buyers <span class="brand-co">Co.</span></span>
</a>`;
const arrow = '<svg class="action-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4.5 12h14m-5-5.5L19 12l-5.5 5.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const button = (href, label, kind = '') => `<a class="button ${kind}" href="${href}">${label} ${arrow}</a>`;

const pages = {
  '/': {
    title: 'Sell Your Property As-Is for Cash | Home Buyers CO',
    description: 'Explore a direct cash sale for your house, rental property or land. Tell Chris about your property and discuss an offer and a closing date.',
    shareTitle: 'Home Buyers CO',
    shareDescription: 'Explore an as-is cash sale and tell Chris about your property.',
    body: `
      <section class="hero">
        <div class="hero-media" aria-hidden="true">
          <img src="/assets/house-front.jpg" alt="" fetchpriority="high">
          <video data-src="/assets/neighborhood-loop.mp4" muted loop playsinline preload="none"></video>
        </div>
        <div class="shell hero-inner">
          <div class="hero-copy">
            <h1>Still trying<br>to sell?</h1>
            <p>Share a few details about your house. Chris will take a look and let you know if an as-is cash sale could work for you.</p>
            <div class="actions">${button('/contact/', 'Get a cash offer', 'hero-cta')}</div>
          </div>
          <a class="hero-jump" href="#how-it-works">See how it works ${arrow}</a>
        </div>
      </section>
      <section class="section seller-process" id="how-it-works">
        <div class="shell">
          <div class="section-heading"><p class="eyebrow">How it works</p><h2>Start with your address.</h2></div>
          ${steps()}
        </div>
      </section>
      ${conditions()}
      <section class="section showcase-feature" id="showcase">
        <div class="shell">
          <div class="showcase-copy"><p class="eyebrow">Before &amp; after example</p><h2>See the potential.</h2></div>
          ${renovation()}
        </div>
      </section>
      <section class="about-chris">
        <img src="/assets/front-porch.jpg" alt="" loading="lazy" width="1000" height="667">
        <div class="shell chris-note">
          <div><h2>Meet Chris.</h2>
            <p>Tell him what’s holding up the sale. He’ll let you know if a direct cash offer could work for your property.</p>
            <a class="text-link" href="${call}">Call Chris at ${phone} ${arrow}</a>
          </div>
        </div>
      </section>
      ${resourceSignup()}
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
      <div class="shell resource-link"><a class="text-link" href="/#seller-resources">Still deciding? Get the seller prep guide ${arrow}</a></div>
      ${contactBand()}
    `
  },
  '/properties/': {
    title: 'Property Showcase | Home Buyers CO',
    description: 'Explore the Home Buyers CO property showcase and learn about the types of properties Chris considers.',
    robots: properties.length ? '' : 'noindex,follow',
    body: properties.length
      ? `${pageIntro('Property showcase', 'Properties Chris has bought.', 'See past purchases by Home Buyers CO.')}
        <section class="section shell" aria-label="Past purchases"><div class="property-grid">${properties.map(propertyCard).join('')}</div></section>${contactBand()}`
      : `<section class="page-intro showcase-intro"><div class="shell"><p class="eyebrow">Property showcase</p>
          <h1>See the possibilities.</h1><p class="lede">Three sample listings with illustrative photos show how Chris’s property stories could look.</p>
        </div></section>
        <section class="section shell example-showcase" aria-label="Example listings"><div class="example-grid">${examples.map(exampleCard).join('')}</div></section>
        ${contactBand()}`
  },
  '/photo-credits/': {
    title: 'Photo Credits | Home Buyers CO',
    description: 'Image credits and licenses for Home Buyers CO.',
    robots: 'noindex,follow',
    body: `
      ${pageIntro('Home Buyers CO', 'Photo credits.', 'Sources and licenses for the preview photography.')}
      <div class="section shell credit-list">
        <h2>Before and after photographs</h2>
        <p>The comparison uses photographs by <a href="https://commons.wikimedia.org/wiki/File:El_Cielito_Springs,_Santa_Barbara_by_Michael_E._Arth_-_Before_%26_After.jpg">Michael E. Arth</a>, cropped into two images and shared under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
        <h2>Example listings</h2>
        <ul>${examples.map((item) => `<li><a href="${escape(item.source)}">${escape(item.type)} photo by ${escape(item.photographer)}</a></li>`).join('')}</ul>
        <p>The example listing photos are used under the <a href="https://www.pexels.com/license/">Pexels license</a>.</p>
      </div>`
  },
  '/seller-resources/': {
    title: 'Seller Prep Guide | Home Buyers CO',
    description: 'A simple checklist for preparing to sell a house, gathering property details and comparing cash offers.',
    body: `
      ${pageIntro('Seller prep guide', 'Get ready to sell on your timeline.', 'Start with what you already know about the house. Use these checklists to decide what to gather and what to ask.')}
      <div class="section shell resource-guide">
        <nav aria-label="In this guide">
          <a href="#get-ready">Get ready to sell</a><a href="#property-details">Gather property details</a><a href="#compare-offers">Compare cash offers</a>
        </nav>
        <section id="get-ready"><h2>Get ready to sell.</h2>
          <ul>
            <li>Write down when you’d ideally move, when you could hand over the keys, and what you still need to sort out.</li>
            <li>Find your recent property tax bill, mortgage statement if applicable, and any HOA information or lease agreements.</li>
            <li>Make a short list of known repairs and recent improvements. Take current photos so you can describe the condition clearly.</li>
            <li>Before paying for major work, ask prospective buyers how the current condition affects their offer.</li>
            <li>Identify any co-owners and anyone who may need to be involved in the decision.</li>
          </ul>
        </section>
        <section id="property-details"><h2>Gather the property details.</h2>
          <ul>
            <li>Start with the address, property type, number of bedrooms and bathrooms, and whether it’s vacant or occupied.</li>
            <li>Note the approximate age of the roof, heating and cooling, and other major systems, if you know it.</li>
            <li>Include issues a buyer will need to see, such as leaks, unfinished work or damage.</li>
            <li>Keep mortgage account numbers and other private documents out of an initial inquiry.</li>
          </ul>
        </section>
        <section id="compare-offers"><h2>Compare cash offers.</h2>
          <ul>
            <li>Ask for the price and terms in writing. Ask who pays which closing costs and what could change the price.</li>
            <li>Ask who will buy the property, who handles closing and what inspections or other conditions apply.</li>
            <li>Compare your estimated proceeds after costs, along with the time each option gives you to move.</li>
            <li>Ask whether the buyer can transfer the contract and what happens if either side needs to cancel.</li>
          </ul>
        </section>
      </div>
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
              <label><span>Callback number <span class="field-optional">(optional)</span></span><input type="tel" name="phone" autocomplete="tel" maxlength="40"></label>
              <label class="field-wide">Property address<input name="address" maxlength="180" required></label>
              <label class="field-wide">Property type<select name="type" required><option value="">Select a property type</option><option>Single-family house</option><option>Condo or townhouse</option><option>Rental or multi-unit property</option><option>Vacant land</option><option>Other</option></select></label>
              <label class="field-wide"><span>Condition and timeline <span class="field-optional">(optional)</span></span><textarea name="details" rows="3" maxlength="500"></textarea></label>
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

function resourceSignup() {
  return `<section class="section resource-signup" id="seller-resources" aria-labelledby="resource-title">
    <div class="shell resource-layout">
      <div><p class="eyebrow">Free seller prep guide</p><h2 id="resource-title">Not ready to sell yet?</h2>
        <p class="lede">Get a checklist for what to gather, what to fix or leave as-is, and what to ask before you accept an offer.</p>
      </div>
      <div class="resource-panel">
        <form id="resource-signup" aria-describedby="resource-consent" hidden>
          <label for="resource-email">Email address</label>
          <div class="resource-fields">
            <input id="resource-email" type="email" name="email" placeholder="you@example.com" autocomplete="email" maxlength="254" required>
            <button class="button" type="submit">Email me the guide ${arrow}</button>
          </div>
          <div class="resource-trap" aria-hidden="true"><label>Leave this blank<input name="website" tabindex="-1" autocomplete="off"></label></div>
          <p id="resource-consent">By signing up, you’re asking Home Buyers CO to email you this guide one time.</p>
          <p class="form-status" role="status"></p>
        </form>
        <a class="text-link" href="/seller-resources/">Read the guide online ${arrow}</a>
      </div>
    </div>
  </section>`;
}

function renovation() {
  return `<figure class="comparison" data-comparison>
    <div class="comparison-photos">
      <div data-shot="before"><img src="/assets/renovation-before.jpg" alt="Before renovation, a paved patio and outdoor seating below the porch" loading="lazy"><span class="shot-label">Before</span></div>
      <div data-shot="after"><img src="/assets/renovation-after.jpg" alt="After renovation, a natural-style pool and stone landscaping below the same porch" loading="lazy"><span class="shot-label">After</span></div>
      <button class="comparison-next" type="button" aria-label="Show after photo" hidden><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/></svg></button>
    </div>
  </figure>`;
}

function conditions() {
  return `<section class="section condition-section" id="property-types" aria-labelledby="conditions-title">
    <div class="shell">
      <div class="condition-heading">
        <p class="eyebrow">What we buy</p>
        <h2 id="conditions-title">We look at houses<br class="wide-break"> as they are.</h2>
        <p class="lede">Chris considers homes in nearly any condition. You can start with what you know about the house and any work it needs.</p>
      </div>
      <dl class="condition-list">
        <div><dt>Move-in ready or dated</dt><dd>Well-kept homes, older interiors, and houses due for cosmetic updates.</dd></div>
        <div><dt>Minor fixes or major repairs</dt><dd>From worn flooring to roof problems, unfinished renovations, or water and fire damage.</dd></div>
        <div><dt>Vacant, inherited, or occupied</dt><dd>Empty houses, properties you’ve inherited, and rentals with tenants in place.</dd></div>
        <div><dt>Condos, townhomes, and land</dt><dd>Chris also considers multi-unit properties, vacant lots, and other residential parcels.</dd></div>
      </dl>
      ${button('/contact/', 'Get an offer', 'condition-cta')}
    </div>
  </section>`;
}

function exampleCard(example) {
  return `<article class="example-card">
    <div class="example-visual"><img src="${escape(example.image)}" alt="${escape(example.alt)}" width="900" height="630" loading="lazy"></div>
    <div class="example-body">
      <p class="eyebrow">${escape(example.type)}</p>
      <h2>${escape(example.title)}</h2>
      <p>${escape(example.description)}</p>
      <details class="example-details"><summary>View example details</summary><p>${escape(example.details)}</p></details>
    </div>
  </article>`;
}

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
  return `<section class="contact-band"><div class="shell"><div><h2>Could we buy your house?</h2><p>Send Chris the address and find out.</p></div>${button('/contact/', 'Get an offer', 'light')}</div></section>`;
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
  const nav = [['/sell-your-home/', 'How it works'], ['/#property-types', 'What we buy'], ['/properties/', 'Showcase']];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(page.title)}</title>
  <meta name="description" content="${escape(page.description)}">
  ${reviewNoIndex || page.robots ? `<meta name="robots" content="${reviewNoIndex ? 'noindex, nofollow' : page.robots}">` : ''}
  ${path === '/404/' ? '' : `<link rel="canonical" href="${origin + path}">`}
  <meta property="og:site_name" content="${business}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${escape(shareOrigin + path)}">
  <meta property="og:title" content="${escape(page.shareTitle || page.title)}">
  <meta property="og:description" content="${escape(page.shareDescription || page.description)}">
  <meta property="og:image" content="${escape(shareImage)}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(shareImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#101e34">
  <link rel="icon" href="/favicon.ico?v=${faviconVersion}" sizes="16x16 32x32 48x48" type="image/x-icon">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
  <link rel="stylesheet" href="/assets/site.css">
  <script src="/assets/site.js" defer></script>
</head>
<body${path === '/' ? ' class="home"' : ''}>
  <a class="skip" href="#main">Skip to content</a>
  <header class="header"><div class="shell header-inner">
    ${brand}
    <nav aria-label="Main navigation">${nav.map(([href, label]) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <a class="header-action" href="/contact/"${path === '/contact/' ? ' aria-current="page"' : ''}>Get an offer ${arrow}</a>
  </div></header>
  <main id="main">${page.body}</main>
  <footer class="footer"><div class="shell footer-inner">${brand}
    <div><a href="${call}">${phone}</a><a href="${mail}">${email}</a></div>
    <div><a href="/sell-your-home/">Sell your home</a><a href="/properties/">Property showcase</a><a class="photo-credits" href="/photo-credits/">Photo credits</a></div>
  </div></footer>
</body>
</html>`;
}

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
if (reviewNoIndex) await appendFile('dist/_headers', '  X-Robots-Tag: noindex, nofollow\n');
if (process.env.REVIEW_DIRECT_UPLOAD === '1') {
  const handler = await readFile('functions/api/seller-resources.js', 'utf8');
  await writeFile('dist/_worker.js', handler + `
export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === '/api/seller-resources') {
      return onRequest({ request, env });
    }
    return env.ASSETS.fetch(request);
  }
};
`);
}
for (const property of [...properties, ...examples]) await readFile(join('dist', property.image));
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
