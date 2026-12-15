export const facebookGrades = {
  A: 'Strong owner lead', B: 'Promising seller', C: 'Needs qualification',
  D: 'Deal or broker lead', E: 'Weak fit', F: 'Unrelated or solicitation'
};

export function facebookEmail(value) {
  const email = typeof value === 'string' ? value.trim() : '';
  return email.length <= 254 && /^[\w.!#$%&'*+/=?^_`{|}~-]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(email) ? email : '';
}

export function facebookPhone(value) {
  const phone = typeof value === 'string' ? value.trim() : '';
  if (!/^[+\d().\s-]{10,28}$/.test(phone)) return '';
  const digits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? '+1' + digits : '';
}

export function facebookProfile(value) {
  if (typeof value !== 'string' || value.length > 512 || !value.trim()) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !['facebook.com', 'www.facebook.com', 'm.facebook.com', 'mbasic.facebook.com'].includes(url.hostname)) return '';
    if (url.pathname === '/profile.php') {
      const id = url.searchParams.get('id');
      return /^\d{1,24}$/.test(id ?? '') ? 'https://www.facebook.com/profile.php?id=' + id : '';
    }
    const path = url.pathname.replace(/\/$/, '');
    if (!/^\/(?:people\/[\w.-]+\/\d+|groups\/[\w.-]+\/user\/\d+|[\w.-]+)$/.test(path)) return '';
    return 'https://www.facebook.com' + path;
  } catch {
    return '';
  }
}

function amountFromPost(text) {
  const match = /(?:\b(?:ask(?:ing)?(?:\s+price)?|price|listed(?: at)?)\s*[:–-]?\s*\$?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*([kKmM])?\b|\$\s*(\d[\d,]*(?:\.\d{1,2})?)\s*([kKmM])?\b)/i.exec(text);
  if (!match) return null;
  const amount = Number((match[1] || match[3]).replaceAll(',', ''));
  const scale = (match[2] || match[4] || '').toLowerCase();
  const dollars = Math.round(amount * ({ k: 1000, m: 1000000 }[scale] || 1));
  return dollars >= 1000 && dollars <= 100000000 ? dollars : null;
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export function facebookInsight(lead) {
  const post = lead.post_text || '';
  const text = [post, lead.comment_text].filter(Boolean).join('\n');
  const kind = /\b(?:duplex|triplex|fourplex|condo|townhome|mobile home|manufactured home|land|lot|rental|house|home|property)\b/i.exec(text)?.[0].toLowerCase();
  const sale = /\b(?:selling|looking to sell|want to sell|for sale|sell my|sale by owner|fsbo|price reduced|asking(?: price)?|list(?:ed|ing) price)\b/i.test(text);
  const owner = /\b(?:my (?:house|home|property|land|lot)|we own|i own|owner here|for sale by owner|fsbo|no (?:agents?|realtors?))\b/i.test(text);
  const deal = /\b(?:assignment(?: fee| contract)?|wholesal(?:er|ing)|end buyer|buyers list|deal under contract|under contract|off.market deal|exclusive contract|arv)\b/i.test(text);
  const buyer = /\b(?:buy box|send me (?:your )?deals|looking (?:to buy|for (?:deals|properties|off.market))|we buy houses|cash buyers here)\b/i.test(text);
  const promotion = /\b(?:real estate services|marketing services|dm me for coaching|credit repair|private lending services|join (?:my|our) (?:group|course|webinar))\b/i.test(text);
  const rush = /\b(?:asap|urgent(?:ly)?|this week|by (?:friday|monday|tomorrow)|need to sell fast|quick clos(?:e|ing))\b/i.test(text);
  const condition = /\b(?:as-is|as is|needs? repairs|fixer.upper|vacant|occupied|tenant.occupied|needs? work)\b/i.exec(text)?.[0].toLowerCase();
  const askingPrice = amountFromPost(post);
  const beds = /\b([1-9]\d?)\s*(?:beds?|br|bedrooms?)\b/i.exec(post)?.[1];
  const baths = /\b([1-9](?:\.5)?)\s*(?:ba|baths?|bathrooms?)\b/i.exec(post)?.[1];
  const zip = /(?:,\s*(?:TX|Texas)\s+|\bZIP\s*[:#]?\s*)(\d{5})\b/i.exec(post)?.[1];
  let grade = 'E';
  let headline = 'Unclear seller intent';
  let next = 'Check the original post before adding to outreach.';
  if (promotion && !sale) {
    grade = 'F';
    headline = 'Service promotion or solicitation';
    next = 'Low priority for property acquisition.';
  } else if (buyer && !sale) {
    headline = 'Buyer or investor looking for deals';
    next = 'Potential buyers list contact. No sale opportunity is stated.';
  } else if (deal) {
    grade = 'D';
    headline = 'Possible assignment or investor deal';
    next = 'Confirm contract control, assignment terms, and deal numbers.';
  } else if (sale || owner) {
    grade = owner && (rush || condition || askingPrice) ? 'A' : owner || (sale && kind && (condition || askingPrice)) ? 'B' : 'C';
    headline = owner ? 'Possible owner-direct sale' : 'Property sale lead';
    next = 'Confirm ownership, asking price, and timing before underwriting.';
  } else if (kind && (condition || rush)) {
    grade = 'C';
    headline = 'Property situation worth qualifying';
    next = 'Ask whether the owner is open to selling and confirm the timeline.';
  }
  const evidence = [
    kind, beds && beds + ' bed', baths && baths + ' bath',
    zip && 'ZIP ' + zip, askingPrice && currency.format(askingPrice) + ' mentioned',
    condition, rush && 'short timeline mentioned'
  ].filter(Boolean);
  const summary = headline + (evidence.length ? ' · ' + evidence.join(' · ') : '') + '. ' + next;
  return { grade, headline, summary };
}

export function facebookSourceContact(lead) {
  const text = [lead.post_text, lead.comment_text].filter(Boolean).join('\n');
  const emails = text.match(/[\w.!#$%&'*+/=?^_`{|}~-]+@[a-z\d-]+(?:\.[a-z\d-]+)+/gi) || [];
  const phones = text.match(/(?<![\w$])(?:\+?1[ .-]?)?(?:\([2-9]\d{2}\)|[2-9]\d{2})[ .-]+[2-9]\d{2}[ .-]+\d{4}(?!\d)/g) || [];
  return {
    source_email: facebookEmail(lead.email) || emails.map(facebookEmail).find(Boolean) || '',
    source_phone: facebookPhone(lead.phone) || phones.map(facebookPhone).find(Boolean) || '',
    source_profile_url: facebookProfile(lead.author_profile_url)
  };
}
