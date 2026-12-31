import { getStore } from '@netlify/blobs';
import { captureMarketSlate } from '../lib/market-history.mjs';
import { devicePlayer, openDevices } from '../lib/device.mjs';
import { totalMarket, alignGame, dayOf, gameView, groupStats, offshoreNotes, players, result, shiftDay, slateDay, stake, summarize, transactionHistory, weekOf } from '../lib/ledger.mjs';
import { featuredWithAssist, hasFollowedTeam, leagues, scoreboard, soccerPicksEnabled, summary } from '../lib/espn.mjs';
import { basketballBpiRankings } from '../lib/bpi-rankings.mjs';
import { openSlateAssistStore } from '../lib/slate-assist.mjs';
import { applyMatchLockedPick, matchLockRule, unmatchedSpread } from '../lib/spread-lock.mjs';

import { ledgerKey, inSeason, phase, originalKey, cutoff, pendingCount } from '../lib/season.mjs';
const isGameId = /^(ncaaf|ncaam|nfl|nba|ucl):\d{1,15}$/;
const json = (value, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'no-store' },
});

function fail(message, status) {
  return Object.assign(new Error(message), { status });
}

async function read(store, key) {
  return await store.getWithMetadata(key, { type: 'json' }) ?? { data: {}, etag: null };
}

async function change(store, key, update) {
  for (let attempt = 0; attempt < 7; attempt++) {
    const previous = await read(store, key);
    const next = update(previous.data);
    if (next === previous.data) return next;
    const condition = previous.etag ? { onlyIfMatch: previous.etag } : { onlyIfNew: true };
    const saved = await store.setJSON(key, next, condition);
    if (saved.modified) return next;
  }
  throw fail('Another pick was saved at the same time. Please try again.', 409);
}

