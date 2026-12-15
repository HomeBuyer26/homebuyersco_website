import { facebookEmail, facebookGrades, facebookInsight, facebookPhone, facebookProfile, facebookSourceContact } from './planning-facebook-insights.js';
import { facebookEnrichmentFields } from './planning-facebook-enrichment.js';

export const facebookStatuses = {
  new: 'New', contacted: 'Contacted', evaluating: 'Evaluating', offer: 'Offer out',
  under_contract: 'Under contract', closed: 'Closed', passed: 'Passed'
};

export const facebookTemperatures = { hot: 'Hot', warm: 'Warm', cold: 'Cold' };

const editText = {
  owner_summary: 650, contact_name: 120, property_address: 220, market: 120,
  next_action: 240, owner_notes: 3000
};

const amounts = {
  asking_price: 'Asking price', resale_value: 'Estimated resale value', repair_budget: 'Repairs',
  deal_costs: 'Holding, closing and selling costs', target_profit: 'Target profit'
};

export const facebookFields = [
  'id', 'post_url', 'post_text', 'comment_text', 'author_name', 'group_name', 'market',
  'summary', 'temperature', 'temperature_reason', 'status', 'posted_at', 'received_at',
  'grade', 'owner_grade', 'source_email', 'source_phone', 'source_profile_url',
  'contact_email', 'contact_phone', 'contact_profile_url', 'suppress_source_contact', 'follow_up_on', 'ai_enrichment', 'ai_enriched_at',
  ...Object.keys(editText).filter((key) => key !== 'market'), ...Object.keys(amounts)
].join(',');

export function facebookLeadEdits(form) {
  const status = form.get('status');
  if (!Object.hasOwn(facebookStatuses, status)) return null;
  const edits = { status, status_updated_at: new Date().toISOString() };
  if (form.get('edit') !== 'details') return edits;
  for (const [name, size] of Object.entries(editText)) {
    const value = form.get(name) || '';
    if (value.length > size) return null;
    edits[name] = value.replaceAll('\x00', '').trim();
  }
  const grade = form.get('owner_grade');
  if (grade && !Object.hasOwn(facebookGrades, grade)) return null;
  edits.owner_grade = grade || null;
  const date = form.get('follow_up_on');
  if (date && (!/^[1-9]\d{3}-\d\d-\d\d$/.test(date) ||
      new Date(date + 'T00:00:00Z').toJSON()?.slice(0, 10) !== date)) return null;
  edits.follow_up_on = date || null;
  for (const [name, validate] of [
    ['contact_email', facebookEmail], ['contact_phone', facebookPhone], ['contact_profile_url', facebookProfile]
  ]) {
    const value = form.get(name)?.trim() || '';
    edits[name] = validate(value);
    if (value && !edits[name]) return null;
  }
  edits.suppress_source_contact = form.get('suppress_source_contact') === 'on';
  for (const name of Object.keys(amounts)) {
    const value = form.get(name);
    if (value && (!/^\d{1,9}$/.test(value) || Number(value) > 100000000)) return null;
    edits[name] = value ? Number(value) : null;
  }
  return edits;
}

function contactForLead(lead) {
  const extracted = facebookSourceContact(lead);
  return {
    name: lead.contact_name || lead.author_name || '',
    email: facebookEmail(lead.contact_email) || (lead.suppress_source_contact ? '' : facebookEmail(lead.source_email) || extracted.source_email),
    phone: facebookPhone(lead.contact_phone) || (lead.suppress_source_contact ? '' : facebookPhone(lead.source_phone) || extracted.source_phone),
    profile: facebookProfile(lead.contact_profile_url) || (lead.suppress_source_contact ? '' : facebookProfile(lead.source_profile_url))
  };
}

function offerCeiling(lead) {
  const inputs = [lead.resale_value, lead.repair_budget, lead.deal_costs, lead.target_profit];
  if (!inputs.every(Number.isFinite)) return null;
  const [resale, repairs, costs, profit] = inputs;
  return resale - repairs - costs - profit;
}

