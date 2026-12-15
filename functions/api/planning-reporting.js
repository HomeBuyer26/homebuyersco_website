import { facebookGrades } from './planning-facebook-insights.js';

const chartLength = 14;
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const countFormat = new Intl.NumberFormat('en-US');
const dayLabel = (day) => dateFormat.format(new Date(day + 'T00:00:00Z'));
const formatCount = (count) => countFormat.format(count);
const youtubeChannel = 'https://www.youtube.com/@TheWholesaleRookie';
const youtubeEpisode = 'Z15LuJzy9gU';

export function planningActivityDays(today) {
  const lastDay = Date.parse(today + 'T00:00:00Z');
  return Array.from({ length: chartLength }, (_, index) =>
    new Date(lastDay - (chartLength - 1 - index) * 86400000).toISOString().slice(0, 10));
}

export function planningActivityCharts(days, activity) {
  const dailyHead = '<div class="panel-head"><h2>New leads by day</h2><span class="tag">Last 14 days</span></div>';
  const gradeHead = '<div class="panel-head"><h2>Facebook lead grades</h2><span class="tag">Last 14 days</span></div>';
  if (!activity) return `<section class="panel lead-activity">${dailyHead}<p class="dashboard-muted">Lead activity is temporarily unavailable.</p></section>`;

  const dayRows = days.map((day) => ({ day, dot: 0, facebook: 0 }));
  const byDay = new Map(dayRows.map((row) => [row.day, row]));
  const grades = Object.fromEntries(Object.keys(facebookGrades).map((grade) => [grade, 0]));
  for (const row of activity.dot) {
    const date = byDay.get(row.day);
    if (date) date.dot++;
  }
  for (const row of activity.facebook) {
    const date = byDay.get(row.day);
    if (!date) continue;
    date.facebook++;
    if (Object.hasOwn(grades, row.grade)) grades[row.grade]++;
  }

  const total = dayRows.reduce((sum, row) => sum + row.dot + row.facebook, 0);
  const largestDay = Math.max(1, ...dayRows.map((row) => Math.max(row.dot, row.facebook)));
  const largestGrade = Math.max(1, ...Object.values(grades));
  const bars = dayRows.map(({ day, dot, facebook }) => `<div class="activity-day" title="${dayLabel(day)} · ${facebook} Facebook · ${dot} Dot">
    <div class="activity-day-bars"><meter class="activity-facebook" min="0" max="${largestDay}" value="${facebook}"></meter><meter class="activity-dot" min="0" max="${largestDay}" value="${dot}"></meter></div>
  </div>`).join('');
  return `<section class="panel lead-activity">
    ${dailyHead}
    <div class="activity-total"><strong class="figure">${formatCount(total)}</strong><span>${total === 1 ? 'lead added' : 'leads added'}</span></div>
    <figure class="activity-figure">
      <div class="activity-chart" aria-hidden="true">${bars}</div>
      <figcaption class="activity-axis"><time datetime="${days[0]}">${dayLabel(days[0])}</time><span>Central Time</span><time datetime="${days.at(-1)}">${dayLabel(days.at(-1))}</time></figcaption>
    </figure>
    <div class="activity-legend"><span class="legend-facebook">Facebook</span><span class="legend-dot">Dot</span></div>
    <details class="activity-daily"><summary>Daily counts by source</summary><table>
      <thead><tr><th scope="col">Date</th><th scope="col">Facebook</th><th scope="col">Dot</th></tr></thead>
      <tbody>${dayRows.map(({ day, dot, facebook }) => `<tr><th scope="row">${dayLabel(day)}</th><td>${facebook}</td><td>${dot}</td></tr>`).join('')}</tbody>
    </table></details>
  </section>
  <section class="panel lead-activity">
    ${gradeHead}
    <ul class="activity-grades">${Object.entries(grades).map(([grade, count]) => `<li class="activity-grade-${grade}">
      <span class="activity-grade-name" title="${facebookGrades[grade]}">${grade}</span><meter min="0" max="${largestGrade}" value="${count}" aria-label="Grade ${grade} leads"></meter><strong>${formatCount(count)}</strong>
    </li>`).join('')}</ul>
  </section>`;
}

export async function planningYoutubeStats(key, send) {
  if (!key) return null;
  const read = async (resource, params) => {
    const url = new URL('https://youtube.googleapis.com/youtube/v3/' + resource);
    url.search = new URLSearchParams({ part: 'statistics', ...params });
    const response = await send(url, {
      headers: { 'X-Goog-Api-Key': key },
      signal: AbortSignal.timeout(3500)
    });
    return response.ok ? (await response.json()).items?.[0]?.statistics : null;
  };
  const [channel, episode] = await Promise.allSettled([
    read('channels', { forHandle: 'TheWholesaleRookie' }),
    read('videos', { id: youtubeEpisode })
  ]);
  return { channel: channel.value, episode: episode.value };
}

const youtubeCount = (value) => /^\d+$/.test(value ?? '') ? formatCount(BigInt(value)) : '—';

export function planningYoutubePanel(youtube) {
  const channel = youtube?.channel;
  const episode = youtube?.episode;
  const stats = (metrics) => `<dl class="youtube-counts">${metrics.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${youtubeCount(value)}</dd></div>`).join('')}</dl>`;
  return `<section class="panel dashboard-panel dashboard-youtube">
    <div class="panel-head"><h2>YouTube</h2><a href="${youtubeChannel}">The Wholesale Rookie ↗</a></div>
    ${channel || episode ? `<div class="youtube-views">
      ${channel ? `<section><h3>Channel totals</h3>${stats([['Views', channel.viewCount], ['Subscribers', channel.hiddenSubscriberCount ? null : channel.subscriberCount], ['Public videos', channel.videoCount]])}</section>` : ''}
      ${episode ? `<section><h3><a href="https://www.youtube.com/watch?v=${youtubeEpisode}">Episode 1 ↗</a></h3>${stats([['Views', episode.viewCount], ['Likes', episode.likeCount], ['Comments', episode.commentCount]])}</section>` : ''}
    </div><a class="youtube-terms" href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>` :
    `<p class="dashboard-muted">${youtube ? 'YouTube counts are temporarily unavailable.' : 'Live views, subscribers and episode engagement need a YouTube Data API key.'}</p>`}
    <a class="dashboard-inline-link" href="https://studio.youtube.com/">Open YouTube Studio ↗</a>
  </section>`;
}
