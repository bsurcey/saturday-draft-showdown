const rankingsUrl = 'https://www.cbssports.com/college-basketball/rankings/net/';
const dayMs = 86_400_000;
const rankingsTtl = 6 * 60 * 60_000;
let cached;

const aliases = new Map([
  ['connecticut', 'uconn'], ['usf', 'southflorida'], ['southerncalifornia', 'usc'],
  ['olemiss', 'mississippi'], ['ncstate', 'northcarolinastate'], ['miamioh', 'miamiohio'],
  ['miamifl', 'miami'], ['vcu', 'virginiacommonwealth'], ['brighamyoung', 'byu'],
]);

function schoolKey(name) {
  const key = name.toLowerCase()
    .replace(/&amp;/g, '&').replace(/(?:&#39;|&apos;)/g, "'")
    .replace(/^st\.?\s+/, 'saint ').replace(/\bst\.?$/, 'state')
    .replace(/^n\.\s+carolina/, 'north carolina')
    .replace(/^va\.\s+tech/, 'virginia tech')
    .replace(/[^a-z0-9]/g, '');
  return aliases.get(key) ?? key;
}

export function netRank(ranks, team) {
  return ranks?.get(schoolKey(team.school ?? team.name ?? '')) ?? ranks?.get(schoolKey(team.name ?? ''));
}

export function parseNetRankings(html, now = Date.now()) {
  const updated = html.match(/>Updated<\/span>\s*([A-Z][a-z]{2} \d{1,2}, \d{4})\s*<\/span>/)?.[1];
  const age = now - Date.parse(updated + ' 00:00:00 UTC');
  if (!Number.isFinite(age) || age < -dayMs || age > 7 * dayMs) throw new Error('NCAA NET rankings are not current');

  const ranks = new Map();
  const positions = new Set();
  for (const [row] of html.matchAll(/<tr class="TableBase-bodyTr">[\s\S]*?<\/tr>/g)) {
    const rank = Number(row.match(/<td[^>]*>\s*(\d+)\s*<\/td>/)?.[1]);
    const team = row.match(/<span class="TeamName"><a[^>]*>([^<]+)<\/a>/)?.[1];
    if (!team || !Number.isInteger(rank) || rank < 1 || rank > 75) continue;
    ranks.set(schoolKey(team), rank);
    positions.add(rank);
  }
  if (positions.size !== 75 || ranks.size !== 75) throw new Error('NCAA NET top 75 is incomplete');
  return ranks;
}

export async function basketballNetRankings(games) {
  const basketballDays = new Set(games.filter(game => game.league === 'ncaam').map(game => game.day));
  if (!games.some(game => game.league !== 'ncaam' && basketballDays.has(game.day)
    && game.timeKnown && Number.isFinite(game.homeLine) && ['pre', 'live', 'final'].includes(game.state))) return undefined;
  const now = Date.now();
  if (!cached || cached.expires <= now) {
    const promise = fetch(rankingsUrl, { signal: AbortSignal.timeout(3500) })
      .then(response => {
        if (!response.ok) throw new Error('NCAA NET rankings returned ' + response.status);
        return response.text();
      })
      .then(html => parseNetRankings(html, now))
      .catch(error => {
        cached.expires = Date.now() + 5 * 60_000;
        console.warn('NCAA NET rankings unavailable:', error.message);
        return undefined;
      });
    cached = { promise, expires: now + rankingsTtl };
  }
  return cached.promise;
}
