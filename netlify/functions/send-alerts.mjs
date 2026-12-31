import { ledgerKey, inSeason, originalKey } from '../lib/season.mjs';
import webPush from 'web-push';
import { alertBody, actionReportAlert, actionReportSlate, finalWindow, fiveMinutes, gameAlerts, inGameAlerts, matchedPickAlert, matchedPicks, openAlerts, openGames, opposingCount, pickReminderAlert, pickReminderWindow, readGames } from '../lib/alerts.mjs';
import { featured, leagues, scoreboard, summary } from '../lib/espn.mjs';
import { totalMarket, alignGame, dayOf, result } from '../lib/ledger.mjs';
import { basketballBpiRankings } from '../lib/bpi-rankings.mjs';
import { getPushKeys } from '../lib/push.mjs';
import { reachedMilestones, milestoneJobs } from '../lib/milestones.mjs';

const origin = 'https://sparkling-gumption-3bcec8.netlify.app';
const isFinal = game => ['final', 'void'].includes(game?.state);
const deliveryKey = (device, tag) => 'delivery/' + device.id + '/' + tag;

async function currentGames(entries, subscribers, now, store, liveOnly) {
  const games = new Map();
  const pending = [];
  const feeds = new Map();
  const interestedPlayers = new Set(subscribers.filter(record =>
    record.preferences[liveOnly ? 'inGame' : 'settled']).map(record => record.player));

  await Promise.all(entries.map(async entry => {
    const { game, picks, final } = entry;
    if (final) {
      games.set(game.id, final);
      return;
    }
    const elapsed = now - Date.parse(game.start);
    const interested = elapsed >= 0 && Object.entries(picks).some(([player, side]) =>
      interestedPlayers.has(player) && opposingCount(picks, side));
    if (!interested || (liveOnly && game.league === 'ucl')) return;

    const cached = await store.get('final/' + game.id, { type: 'json' });
    if (cached) {
      games.set(game.id, cached);
      return;
    }
    pending.push(entry);
    const key = game.league + '/' + game.day;
    if (!feeds.has(key)) feeds.set(key, scoreboard(game.league, game.day, dayOf(now)).catch(() => []));
  }));

  const feedsByGame = new Map((await Promise.all(feeds.values())).flat().map(game => [game.id, game]));
  for (const { game } of pending) {
    const event = feedsByGame.get(game.eventId);
    if (game.isTotal && event) feedsByGame.set(game.id, totalMarket(event));
  }
  const missing = pending.filter(({ game }) => !feedsByGame.has(game.id)).slice(0, 10);
  const recovered = await Promise.all(missing.map(({ game }) => summary(game).catch(() => null)));
  for (const game of recovered) if (game) feedsByGame.set(game.id, game);

  await Promise.all(pending.map(async ({ game, line }) => {
    const current = alignGame(feedsByGame.get(game.id), game);
    if (!current) return;
    games.set(game.id, current);
    if (isFinal(current) && result(current, line)) {
      await store.setJSON('final/' + game.id, current, { onlyIfNew: true });
    }
  }));
  return games;
}

async function reminderGames(entries, day, seasonKey) {
  const feeds = await Promise.all(Object.keys(leagues).map(league => scoreboard(league, day, day)));
  const feed = feeds.flat().filter(game => game.day === day && inSeason(game,seasonKey) && !game.isTotal);
  const feedById = new Map(feed.map(game => [game.id, game]));
  for (const { game } of entries) {
    const event = feedById.get(game.eventId);
    if (game.isTotal && event) feedById.set(game.id, totalMarket(event));
  }
  const picked = entries.filter(entry => (feedById.get(entry.game.id)?.day ?? entry.game.day) === day);
  const pickedNba = new Set(picked.filter(entry => entry.game.league === 'nba').map(entry => entry.game.id));
  const pickedNbaByDay = new Map([[day, pickedNba]]);
  const nbaFallbackBlockedDays = new Set(picked.some(entry=>entry.game.league!=='nba')?[day]:[]);
  const bpiRanks = await basketballBpiRankings(feed);
  const scheduled = featured(feed, pickedNbaByDay, { includeStartedNba: true, bpiRanks, nbaFallbackBlockedDays })
    .filter(game => game.league === 'nba' && ['live', 'final'].includes(game.state));
  const slate = new Map([...scheduled, ...featured(feed, pickedNbaByDay, { bpiRanks, nbaFallbackBlockedDays })].map(game => [game.id, game]));
  for (const entry of picked) {
    // A saved pick still counts if the score feed is missing its game.
    const live = alignGame(feedById.get(entry.game.id), entry.game);
    const game = live?.state === 'postponed' || live?.state === 'void'
      ? live : entry.final ?? live ?? { ...entry.game, state: 'unknown' };
    slate.set(entry.game.id, { ...game, picks: entry.picks, homeLine: entry.line });
  }
  return [...slate.values()].filter(game => game.timeKnown && !['void', 'postponed'].includes(game.state));
}

async function deliver(store, keys, device, subject, alert, now, send) {
  return deliverUpdates(store, keys, device, subject, [alert], now, send, alert.kind);
}