export function facebookCsv(rows) {
  const columns = ['Lead ID', 'Source post URL', 'Facebook group', 'Post date UTC', 'Received UTC',
    'Author', 'Contact name', 'Email', 'Phone', 'Facebook profile', 'Property address', 'Market',
    'Grade', 'Owner grade', 'Temperature', 'Temperature reason', 'Stage', 'Summary', 'Next action',
    'Follow-up date', 'Owner notes', ...Object.values(amounts), 'Offer ceiling', 'Original post', 'Comment',
    'AI summary', ...Object.values(facebookEnrichmentFields), 'AI enriched UTC'];
  const quote = (value) => {
    const text = String(value ?? '');
    return '"' + (/^[\u0000-\u0020]*[=+@-]|^[\t\r\n]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  };
  const data = rows.map((lead) => {
    const insight = facebookInsight(lead);
    const contact = contactForLead(lead);
    return [lead.id, lead.post_url, lead.group_name, lead.posted_at, lead.received_at, lead.author_name,
      contact.name, contact.email, contact.phone, contact.profile, lead.property_address, lead.market,
      lead.grade || insight.grade, lead.owner_grade, facebookTemperatures[lead.temperature], lead.temperature_reason,
      facebookStatuses[lead.status], lead.owner_summary || lead.summary || insight.summary, lead.next_action,
      lead.follow_up_on, lead.owner_notes, ...Object.keys(amounts).map((key) => lead[key]),
      offerCeiling(lead), lead.post_text, lead.comment_text, lead.ai_enrichment?.summary,
      ...Object.keys(facebookEnrichmentFields).map((key) => lead.ai_enrichment?.[key]), lead.ai_enriched_at];
  });
  return '\uFEFF' + [columns, ...data].map((line) => line.map(quote).join(',')).join('\r\n') + '\r\n';
}

export function facebookOptions(values, selected, e) {
  return Object.entries(values).map(([value, label]) => `<option value="${e(value)}"${value === selected ? ' selected' : ''}>${e(label)}</option>`).join('');
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const timestamp = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago', timeZoneName: 'short'
});

function dateTime(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? timestamp.format(date) : '—';
}