async function savePick(request, store, deviceStore, now) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    throw fail('Send picks as JSON.', 415);
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) throw fail('Invalid origin.', 403);
  const body = await request.json().catch(() => null);
  const total = /^(nfl|ncaaf|ncaam):\d{1,15}:total$/.test(body?.id);
  const soccer = typeof body?.id === 'string' && body.id.startsWith('ucl:');
  if (!body || typeof body.id !== 'string' || (!total && !isGameId.test(body.id)) || !(soccer ? ['home', 'draw', 'away', null] : ['home', 'away', null]).includes(body.side)) {
    throw fail('Choose a matchup and a side.', 400);
  }
  const player = await devicePlayer(deviceStore, request);
  if (!player) throw fail('Confirm your name on this browser before making picks.', 401);
  if (body.player !== player) throw fail('The saved player changed. Check the name before picking again.', 403);
  if (soccer && body.side !== null && !soccerPicksEnabled) {
    throw fail('Soccer picks are paused for now.', 409);
  }

  const key = await ledgerKey(store,now);
  if (key === originalKey && now >= cutoff) throw fail('Picks are paused until settlement is complete.',409);
  const currentWeek = weekOf(now);
  const today = dayOf(now);
  const day = body.day;
  const windowEnd = shiftDay(today, 2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < today
    || (day > shiftDay(currentWeek, 6) && day > windowEnd)) {
    throw fail('Picks are closed for this matchup.', 409);
  }
  const league = body.id.split(':')[0];
  const feed = await scoreboard(league, day, today).catch(() => {
    throw fail('The schedule is temporarily unavailable. Please try again.', 503);
  });
  const eventId = total ? body.id.slice(0, -6) : body.id;
  const event = feed.find(item => item.id === eventId && item.day === day);
  const game = total && event ? totalMarket(event) : event;
  if (!game || !inSeason(game,key) || !game.timeKnown || game.state !== 'pre' || Date.parse(game.start) <= Date.now()) {
    throw fail('Picks are closed for this matchup.', 409);
  }
  const displayGame = alignGame(game, { home: { id: body.home }, away: { id: body.away } });
  if (!displayGame) {
    throw fail('The matchup changed. Check the board and pick again.', 409);
  }

  await change(store, key, data => {
    if ((key === originalKey && Date.now() >= cutoff) || Date.parse(game.start) <= Date.now()) throw fail('This game has started.', 409);
    const saved = data[game.id];
    if (saved?.final) throw fail('Picks are closed for this matchup.', 409);
    const existing = saved && Object.keys(saved.picks).length && (!soccer || saved.risks) ? saved : null;
    if (total && !existing && body.side && (!game.offerTotal || !Number.isFinite(game.homeLine))) {
      throw fail('This total is unavailable. Refresh the board.', 409);
    }
    const aligned = existing ? alignGame(displayGame, existing.game) : displayGame;
    if (!aligned) throw fail('The matchup changed. Check the board and pick again.', 409);
    const sameOrder = total || aligned.home.id === displayGame.home.id;
    const line = existing ? existing.line : aligned.homeLine;
    const side = body.side === null || sameOrder ? body.side
      : body.side === 'home' ? 'away' : body.side === 'away' ? 'home' : 'draw';
    if (matchLockRule(aligned)) {
      const entry = applyMatchLockedPick(existing, {
        game: aligned, week: currentWeek, player, side,
        submittedLine: Number.isFinite(body.line) ? (sameOrder ? body.line : -body.line) : null,
        now: Date.now(),
      });
      if (entry === existing) return data;
      if (!entry) {
        const next = { ...data };
        delete next[game.id];
        return next;
      }
      return { ...data, [game.id]: entry };
    }
    const market = existing?.risks ?? aligned.outcomeMarket?.risks;
    if (side && soccer && (!market || !Number.isFinite(market[side]) || market[side] <= 0
      || JSON.stringify(body.market ?? null) !== JSON.stringify(market))) {
      throw fail('The match odds changed or are unavailable. Refresh the board and pick again.', 409);
    }
    if (side && !soccer && (!Number.isFinite(body.line) || line === null || line !== (sameOrder ? body.line : -body.line))) {
      throw fail(total ? 'The total changed. Check the updated number and pick again.' : 'The spread changed. Check the updated line and pick again.', 409);
    }
    if ((existing?.picks[player] ?? null) === side && (existing || !saved)) return data;
    const picks = { ...existing?.picks };
    const pickTimes = { ...existing?.pickTimes };
    if (side) {
      picks[player] = side;
      pickTimes[player] = Date.now();
    } else {
      delete picks[player];
      delete pickTimes[player];
    }
    if (!Object.keys(picks).length) {
      const next = { ...data };
      delete next[game.id];
      return next;
    }
    const entry = existing ?? { game: aligned, week: currentWeek, line, ...(soccer && { risks: market }), lockedAt: new Date().toISOString() };
    return { ...data, [game.id]: { ...entry, picks, pickTimes } };
  });

  return json({ saved: true });
}

