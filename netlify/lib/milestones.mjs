import { players, stake, riskFor, dayOf } from './ledger.mjs';

const dollars = n => '$' + n.toLocaleString('en-US');
const add = (map, key, value) => map.set(key, (map.get(key) ?? 0) + value);

// Count each opposing pair once, matching groupStats.totalDollars.
// Distinct games exclude duplicate spread/total markets.
export function reachedMilestones(entries, activeEntries, now) {
  const events = new Set(), days = new Map(), pairs = new Map();
  const active = new Set(activeEntries.flatMap(e => Object.keys(e.picks ?? {}).filter(p => players.includes(p))));
  const currentGames = new Set(activeEntries.map(e => e.game?.id));
  const reached = [];
  const mark = (id, title, body) => reached.push({ id, title, body, type: 'milestone', ttl: 86400 });
  let total = 0, count = 0, whole = false, divided = false;
  for (const entry of entries) {
    const { game } = entry;
    if (!game) continue;
    const picks = Object.entries(entry.picks ?? {}).filter(([p, side]) => players.includes(p)
      && (game.league === 'ucl' ? ['home','away','draw'] : ['home','away']).includes(side));
    let amount = 0, matched = 0;
    for (let i = 0; i < picks.length; i++) for (let j = i + 1; j < picks.length; j++) {
      const [a, side] = picks[i], [b, other] = picks[j];
      if (side === other) continue;
      matched++;
      amount += game.league === 'ucl' ? riskFor(entry, side) + riskFor(entry, other) : stake;
      add(pairs, [a,b].sort().join('/'), 1);
    }
    if (!matched) continue;
    total += amount; count += matched;
    events.add(game.eventId ?? game.id.replace(/:total$/, ''));
    add(days, game.day ?? dayOf(game.start), amount);
    if (currentGames.has(game.id) && !game.isTotal && game.league !== 'ucl' && active.size >= 2 && picks.length === active.size
        && picks.every(([p]) => active.has(p))) {
      whole = true;
      divided ||= picks.filter(([,s]) => s === 'home').length * 2 === picks.length;
    }
  }
  for (const n of [10000,25000,50000,100000]) if (total >= n)
    mark('dollars-' + n, n === 100000 ? 'Six figures offshore.' : '$' + n/1000 + 'K in action.',
      'The Fripp crew has officially wagered ' + dollars(n) + '.');
  if (events.size >= 100) mark('games-100','100 games in the books.','The Fripp crew has had action on 100 different games.');
  if (count >= 1000) mark('pairs-1000','1,000 bets in the books.','The crew has reached 1,000 head-to-head wagers.');
  if (now >= Date.parse('2027-11-27T00:00:00-06:00')) mark('year-one','One year offshore.','Fripp Island Offshore turns one today.');
  if (whole) mark('whole-crew','The whole crew.','Every active player has action on the same game.');
  if (divided) mark('house-divided','House divided.','The entire crew has action on one game, evenly split between both sides.');
  if ([...days.values()].some(n => n >= 2000)) mark('day-2000','A record day.','The crew has reached $2,000 in action on a single day.');
  for (const [pair,n] of pairs) if (n >= 100) {
    const [a,b] = pair.split('/');
    mark('rematch-' + pair,'The rematch.',a + ' and ' + b + ' have reached 100 head-to-head bets.');
  }
  return reached;
}

// One atomic record captures the initial baseline and each new milestone's audience.
// New subscriptions do not receive old announcements. Pending deliveries can retry for 24h.
export async function milestoneJobs(store, reached, devices, now) {
  const key = 'milestones/v1';
  for (let attempt = 0; attempt < 4; attempt++) {
    const previous = await store.getWithMetadata(key, { type: 'json' });
    const state = previous?.data ?? {};
    let changed = !previous;
    for (const alert of reached) if (!Object.hasOwn(state, alert.id)) {
      state[alert.id] = previous ? { alert, at: now, audience: devices.map(d => d.id) } : { skipped: true };
      changed = true;
    }
    if (changed) {
      const saved = await store.setJSON(key, state, previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true });
      if (!saved.modified) continue;
    }
    return Object.values(state).filter(m => m.alert && now - m.at < 86400000)
      .flatMap(m => devices.filter(d => m.audience.includes(d.id)).map(device => ({ device, alert: m.alert })));
  }
  return [];
}