async function deliverUpdates(store, keys, device, subject, alerts, now, send, legacyKind) {
  const { type } = alerts[0];
  const id = deliveryKey(device, subject + '/' + type);
  const receipt = await store.getWithMetadata(id, { type: 'json' });
  // Older Cover watch receipts recorded delivery as a boolean.
  const sentKinds = receipt?.data.kinds ?? (receipt?.data.done ? [legacyKind] : []);
  const pending = alerts.filter(alert => !sentKinds.includes(alert.kind));
  if (!pending.length) return true;
  if (receipt && receipt.data.claimedAt > now - 2 * fiveMinutes) return false;
  const current = await store.get(device.key, { type: 'json' });
  if (current?.id !== device.id || (type !== 'milestone' && !current.preferences[type])) return;
  const condition = receipt ? { onlyIfMatch: receipt.etag } : { onlyIfNew: true };
  const groupState = legacyKind ? { kinds: sentKinds } : {};
  const claim = await store.setJSON(id, { ...groupState, claimedAt: now }, condition);
  if (!claim.modified) return;

  const alert = pending.at(-1);
  const hasOvertime = pending.some(update => update.kind === 'overtime');
  const hasCoverWatch = pending.some(update => update.kind === 'cover-watch');
  const title = hasOvertime && hasCoverWatch ? 'Overtime cover watch.' : pending[0].title;
  const navigate = origin + (alert.gameId ? '/#pick-' + encodeURIComponent(alert.gameId) : '/');
  const tag = subject + '-' + type + (hasOvertime ? '-overtime' : '');
  const lines = [...new Set(pending.map(update => update.body))];
  const coverLine = pending.find(update => update.kind === 'cover-watch')?.body;
  const body = alertBody(lines.join(' '), coverLine, lines.length > 1 ? 'Multiple updates. Open Fripp for details.' : lines[0]);
  const notification = { title, body, navigate, tag };
  try {
    await send(current.subscription, JSON.stringify({ web_push: 8030, notification }), {
      timeout: 4000, TTL: alert.ttl ?? (alert.type === 'settled' ? 3600 : 300),
      urgency: 'high',
      vapidDetails: { subject: origin, ...keys },
    });
  } catch (error) {
    if (![404, 410].includes(error.statusCode)) {
      console.warn('Alert delivery failed:', error.statusCode ?? error.name);
      await store.setJSON(id, { ...groupState, claimedAt: 0 }, { onlyIfMatch: claim.etag });
      return;
    }
  }
  const done = legacyKind ? { kinds: [...sentKinds, ...pending.map(update => update.kind)] } : { done: true };
  const completed = await store.setJSON(id, done, { onlyIfMatch: claim.etag });
  return completed.modified;
}

async function actionReportHeadline(store, player, day, { style, headlines }) {
  const key = 'action-report-copy/' + encodeURIComponent(player) + '/' + style;
  // Reserve one choice per player and scenario so devices and retries agree.
  for (let attempt = 0; attempt < 3; attempt++) {
    const previous = await store.getWithMetadata(key, { type: 'json' });
    if (previous?.data.day >= day) return headlines[previous.data.index % headlines.length];
    const index = ((previous?.data.index ?? -1) + 1) % headlines.length;
    const condition = previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true };
    const saved = await store.setJSON(key, { day, index }, condition);
    if (saved.modified) return headlines[index];
  }
  return headlines[0];
}

