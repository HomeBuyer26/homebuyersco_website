import { facebookInsight } from './planning-facebook-insights.js';
import { contactForLead, offerCeiling, facebookStatuses, facebookTemperatures } from './planning-facebook-workspace.js';
import { facebookEnrichmentFields } from './planning-facebook-enrichment.js';

const columns = {
  id: 'Lead ID', source: 'Source', source_ref: 'Source reference', title: 'Lead title',
  stage: 'Stage', source_status: 'Source status', property_address: 'Property address', market: 'Market',
  contact_name: 'Contact name', email: 'Email', phone: 'Phone', profile: 'Facebook profile',
  author_name: 'Post author', source_email: 'Source email', source_phone: 'Source phone',
  source_profile_url: 'Source Facebook profile', owner_contact_name: 'Saved contact name',
  owner_contact_email: 'Saved contact email', owner_contact_phone: 'Saved contact phone',
  owner_contact_profile_url: 'Saved Facebook profile', suppress_source_contact: 'Hide source contact',
  grade: 'Grade', suggested_grade: 'Suggested grade', owner_grade: 'Owner grade',
  temperature: 'Temperature', temperature_reason: 'Temperature reason',
  summary: 'Lead summary', owner_summary: 'Summary override', source_summary: 'Source summary',
  next_action: 'Next action', follow_up_on: 'Follow-up date', owner_notes: 'Owner notes',
  asking_price: 'Asking price', resale_value: 'Estimated resale value', repair_budget: 'Repairs',
  deal_costs: 'Holding, closing and selling costs', target_profit: 'Target profit', offer_ceiling: 'Offer ceiling',
  ai_summary: 'Enrichment summary', ...facebookEnrichmentFields, ai_enriched_at: 'Enriched UTC',
  post_url: 'Source post URL', group_name: 'Facebook group', post_text: 'Original post',
  comment_text: 'Comment', notes: 'Dot source notes', recorded_on: 'Dot recorded date',
  posted_at: 'Post date UTC', received_at: 'Received UTC', updated_at: 'Updated UTC'
};

function csvCell(value) {
  if (typeof value === 'number') return String(value);
  const text = String(value ?? '');
  const safe = /^[\u0000-\u0020\uFEFF]*[=+@＝＋＠－-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function facebookExportRow(lead) {
  const insight = facebookInsight(lead);
  const contact = contactForLead(lead);
  return {
    ...lead,
    source: 'Facebook',
    title: lead.property_address || insight.headline,
    contact_name: contact.name,
    email: contact.email,
    phone: contact.phone,
    profile: contact.profile,
    source_email: lead.suppress_source_contact ? '' : lead.source_email,
    source_phone: lead.suppress_source_contact ? '' : lead.source_phone,
    source_profile_url: lead.suppress_source_contact ? '' : lead.source_profile_url,
    owner_contact_name: lead.contact_name,
    owner_contact_email: lead.contact_email,
    owner_contact_phone: lead.contact_phone,
    owner_contact_profile_url: lead.contact_profile_url,
    suppress_source_contact: lead.suppress_source_contact ? 'Yes' : 'No',
    stage: facebookStatuses[lead.status],
    grade: lead.grade || insight.grade,
    temperature: facebookTemperatures[lead.temperature],
    summary: lead.owner_summary || lead.ai_enrichment?.summary || lead.summary || insight.summary,
    source_summary: lead.summary,
    ai_summary: lead.ai_enrichment?.summary,
    ...Object.fromEntries(Object.keys(facebookEnrichmentFields).map((key) => [key, lead.ai_enrichment?.[key]])),
    offer_ceiling: offerCeiling(lead),
    updated_at: lead.status_updated_at
  };
}

export function planningLeadCsv(dotRows, facebookRows, stages) {
  const dot = dotRows.map((lead) => ({
    ...lead,
    source: 'Dot',
    stage: stages[lead.stage],
    email: lead.contact_email,
    phone: lead.contact_phone,
    summary: lead.notes
  }));
  const records = [...dot, ...facebookRows.map(facebookExportRow)];
  const keys = Object.keys(columns);
  const lines = [Object.values(columns), ...records.map((record) => keys.map((key) => record[key]))];
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