async function readBoard(request, store, now, capture = null, assistStore = null) {
  const key = await ledgerKey(store,now);
  const currentWeek = weekOf(now);
  const today = dayOf(now);
  const displayDay = slateDay(now);
  const firstSlateDay = shiftDay(today, -2);
  const lastSlateDay = shiftDay(today, 2);
  // Fetch only the five days available in the date picker. The full week
  // used to be requested even though the client cannot display those extra days.
  const firstFeedDay = firstSlateDay;
  const lastFeedDay = lastSlateDay;
  const params = new URL(request.url).searchParams;
  const requestWeek = params.get('week');
  const todayFeeds = [];
  for (let day = firstFeedDay; day <= lastFeedDay; day = shiftDay(day, 1)) {
    for (const league of Object.keys(leagues)) todayFeeds.push({ day, league });
  }
  let previous = await read(store, key);
  const obsoleteSoccerIds = Object.entries(previous.data)
    .filter(([id, entry]) => id.startsWith('ucl:') && !entry.risks).map(([id]) => id);
  if (obsoleteSoccerIds.length) {
    await change(store, key, data => {
      const next = { ...data };
      for (const id of obsoleteSoccerIds) delete next[id];
      return next;
    });
    previous = await read(store, key);
  }
  const feeds = await Promise.allSettled(todayFeeds.map(({ league, day }) => scoreboard(league, day, today)));

  const feedGames = new Map(feeds.flatMap(feed => feed.status === 'fulfilled'
    ? feed.value.map(game => [game.id, game]) : []));
  // Store public pregame market observations only, before any ledger alignment/locking.
  if (capture) await capture([...feedGames.values()], now).catch(() => {});
  for (const event of [...feedGames.values()]) {
    if (event.offerTotal || previous.data[event.id + ':total']) {
      const total = totalMarket(event);
      feedGames.set(total.id, total);
    }
  }
  const picked = Object.values(previous.data);
  const missing = picked.filter(entry => !entry.final && Object.keys(entry.picks).length
    && !feedGames.has(entry.game.id) && entry.game.start < new Date(now).toISOString())
    .slice(0, 12);
  const recovered = await Promise.allSettled(missing.map(entry => summary(entry.game)));
  for (const feed of recovered) {
    if (feed.status === 'fulfilled' && feed.value) feedGames.set(feed.value.id, feed.value);
  }

  const finals = picked.filter(entry => !entry.final).flatMap(entry => {
    const game = alignGame(feedGames.get(entry.game.id), entry.game);
    return game && (game.state === 'final' || game.state === 'void') && result(game, entry.line)
      ? [[game.id, game]] : [];
  });
  const data = finals.length ? await change(store, key, latest => {
    const next = { ...latest };
    let modified = false;
    for (const [id, final] of finals) {
      if (!latest[id] || latest[id].final) continue;
      next[id] = { ...latest[id], final };
      modified = true;
    }
    return modified ? next : latest;
  }) : previous.data;

  const entries = Object.values(data);
  const history = [...new Set(entries.map(entry => entry.week).concat(currentWeek))].sort().reverse();
  const week = history.includes(requestWeek) ? requestWeek : currentWeek;
  const pickedNbaByDay = new Map();
  // A failed non-NBA feed is not evidence that the day has no other sports.
  const blockedDays = new Set(todayFeeds.filter((item,i) =>
    item.league !== 'ucl' && feeds[i].status === 'rejected').map(item=>item.day));
  const savedGames = [];
  for (const entry of entries) {
    if (!Object.keys(entry.picks).length) continue;
    const saved=feedGames.get(entry.game.id) ?? entry.final ?? entry.game;
    savedGames.push({...saved,homeLine:Number.isFinite(saved.homeLine)?saved.homeLine:entry.line});
    if (entry.game.league !== 'nba') continue;
    const { id, day } = feedGames.get(entry.game.id) ?? entry.game;
    if (!pickedNbaByDay.has(day)) pickedNbaByDay.set(day, new Set());
    pickedNbaByDay.get(day).add(id);
  }
  const candidates = week === currentWeek ? [...feedGames.values()]
    .filter(game => !game.isTotal && inSeason(game,key) && game.day >= firstFeedDay && game.day <= lastFeedDay) : [];
  const bpiRanks = await basketballBpiRankings(candidates);
  const board = new Map((await featuredWithAssist(candidates, pickedNbaByDay, { bpiRanks, savedGames, blockedDays, now, assistStore }))
    .map(game => [game.id, game]));

  // New total markets are no longer added to the board. Existing saved total
  // picks remain below in the entries loop so their amounts and settlement stay intact.
  for (const entry of entries) {
    const game = gameView(entry, feedGames);
    if (['nba', 'ncaam'].includes(game.league) && !Object.keys(entry.picks).length && !board.has(game.id)) continue;
    const carriesOver = week === currentWeek && (
      board.has(game.id) || (game.day >= firstSlateDay && game.day <= lastSlateDay)
      || (!entry.final && game.state === 'live' && game.day < today)
    );
    if (entry.week !== week && !carriesOver) continue;
    const networks = [game.networks, feedGames.get(entry.game.id)?.networks, entry.game.networks]
      .find(list => list?.length) ?? [];
    // Future picks without opposing selections follow the current market,
    // including entries with an old retained-lock marker. Active matches retain their line.
    const unlocked = unmatchedSpread(entry, game, now) || (!entry.final && !Object.keys(entry.picks).length
      && ((game.state === 'pre' && !game.timeKnown)
        || (['pre', 'unknown'].includes(game.state) && Date.parse(game.start) > now)));
    const feed = alignGame(feedGames.get(game.id), entry.game);
    const postseason = feed?.postseason || game.postseason || entry.game.postseason;
    board.set(entry.game.id, {
      ...game,
      ...(postseason && { postseason }),
      home: { ...game.home, record: game.home.record ?? feed?.home.record },
      away: { ...game.away, record: game.away.record ?? feed?.away.record },
      networks,
      homeLine: unlocked ? feed?.homeLine ?? null : entry.line,
      ...(game.league === 'ucl' && { outcomeMarket: { ...(feed?.outcomeMarket ?? entry.game.outcomeMarket), risks: entry.risks ?? entry.game.outcomeMarket?.risks } }),
      ...(game.state === 'pre' && {
        ...(!unlocked && { marketHomeLine: feed?.homeLine ?? null }),
        openingHomeLine: feed?.openingHomeLine ?? entry.game.openingHomeLine ?? null,
      }),
      lockedAt: unlocked ? null : entry.lockedAt,
      picks: entry.picks,
    });
  }

  // A total can be the only saved market after the event falls off the feed.
  const totals = [...board.values()].filter(game => game.isTotal);
  for (const total of totals) {
    board.delete(total.id);
    if (!board.has(total.eventId)) board.set(total.eventId, feedGames.get(total.eventId) ??
      { ...total, isTotal: false, id: total.eventId, homeLine: null, lockedAt: null, picks: {} });
  }
  const games = [...board.values()]
    .map(game => ({
      ...game,
      // Saved games can still contain ESPN's radio code.
      networks: (game.networks ?? []).filter(network => network.toUpperCase() !== 'ERADM'),
      ...(game.league === 'ucl' && { bettingEnabled: soccerPicksEnabled }),
      ...(matchLockRule(game) && { matchLockRule: true }),
      ...(hasFollowedTeam(game) && { followed: true }),
    }))
    .sort((a, b) => a.start.localeCompare(b.start));
  const errors = [...new Set(todayFeeds.filter((_, index) => feeds[index].status === 'rejected')
    .map(item => item.league))];
  const transactions = transactionHistory(entries, feedGames);
  return json({
    season: key === originalKey ? phase(now) : 'archived',
    pendingSettlement: now >= cutoff && key === originalKey ? pendingCount(entries) : 0,
    week, currentWeek, today, displayDay, history, games, totals, players, stake, errors, updatedAt: new Date().toISOString(),
    groupStats: groupStats(entries, feedGames),
    offshoreNotes: offshoreNotes(transactions, entries),
    transactions: params.get('view') === 'history' ? transactions : undefined,
    ...summarize(entries, feedGames, week, { includeTrend: params.get('view') === 'statement' }),
  });
}

export function makeBoardHandler(openStore = () => getStore({ name: 'fripp-points', consistency: 'strong' }),
  openDeviceStore = openDevices, capture = (games, now) => captureMarketSlate(() => getStore({ name: "fripp-market-history", consistency: "strong" }), games, now)) {
  return async (request, context) => {
    const now = Date.now();
    try {
      if (request.method === 'GET') {
        const player = await devicePlayer(openDeviceStore(), request);
        if (!player) return json({ error: 'Sign in to open the Fripp board.' }, 401);
        return await readBoard(request, openStore(), now, context?.deploy?.context === "production" && context?.deploy?.published === true ? capture : null,
          context?.deploy?.context === "production" && context?.deploy?.published === true ? openSlateAssistStore() : null);
      }
      if (request.method === 'POST') return await savePick(request, openStore(), openDeviceStore(), now);
      return json({ error: 'Method not allowed.' }, 405);
    } catch (error) {
      if (!error.status) console.error('Fripp board:', error);
      return json({ error: error.status ? error.message : 'The shared board is temporarily unavailable.' },
        error.status || 503);
    }
  };
}

export default makeBoardHandler();