async function deliverMatchedBatch(store, keys, device, opponent, matches, now, send) {
  const key = 'matched-batch/' + device.id + '/' + opponent;
  const previous = await store.getWithMetadata(key, { type: 'json' });
  const { through = 0, pendingUntil } = previous?.data ?? {};
  const unreported = matches.filter(match => match.at > through);
  if (!unreported.length) return;

  // Keep a fixed cutoff so a retry and the next batch remain separate.
  const until = pendingUntil ?? Math.min(...unreported.map(match => match.at)) + fiveMinutes;
  if (until > now) return;
  let etag = previous?.etag;
  if (!pendingUntil) {
    const saved = await store.setJSON(key, { through, pendingUntil: until },
      etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    if (!saved.modified) return;
    etag = saved.etag;
  }

  const batch = unreported.filter(match => match.at <= until).sort((a, b) => a.at - b.at);
  if (batch.length) {
    const subject = 'matched-' + opponent + '-' + until;
    const delivered = await deliver(store, keys, device, subject, matchedPickAlert(opponent, batch), now, send);
    if (!delivered) return;
  }
  await store.setJSON(key, { through: until }, { onlyIfMatch: etag });
}

export async function runAlerts(store, gamesStore, now = Date.now(), send = (...args) => webPush.sendNotification(...args),
  { liveOnly = false } = {}) {
  const { blobs } = await store.list({ prefix: 'device/' });
  const devices = (await Promise.all(blobs.map(async ({ key }) => {
    const record = await store.get(key, { type: 'json' });
    return record && (!liveOnly || record.preferences.inGame) && { ...record, key };
  }))).filter(Boolean);
  if (!devices.length && liveOnly) return;
  const allEntries = await readGames(gamesStore, now);
  const entries = allEntries.filter(({ game, picks }) =>
    Object.keys(picks).length && Date.parse(game.start) >= now - finalWindow);
  const day = dayOf(now);
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  const reminderDevices = liveOnly ? [] : devices.filter(device => device.preferences.lastChance);
  const seasonKey = await ledgerKey(gamesStore,now);
  const [current, allGames] = await Promise.all([
    currentGames(entries, devices, now, store, liveOnly),
    reminderDevices.length ? reminderGames(entries, day, seasonKey).catch(error => {
      console.warn('Pick reminder slate unavailable:', error.name);
      return [];
    }) : [],
  ]);
  const slate = allGames.filter(game => inSeason(game,seasonKey));
  const windows = Map.groupBy(slate, game => pickReminderWindow(game, weekday));
  const jobs = [];
  if (!liveOnly) {
    try {
      const lifetime = seasonKey === originalKey ? allEntries : [
        ...Object.values(await gamesStore.get(originalKey, { type: 'json' }) ?? {}), ...allEntries,
      ];
      const reached = reachedMilestones(lifetime, allEntries, now);
      for (const { device, alert } of await milestoneJobs(store, reached, devices, now)) {
        jobs.push(keys => deliver(store, keys, device, 'milestone-' + alert.id, alert, now, send));
      }
    } catch (error) {
      console.warn('Milestone check failed:', error.name);
    }
  }
  for (const device of devices) {
    const matchesByOpponent = new Map();
    const inGameGroups = new Map();
    const settledGroups = new Map();
    for (const entry of entries) {
      const game = current.get(entry.game.id);
      const eventId = entry.game.eventId ?? entry.game.id;
      if (liveOnly) {
        const alerts = inGameAlerts(entry, game, device);
        for (const alert of alerts) {
          const group = alert.kind === 'overtime' || alert.kind === 'cover-watch' ? 'late-game' : alert.kind;
          const key = eventId + '/' + group;
          if (!inGameGroups.has(key)) inGameGroups.set(key, { eventId, group, alerts: [] });
          inGameGroups.get(key).alerts.push(alert);
        }
        continue;
      }
      for (const alert of gameAlerts(entry, game, device, now)) {
        if (!settledGroups.has(eventId)) settledGroups.set(eventId, []);
        settledGroups.get(eventId).push(alert);
      }
      if (!device.preferences.matched) continue;
      for (const match of matchedPicks(entry, game, device, now)) {
        if (!matchesByOpponent.has(match.opponent)) matchesByOpponent.set(match.opponent, []);
        matchesByOpponent.get(match.opponent).push(match);
      }
    }
    for (const [eventId, alerts] of settledGroups) {
      const merged = alerts.length > 1 ? {
        ...alerts[0],
        title: 'Your bets settled.',
        body: alertBody([...new Set(alerts.map(alert => alert.body))].join(' '), alerts.length + ' bets settled. Open Fripp for the results.'),
        gameId: eventId,
      } : { ...alerts[0], gameId: eventId };
      jobs.push(keys => deliver(store, keys, device, eventId, merged, now, send));
    }
    for (const { eventId, group, alerts } of inGameGroups.values()) {
      if (group === 'late-game') {
        // Share one receipt for overtime and Cover watch across spread and total picks.
        jobs.push(keys => deliverUpdates(store, keys, device, eventId + '/cover-watch',
          alerts, now, send, 'cover-watch'));
      } else {
        const alert = {
          ...alerts[0],
          body: alertBody([...new Set(alerts.map(update => update.body))].join(' '), 'Multiple bets in play. Open Fripp for details.'),
        };
        jobs.push(keys => deliver(store, keys, device, eventId + '/' + group, alert, now, send));
      }
    }
    for (const [opponent, matches] of matchesByOpponent) {
      jobs.push(keys => deliverMatchedBatch(store, keys, device, opponent, matches, now, send));
    }
  }
  const reportSlate = actionReportSlate(slate, now);
  for (const device of reminderDevices) {
    const report = actionReportAlert(reportSlate, device, weekday, now);
    if (report) {
      jobs.push(async keys => {
        const title = await actionReportHeadline(store, device.player, day, report);
        return deliver(store, keys, device, 'action-report-' + day, { ...report, title }, now, send);
      });
      continue;
    }
    for (const [window, games] of windows) {
      const alert = pickReminderAlert(games, device.player, window, weekday, now);
      const subject = window === 'daily' ? 'daily-' + day : 'slate-' + day + '-' + window;
      if (alert) jobs.push(keys => deliver(store, keys, device, subject, alert, now, send));
    }
  }
  if (!jobs.length) return;
  const keys = await getPushKeys(store);
  for (let index = 0; index < jobs.length; index += 16) {
    if (Date.now() - now > 23_000) break;
    await Promise.allSettled(jobs.slice(index, index + 16).map(job => job(keys)));
  }
}

export default async () => {
  await runAlerts(openAlerts(), openGames());
  return new Response(null, { status: 204 });
};
