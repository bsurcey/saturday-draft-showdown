import webPush from 'web-push';
import { finalWindow, fiveMinutes, gameAlerts, openAlerts, openGames, opposingCount, readGames } from '../lib/alerts.mjs';
import { scoreboard, summary } from '../lib/espn.mjs';
import { alignGame, dayOf, result } from '../lib/ledger.mjs';
import { getPushKeys } from '../lib/push.mjs';

const origin = 'https://sparkling-gumption-3bcec8.netlify.app';
const isFinal = game => ['final', 'void'].includes(game?.state);

async function currentGames(entries, subscribers, now, store) {
  const games = new Map();
  const pending = [];
  const feeds = new Map();
  const wantsReminders = subscribers.some(({ preferences }) => preferences.starting || preferences.lastChance);
  const settledPlayers = new Set(subscribers.filter(record => record.preferences.settled).map(record => record.player));

  await Promise.all(entries.map(async entry => {
    const { game, picks, final } = entry;
    if (final) {
      games.set(game.id, final);
      return;
    }
    const elapsed = now - Date.parse(game.start);
    const interestedInFinal = elapsed >= 0 && Object.entries(picks).some(([player, side]) =>
      settledPlayers.has(player) && opposingCount(picks, side));
    if (!interestedInFinal && !(wantsReminders && elapsed >= -3 * fiveMinutes && elapsed < 0)) return;

    const cached = interestedInFinal && await store.get('final/' + game.id, { type: 'json' });
    if (cached) {
      games.set(game.id, cached);
      return;
    }
    pending.push(entry);
    const key = game.league + '/' + game.day;
    if (!feeds.has(key)) feeds.set(key, scoreboard(game.league, game.day, dayOf(now)).catch(() => []));
  }));

  const feedsByGame = new Map((await Promise.all(feeds.values())).flat().map(game => [game.id, game]));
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

async function deliver(store, keys, device, entry, alert, now, send) {
  const id = ['delivery', device.id, entry.game.id, alert.type].join('/');
  const receipt = await store.getWithMetadata(id, { type: 'json' });
  if (receipt && (receipt.data.done || receipt.data.claimedAt > now - 2 * fiveMinutes)) return;
  const current = await store.get(device.key, { type: 'json' });
  if (current?.id !== device.id || !current.preferences[alert.type]) return;
  const condition = receipt ? { onlyIfMatch: receipt.etag } : { onlyIfNew: true };
  const claim = await store.setJSON(id, { claimedAt: now }, condition);
  if (!claim.modified) return;

  const { title, body } = alert;
  const notification = { title, body, navigate: origin + '/', tag: entry.game.id + '-' + alert.type };
  try {
    await send(current.subscription, JSON.stringify({ web_push: 8030, notification }), {
      timeout: 4000, TTL: alert.type === 'settled' ? 3600 : 300, urgency: 'high',
      vapidDetails: { subject: origin, ...keys },
    });
  } catch (error) {
    if (![404, 410].includes(error.statusCode)) {
      console.warn('Alert delivery failed:', error.statusCode ?? error.name);
      await store.setJSON(id, { claimedAt: 0 }, { onlyIfMatch: claim.etag });
      return;
    }
  }
  await store.setJSON(id, { done: true }, { onlyIfMatch: claim.etag });
}

export async function runAlerts(store, gamesStore, now = Date.now(), send = (...args) => webPush.sendNotification(...args)) {
  const { blobs } = await store.list({ prefix: 'device/' });
  const devices = (await Promise.all(blobs.map(async ({ key }) => {
    const record = await store.get(key, { type: 'json' });
    return record && { ...record, key };
  }))).filter(Boolean);
  if (!devices.length) return;
  const entries = (await readGames(gamesStore)).filter(({ game, picks }) =>
    Object.keys(picks).length && Date.parse(game.start) >= now - finalWindow);
  const current = await currentGames(entries, devices, now, store);
  const jobs = devices.flatMap(device => entries.flatMap(entry =>
    gameAlerts(entry, current.get(entry.game.id), device, now).map(alert => ({ device, entry, alert }))));
  if (!jobs.length) return;
  const keys = await getPushKeys(store);
  for (let index = 0; index < jobs.length; index += 16) {
    if (Date.now() - now > 23_000) break;
    await Promise.allSettled(jobs.slice(index, index + 16).map(({ device, entry, alert }) =>
      deliver(store, keys, device, entry, alert, now, send)));
  }
}

export default async () => {
  await runAlerts(openAlerts(), openGames());
  return new Response(null, { status: 204 });
};
