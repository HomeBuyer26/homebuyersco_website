import { appendFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const business = 'Home Buyers CO';
const origin = 'https://homebuyersco.com';
const phone = '254-342-1055';
const call = 'tel:+12543421055';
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
const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const boomAutomaticMark = `<svg class="footer-credit-mark" viewBox="0 0 48 48" width="22" height="22" aria-hidden="true" focusable="false">
  <g transform="rotate(-5 24 24)">
    <rect x="2.5" y="2.5" width="43" height="43" rx="12" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <g fill="currentColor">
      <path transform="translate(14.192 35.376) scale(.032 -.032)" d="M82 700H392Q458 700 506.5 676Q555 652 581 610.5Q607 569 607 519Q607 457 574.5 414Q542 371 489 355Q547 343 584.5 298.5Q622 254 622 186Q622 134 594 91.5Q566 49 516 24.5Q466 0 402 0H82ZM487 209Q487 253 459.5 275Q432 297 382 297H217V120H382Q432 120 459.5 142.5Q487 165 487 209ZM472 497Q472 538 446.5 559Q421 580 372 580H217V413H372Q421 413 446.5 434.5Q472 456 472 497Z"/>
      <path transform="translate(33.155 16.3575) scale(.015 -.015)" d="M398 514 175 511 174 634H529Q571 634 592 613Q614 591 614 550L612 196L489 197L491 420L137 66L44 159Z"/>
    </g>
  </g>
</svg>`;

const brand = `<a class="brand" href="/" aria-label="${business} home">
  <img src="/assets/home-buyers-wordmark-clean.png" alt="" width="620" height="74">
</a>`;
const arrow = '<svg class="action-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4.5 12h14m-5-5.5L19 12l-5.5 5.5" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const chevron = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const button = (href, label, kind = '') => `<a class="button ${kind}" href="${href}">${label} ${arrow}</a>`;
const serviceAreas = [
  { state: 'Texas', path: '/texas/', places: 'Houston, Dallas, and Austin' },
  { state: 'Alabama', path: '/alabama/', places: 'Mobile, Baldwin, Washington, and Escambia counties' },
  { state: 'Florida', path: '/florida/', places: 'Pensacola, Panama City, and Destin' }
];

const pages = {
  '/': {
    title: 'Sell Your Property As-Is for Cash | Home Buyers CO',
    description: 'Tell us about your house, rental property or land. We’ll review your situation and discuss a cash offer and closing date.',
    shareTitle: 'Home Buyers CO',
    shareDescription: 'Tell us about your property and see if an as-is cash offer is right for you.',
    body: `
      <section class="hero">
        <div class="hero-media" aria-hidden="true">
          <img src="/assets/house-front.jpg" alt="" fetchpriority="high">
          <video data-src="/assets/neighborhood-loop.mp4" muted loop playsinline preload="none"></video>
        </div>
        <div class="shell hero-inner">
          <div class="hero-copy">
            <h1>Sell your home for cash</h1>
            <p>Tell us about your property. We’ll review your situation and, if it’s a fit, make you an as-is cash offer.</p>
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
          <div class="showcase-copy"><p class="eyebrow">Past purchases</p><h2>Homes we’ve bought</h2></div>
          ${purchaseCollage()}
          <div class="showcase-actions">${button('/properties/', 'Explore the property gallery', 'light')}</div>
        </div>
      </section>
      <section class="about-chris">
        <img src="/assets/purchase-03.jpg" alt="" loading="lazy" width="1280" height="850">
        <div class="shell chris-note">
          <div><h2>Meet Chris.</h2>
            <p>Chris Beckman owns The Home Buyers Company and leads a team that buys homes and other properties nationwide. He’s passionate about helping sellers turn an unwanted or costly property into cash so they can focus on what’s next.</p>
            <p>Chris speaks directly with every seller we work with and personally oversees part of every deal.</p>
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
          <details><summary>Do I need to fix up my house first?</summary><p>Tell us about the property in its current condition. We’ll factor any needed repairs into our as-is cash offer.</p></details>
          <details><summary>Can I ask about an inherited property or a rental?</summary><p>Yes. Tell us about any tenants or shared ownership so we can talk through your options.</p></details>
          <details><summary>How is the purchase price determined?</summary><p>We review the property details, its condition and comparable sales. If we make an offer, you can review the price and terms before deciding.</p></details>
          <details><summary>What happens if I accept an offer?</summary><p>You review and sign a purchase agreement, then work with our team and the title company on the closing date and paperwork.</p></details>
        </div>
      </section>
      <div class="shell resource-link"><a class="text-link" href="/#seller-resources">Still deciding? Get the seller prep guide ${arrow}</a></div>
      ${contactBand()}
    `
  },
  '/areas-we-serve/': {
    title: 'Areas We Serve | Home Buyers CO',
    description: 'Explore the areas we serve in Texas, Alabama and Florida, or ask our team about your property.',
    body: `${pageIntro('Areas we serve', 'Let’s talk about your property.', 'Explore by state or share your address so we can confirm whether we can help.')}
      <section class="section types"><div class="shell"><div class="section-heading"><h2>Explore by state.</h2></div><ul class="type-grid">
        ${serviceAreas.map(({ state, path, places }) => `<li><h3><a class="text-link" href="${path}">${state} ${arrow}</a></h3><p>${places}</p></li>`).join('')}
      </ul></div></section>${contactBand()}`
  },
  '/properties/': {
    title: 'Property Showcase | Home Buyers CO',
    description: 'Explore a gallery of homes Home Buyers CO has purchased.',
    body: `${pageIntro('Property showcase', 'Homes we’ve bought.', 'Take a look at some of the properties we’ve purchased.')}
        <section class="section shell property-gallery" aria-label="Past purchases">
          ${purchaseCollage()}
          <div class="gallery-toolbar"><h2 id="gallery-heading">Explore the gallery.</h2>
            <div class="gallery-controls" hidden>
              <button type="button" data-gallery-direction="-1" aria-controls="purchases" aria-label="Previous properties">${chevron}</button>
              <button type="button" data-gallery-direction="1" aria-controls="purchases" aria-label="Next properties">${chevron}</button>
            </div>
          </div>
          <div class="property-grid" id="purchases" aria-labelledby="gallery-heading" tabindex="0">${properties.map(propertyCard).join('')}</div>
        </section>${contactBand()}`
  },
  '/photo-credits/': {
    title: 'Photo Credits | Home Buyers CO',
    description: 'Image credits and licenses for Home Buyers CO.',
    robots: 'noindex,follow',
    body: `
      ${pageIntro('Home Buyers CO', 'Photo credits.', 'Purchase gallery photography courtesy of Home Buyers CO.')}
      <div class="section shell credit-list">
        <h2>Purchase gallery</h2>
        <p>Home Buyers CO originally published these photos in its “Some Houses We Have Bought” gallery.</p>
      </div>`
  },
  '/privacy-policy/': {
    title: 'Website Privacy Policy | Home Buyers CO',
    description: 'How Home Buyers CO uses information when you request the seller guide, contact us, or visit this website.',
    body: `
      ${pageIntro('Home Buyers CO', 'Website privacy policy.', 'How we handle information you share when you use this website.')}
      <div class="section shell credit-list">
        <h2>Seller guide requests</h2>
        <p>When you request the guide, we use your email address to send the guide and its download link. We record the signup, when it was made, and whether our email provider accepted delivery. The signup is for this one email.</p>
        <h2>Property inquiries</h2>
        <p>The offer form prepares a draft in your email app. If you choose to send it, we receive the information you include, which may be your contact details, property address, property type, or notes about the property. We use it to respond to your inquiry and discuss the property. Please leave account numbers and identity documents out of your first message.</p>
        <h2>Questions for Chris</h2>
        <p>When you leave a message for Chris, request a live chat, or book a call, we store the information you provide in Supabase so he can contact you. When AI answers are available, we send the question and recent chat messages to our AI provider to answer. We use technical request information to limit repeated submissions. Please leave sensitive personal information out of the chat.</p>
        <h2>Website and email providers</h2>
        <p>Cloudflare hosts the site and processes technical request information. We use this information to limit repeated submissions. Supabase stores requests and delivery records. Resend delivers seller guide emails and chat follow-ups.</p>
        <h2>Questions about your information</h2>
        <p>Email <a href="${mail}">${email}</a> to ask about information you shared through this site or request a correction or deletion.</p>
      </div>`
  },
  '/seller-resources/': {
    title: 'Seller Prep Guide | Home Buyers CO',
    description: 'Get the Home Buyers CO seller prep guide in your inbox.',
    body: resourceSignup(true)
  },
  '/contact/': {
    title: 'Request a Cash Offer | Contact Home Buyers CO',
    description: 'Contact our team to discuss a cash offer for your house, rental property or land.',
    body: `
      <section class="section shell contact-layout">
        <div class="contact-copy"><p class="eyebrow">Request a cash offer</p><h1>Tell us about your property.</h1><p class="lede">Share where it is, what condition it’s in and when you’re hoping to sell.</p>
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

pages['/get-my-offer/'] = { ...pages['/contact/'] };
pages['/contact/'].canonical = '/get-my-offer/';
for (const { state, path, places } of serviceAreas) {
  pages[path] = {
    title: `Sell Your ${state} Property As-Is | Home Buyers CO`,
    description: `Ask Home Buyers CO about a direct cash sale in ${state}.`,
    body: `${pageIntro(state, `Selling a property in ${state}?`, `Share your address and what you know about the property so we can see if a direct cash sale is an option.`)}
      <section class="section shell"><div class="section-heading"><h2>Where to start.</h2><p class="lede">Tell us if your property is in ${places} or another part of ${state}. Include whether it’s vacant or occupied and any work it needs.</p></div>
      <a class="text-link" href="/areas-we-serve/">See all service areas ${arrow}</a></section>${contactBand()}`
  };
}

function resourceSignup(standalone = false) {
  const heading = standalone ? 'h1' : 'h2';
  return `<section class="section resource-signup" id="seller-resources" aria-labelledby="resource-title">
    <div class="shell resource-layout">
      <div><p class="eyebrow">Free seller prep guide</p><${heading} id="resource-title">${standalone ? 'Get the seller prep guide.' : 'Not ready to sell yet?'}</${heading}>
        <p class="lede">Get a checklist in your inbox for what to gather, what to fix or leave as-is, and what to ask before you accept an offer.</p>
      </div>
      <div class="resource-panel">
        <form id="resource-signup" aria-describedby="resource-consent" hidden>
          <label for="resource-email">Email address</label>
          <div class="resource-fields">
            <input id="resource-email" type="email" name="email" placeholder="you@example.com" autocomplete="email" maxlength="254" required>
            <button class="button" type="submit">Email me the guide ${arrow}</button>
          </div>
          <div class="resource-trap" aria-hidden="true"><label>Leave this blank<input name="website" tabindex="-1" autocomplete="off"></label></div>
          <p id="resource-consent">By signing up, you’re asking Home Buyers CO to email you this guide one time. <a href="/privacy-policy/">Privacy policy</a></p>
          <p class="form-status" role="status"></p>
        </form>
      </div>
    </div>
  </section>`;
}

function conditions() {
  return `<section class="section condition-section" id="property-types" aria-labelledby="conditions-title">
    <div class="shell">
      <div class="condition-heading">
        <p class="eyebrow">What we buy</p>
        <h2 id="conditions-title">We look at houses<br class="wide-break"> as they are.</h2>
        <p class="lede">We consider homes in nearly any condition. Start by telling us about the house and any work it needs.</p>
      </div>
      <dl class="condition-list">
        <div><dt>Move-in ready or dated</dt><dd>Well-kept homes, older interiors, and houses due for cosmetic updates.</dd></div>
        <div><dt>Minor fixes or major repairs</dt><dd>From worn flooring to roof problems, unfinished renovations, or water and fire damage.</dd></div>
        <div><dt>Vacant, inherited, or occupied</dt><dd>Empty houses, properties you’ve inherited, and rentals with tenants in place.</dd></div>
        <div><dt>Condos, townhomes, and land</dt><dd>We also consider multi-unit properties, vacant lots and other residential parcels.</dd></div>
      </dl>
      ${button('/contact/', 'Get an offer', 'condition-cta')}
    </div>
  </section>`;
}

function steps() {
  return `<ol class="steps">
    <li><span aria-hidden="true">01</span><h3>Tell us about the property</h3><p>Share the address, its condition and the timeframe you have in mind.</p></li>
    <li><span aria-hidden="true">02</span><h3>Review a cash offer</h3><p>We review the details and may arrange a walkthrough. If it’s a fit, we’ll make a cash offer you can review at your own pace.</p></li>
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
  return `<section class="contact-band"><div class="shell"><div><h2>Could we buy your house?</h2><p>Send us the address and find out.</p></div>${button('/contact/', 'Get an offer', 'light')}</div></section>`;
}

function purchaseCollage() {
  return `<div class="purchase-collage">
    ${properties.slice(0, 3).map(({ image, alt }) => `<figure><img src="${escape(image)}" alt="${escape(alt)}" loading="lazy"></figure>`).join('')}
  </div>`;
}

function propertyCard(property) {
  const { title, description, image, alt, source, imageSource, verification } = property;
  if (![title, description, alt, verification].every((value) => typeof value === 'string' && value.trim())
      || !/^\/assets\/[a-z0-9-]+\.(jpg|webp|png)$/.test(image)
      || source !== origin + '/' || !imageSource?.startsWith(origin + '/wp-content/uploads/')) {
    throw new Error('Each showcase entry requires photo provenance, purchase verification and accessible copy.');
  }
  return `<article class="property-card"><img src="${escape(image)}" alt="${escape(alt)}" loading="lazy"><div><h3>${escape(title)}</h3><p>${escape(description)}</p></div></article>`;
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
  ${path === '/404/' ? '' : `<link rel="canonical" href="${origin + (page.canonical || path)}">`}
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
  <meta name="theme-color" content="#225488">
  <link rel="icon" href="/favicon.ico?v=${faviconVersion}" sizes="16x16 32x32 48x48" type="image/x-icon">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
  <link rel="stylesheet" href="/assets/site.css?v=footer-credit-2">
  <script src="/assets/site.js" defer></script>
  <link rel="stylesheet" href="/assets/questions.css?v=glass-chat-4">
  <script src="/assets/questions.js?v=glass-chat-4" defer></script>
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
    <div><a href="/sell-your-home/">Sell your home</a><a href="/properties/">Property showcase</a><a href="/areas-we-serve/">Areas we serve</a><a href="/privacy-policy/">Privacy policy</a><a class="photo-credits" href="/photo-credits/">Photo credits</a></div>
  </div><div class="shell footer-credit">
    <p>Want a website like mine? <a class="footer-credit-chat" href="https://boomautomatic.com/work-with-patric/">Chat with Pat</a>.</p>
    <p class="footer-credit-powered">Powered by <a href="https://boomautomatic.com/">${boomAutomaticMark}<span>Boom Automatic</span></a></p>
  </div></footer>
  ${questionWidget()}
</body>
</html>`;
}

function questionWidget() {
  const stars = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M10.5 2.5 12.7 8.8 19 11 12.7 13.2 10.5 19.5 8.3 13.2 2 11 8.3 8.8Z"/><path d="m19 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></svg>';
  return `<aside class="question-widget" aria-label="Contact Chris" hidden>
    <button class="question-launch" type="button" aria-expanded="false" aria-controls="question-panel"><span class="question-orb">${stars}</span><span>Chat</span></button>
    <section class="question-panel" id="question-panel" role="dialog" aria-label="Home Buyers CO chat" hidden>
      <button class="question-close" type="button" aria-label="Close chat">×</button>
      <div class="question-content">
        <div data-chat-view="follow-up">
          <p class="chat-intro chat-away" id="chat-away">Chris is away from chat right now. Leave your email and I’ll pass it along to him so he can get in touch.</p>
          <form class="question-form" data-chat-form="follow-up" aria-describedby="chat-away">
            <label for="chat-followup-email">Your email</label>
            <input id="chat-followup-email" type="email" name="email" autocomplete="email" maxlength="254" required>
            <label for="chat-followup-note">Message <span>(optional)</span></label>
            <textarea id="chat-followup-note" name="message" rows="2" maxlength="1000"></textarea>
            <button class="question-send" type="submit">Send to Chris</button>
          </form>
        </div>
        <div data-chat-view="assistant" hidden>
          <div class="chat-log" role="log" aria-live="polite"></div>
          <p class="chat-intro">What would you like to know about selling your property?</p>
          <div class="chat-actions"><button type="button" data-open-chat="live">Talk with Chris live</button>
            <button type="button" data-open-chat="booking">Book a call</button></div>
          <form class="question-form chat-compose" data-chat-form="ask">
            <label class="chat-sr" for="question-message">Your question</label>
            <textarea id="question-message" name="message" rows="2" maxlength="1200" placeholder="Ask a question…" required></textarea>
            <button class="question-send" type="submit">Send</button>
          </form>
        </div>
        <div data-chat-view="live" hidden>
          <button class="chat-back" type="button" data-open-chat="assistant">← AI chat</button>
          <div class="chat-log" role="log" aria-live="polite"></div>
          <form class="question-form" data-chat-form="live-start">
            <p>Send Chris a message. Leave your email if you’d like him to follow up when he’s away.</p>
            <label for="live-message">Your message</label><textarea id="live-message" name="message" rows="2" maxlength="1000" required></textarea>
            <label for="live-email">Email <span>(optional)</span></label><input id="live-email" type="email" name="email" autocomplete="email" maxlength="254">
            <button class="question-send" type="submit">Start live chat</button>
          </form>
          <form class="question-form chat-compose" data-chat-form="live-send" hidden>
            <label class="chat-sr" for="live-next">Message Chris</label><textarea id="live-next" name="message" rows="2" maxlength="1200" placeholder="Message Chris…" required></textarea>
            <button class="question-send" type="submit">Send</button>
          </form>
          <button class="question-again" type="button" data-new-live hidden>Start another chat</button>
        </div>
        <div data-chat-view="booking" hidden>
          <button class="chat-back" type="button" data-open-chat="assistant">← AI chat</button>
          <form class="question-form" data-chat-form="book" hidden>
            <label for="call-slot">Available times <span id="call-zone"></span></label>
            <select id="call-slot" name="start" required></select>
            <label for="call-email">Email</label><input id="call-email" type="email" name="email" autocomplete="email" maxlength="254" required>
            <label for="call-phone">Phone number for the call</label><input id="call-phone" type="tel" name="phone" autocomplete="tel" maxlength="32" required>
            <label for="call-note">Anything Chris should know? <span>(optional)</span></label><textarea id="call-note" name="message" rows="2" maxlength="900"></textarea>
            <button class="question-send" type="submit">Confirm booking</button>
          </form>
        </div>
        <p class="question-status" role="status" tabindex="-1"></p>
        <p class="question-links"><a href="/privacy-policy/">Privacy</a></p>
      </div>
    </section>
  </aside>`;
}

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });
if (reviewNoIndex) await appendFile('dist/_headers', '  X-Robots-Tag: noindex, nofollow\n');
const handler = await readFile('functions/api/seller-resources.js', 'utf8');
const planningHandler = await readFile('functions/api/planning.js', 'utf8');
const inboxHandler = await readFile('functions/api/chris-inbox.js', 'utf8');
const chatHandler = await readFile('functions/api/chris-chat.js', 'utf8');
const guidePdf = await readFile('content/home-buyers-co-seller-prep-guide.pdf', 'base64');
await writeFile('dist/_worker.js', [handler, planningHandler, inboxHandler, chatHandler].join('\n') + `
const guidePdf = ${JSON.stringify(guidePdf)};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.homebuyersco.com') {
      url.hostname = 'homebuyersco.com';
      return Response.redirect(url, 308);
    }
    if (url.pathname === '/planning' || url.pathname.startsWith('/planning/')) {
      return handlePlanning(request, env);
    }
    if (url.pathname === '/chris-inbox' || (url.pathname.startsWith('/chris-inbox/') && url.pathname !== '/chris-inbox/manifest.webmanifest')) {
      return handleChrisInbox(request, env);
    }
    if (url.pathname === '/api/seller-resources') {
      return onRequest({ request, env });
    }
    if (url.pathname === '/api/one-stop-social') {
      return handleFacebookLeadWebhook(request, env);
    }
    if (url.pathname === '/api/website-questions') {
      return handleWebsiteQuestion(request, env);
    }
    if (url.pathname === '/api/chris-chat') {
      return handleChrisChat(request, env);
    }
    if (url.pathname === downloadPath) {
      return downloadGuide({ request, env }, guidePdf);
    }
    const response = await env.ASSETS.fetch(request);
    if (!url.hostname.endsWith('.pages.dev')) return response;
    const headers = new Headers(response.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
};
`);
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
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.entries(pages).filter(([, page]) => !page.robots && !page.canonical).map(([path]) => `\n  <url><loc>${origin + path}</loc></url>`).join('')}\n</urlset>\n`);