export function facebookLeadCard(lead, { e, day, permalink, drafts, queuePath, returnParams, aiEnabled }) {
  const id = e(lead.id);
  const insight = facebookInsight(lead);
  const contact = contactForLead(lead);
  const grade = Object.hasOwn(facebookGrades, lead.grade) ? lead.grade : insight.grade;
  const temperature = Object.hasOwn(facebookTemperatures, lead.temperature) ? lead.temperature : 'cold';
  const stage = Object.hasOwn(facebookStatuses, lead.status) ? lead.status : 'new';
  const url = permalink(lead.post_url);
  const summary = lead.owner_summary || lead.ai_enrichment?.summary || lead.summary || insight.summary;
  const when = day(lead.posted_at || lead.received_at);
  const ceiling = offerCeiling(lead);
  const title = lead.property_address || insight.headline;
  const input = (key, label, type = 'text', extra = '') => `
    <label>${label}<input name="${key}" type="${type}" value="${e(lead[key])}" ${extra}></label>`;
  const field = (key, label, type = 'text') => input(key, label, type, 'maxlength="' + editText[key] + '"');
  const area = (key, label, content) => `<label>${label}<textarea name="${key}" rows="3" maxlength="${editText[key]}">${e(content)}</textarea></label>`;
  const sourceLabel = lead.suppress_source_contact ? 'Source contact hidden' : 'Details found in the original post or supplied by Chris.';
  const next = lead.follow_up_on ? 'Follow up ' + day(lead.follow_up_on) : (lead.next_action || '');
  return `<article class="facebook-card" id="facebook-${id}" data-facebook-lead>
    <details class="facebook-card-flip">
      <summary>
        <span class="facebook-grade grade-${grade}" aria-label="Grade ${grade}" title="${facebookGrades[grade]}">${grade}</span>
        <span class="facebook-card-main">
          <span class="facebook-context">${e([lead.group_name, when].filter(Boolean).join(' · '))}</span>
          <span class="facebook-card-title">${e(title)}</span>
          <span class="facebook-summary">${e(summary)}</span>
          ${next ? '<span class="facebook-next">' + e(next) + '</span>' : ''}
        </span>
        <span class="facebook-card-tools"><span class="tag facebook-${temperature}">${facebookTemperatures[temperature]}</span><span class="tag">${facebookStatuses[stage]}</span><span class="facebook-flip-label">Details <span aria-hidden="true">↻</span></span></span>
      </summary>
      <div class="facebook-card-back">
        <section class="facebook-contact" aria-label="Contact card">
          <div><p class="section-label">Contact</p><h2>${e(contact.name || 'Contact not listed')}</h2><p>${sourceLabel}</p></div>
          <div class="facebook-actions">
            ${contact.phone ? `<a href="tel:${e(contact.phone)}">${e(contact.phone)}</a>` : ''}
            ${contact.email ? `<a href="mailto:${e(encodeURIComponent(contact.email))}">${e(contact.email)}</a>` : ''}
            ${contact.profile ? `<a href="${e(contact.profile)}" target="_blank" rel="noopener noreferrer">Facebook profile ↗</a>` : ''}
            ${url ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer" data-facebook-link>Open Facebook post ↗</a>` : ''}
          </div>
        </section>
        ${lead.ai_enrichment ? `<section class="facebook-ai"><h2>AI lead enrichment</h2><dl>${Object.entries(facebookEnrichmentFields).map(([key, label]) =>
          `<div><dt>${label}</dt><dd>${e(lead.ai_enrichment[key])}</dd></div>`).join('')}</dl></section>` :
          aiEnabled ? `<section class="facebook-ai"><form method="post" action="${queuePath + id + '/'}">
          <input type="hidden" name="return" value="${e(returnParams)}"><button type="submit" name="edit" value="enrich">Enrich lead with AI</button></form></section>` : ''}
        <form class="facebook-edit" method="post" action="${queuePath + id + '/'}">
          <input type="hidden" name="edit" value="details"><input type="hidden" name="return" value="${e(returnParams)}">
          <div class="facebook-edit-grid">
            <label>Pipeline stage<select name="status">${facebookOptions(facebookStatuses, stage, e)}</select></label>
            <label>Grade<select name="owner_grade">${facebookOptions({ '': 'Auto · ' + insight.grade, ...facebookGrades }, lead.owner_grade || '', e)}</select></label>
            ${field('property_address', 'Property address')}${field('market', 'Market')}
            ${field('contact_name', 'Contact name')}
            ${input('contact_email', 'Contact email', 'email', 'maxlength="254"')}
            ${input('contact_phone', 'Contact phone', 'tel', 'maxlength="28"')}
            ${input('contact_profile_url', 'Facebook profile URL', 'url', 'maxlength="512"')}
            ${input('follow_up_on', 'Follow-up date', 'date')}${field('next_action', 'Next action')}
          </div>
          <label class="facebook-checkbox"><input name="suppress_source_contact" type="checkbox"${lead.suppress_source_contact ? ' checked' : ''}> Hide automatically found contact details</label>
          ${area('owner_summary', 'Lead summary override', lead.owner_summary)}
          <details class="facebook-underwrite"><summary>Deal numbers</summary>
            <div class="facebook-edit-grid">${Object.entries(amounts).map(([key, label]) => input(key, label, 'number', 'min="0" max="100000000" step="1"')).join('')}</div>
            <p>${ceiling === null ? 'Enter resale value, repairs, costs and target profit to calculate an offer ceiling.' :
              'Offer ceiling from saved inputs · ' + money.format(ceiling)}</p>
            <p class="explain">Resale value − repairs − costs − target profit. Verify comps and deal terms before offering.</p>
          </details>
          ${area('owner_notes', 'Private notes', lead.owner_notes)}
          <div class="facebook-actions"><button class="action" type="submit">Save lead</button><button type="button" data-facebook-close hidden>Back to summary</button></div>
        </form>
        <div class="facebook-original">
          <details><summary>Original post and grading notes</summary>
            <p class="source-notes">${e(lead.post_text)}</p>
            ${lead.comment_text ? '<h3>Comment</h3><p class="source-notes">' + e(lead.comment_text) + '</p>' : ''}
            <p class="explain">${e(lead.temperature_reason)} ${e(facebookGrades[grade])}.</p>
          </details>
          <details><summary>Draft a Facebook reply</summary>
            <div class="facebook-options" aria-label="Reply options" hidden>${drafts.map(([label, draft], index) => `<button type="button" data-facebook-draft="${e(draft)}" aria-pressed="${index === 0}">${label}</button>`).join('')}</div>
            <label for="reply-${id}" class="facebook-context">Reply draft</label><textarea id="reply-${id}" rows="3" data-facebook-text>${e(drafts[0][1])}</textarea>
            ${url ? '<button class="action" type="button" data-facebook-copy hidden>Copy reply &amp; open post</button>' : ''}
            <p class="facebook-feedback" aria-live="polite"></p>
          </details>
          ${stage !== 'contacted' ? `<form method="post" action="${queuePath + id + '/'}"><button type="submit" name="status" value="contacted">Mark contacted</button></form>` : ''}
        </div>
      </div>
    </details>
  </article>`;
}

export function facebookMonitorPage({ e, groups, scans, vm, vmLink, queuePath, stat }) {
  const latest = scans?.[0];
  const heartbeat = vm?.[0];
  const online = heartbeat && Date.now() - Date.parse(heartbeat.received_at) < 15 * 60e3;
  const vmStatus = vm === null ? 'Unavailable' : !heartbeat ? 'No heartbeat' : !online ? 'Stale' : heartbeat.chrome_running ? 'Online' : 'Chrome closed';
  const observed = groups?.filter((group) => group.verified_at) || [];
  const confirmed = observed.map((group) => group.verified_at).sort().at(-1);
  const hasScanHistory = Boolean(scans?.length);
  const recommendation = (group) => {
    if (group.strong) return 'Keep monitoring';
    if (group.leads >= 5 && group.low_priority / group.leads >= 0.8) return 'Review targeting or rotate';
    if (!group.leads && group.scanned_posts_at_check >= 25) return 'Review keyword fit';
    if (!group.leads) return hasScanHistory ? 'Check scan coverage' : 'Await scan history';
    return 'Gather more results';
  };
  return `
    <section class="stats facebook-stats" aria-label="Monitoring health">
      ${stat('VM heartbeat', vmStatus, heartbeat ? dateTime(heartbeat.received_at) + ' · Central' : 'Waiting for the VM reporter', '⌁')}
      ${stat('Last webhook scan', latest ? dateTime(latest.reported_at) : 'Awaiting scan', latest ? latest.matches + ' matches in this delivery' : 'Waiting for a signed scan event', '◷')}
      ${stat('Monitored groups', confirmed ? observed.length : 'Awaiting list', confirmed ? 'Verified ' + dateTime(confirmed) : 'Groups with leads appear below', '▣')}
    </section>
    <section class="panel facebook-monitor-panel">
      <header class="panel-head"><div><h2>Group performance</h2><p>Last 30 days · A–B strong · D–F lower priority</p></div>
      ${vmLink ? `<a class="action" href="${e(vmLink)}">Open VM in Royal TSX ↗</a>` : ''}</header>
      <p class="explain">Add groups you’ve joined from One Stop Social → Settings → Facebook Groups on the VM. Webhooks report matches, so a blank group history can also mean scan coverage is unknown.</p>
      <div class="table-wrap"><table><thead><tr><th scope="col">Group</th><th scope="col">Leads</th><th scope="col">Strong</th><th scope="col">Lower priority</th><th scope="col">Offer or later</th><th scope="col">Suggested action</th></tr></thead><tbody>
      ${groups === null ? '<tr><td colspan="6">Group reporting temporarily unavailable.</td></tr>' :
        groups.map((group) => `<tr><th scope="row"><a href="${e(queuePath + '?' + new URLSearchParams({ group: group.name, status: 'all' }))}">${e(group.name)}</a><small>${group.verified_at ? group.scanned_posts_at_check + ' posts scanned at last check' : 'Seen in leads'}</small></th><td>${group.leads}</td><td>${group.strong}</td><td>${group.low_priority}</td><td>${group.advanced}</td><td>${recommendation(group)}</td></tr>`).join('') ||
        '<tr><td colspan="6">Group activity will appear as leads arrive.</td></tr>'}
      </tbody></table></div>
    </section>
    <section class="panel facebook-monitor-panel">
      <header class="panel-head"><div><h2>Scan timeline</h2><p>Signed deliveries from One Stop Social · Central time</p></div></header>
      ${scans === null ? '<p>Scan reporting temporarily unavailable.</p>' : hasScanHistory ?
        `<ol class="facebook-timeline">${scans.map((scan) => `<li><time datetime="${e(scan.reported_at)}">${e(dateTime(scan.reported_at))}</time><div><strong>${scan.matches} matches</strong><p>${scan.valid_leads} valid leads across ${scan.reporting_groups} reporting groups</p></div></li>`).join('')}</ol>` :
        '<p>Scan deliveries will appear here after the next matching scan.</p>'}
      <p class="explain">One Stop Social sends new matches. Its webhook may skip scans with no matches. The VM heartbeat measures connectivity separately.</p>
    </section>`;
}
