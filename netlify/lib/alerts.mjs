import { getStore } from '@netlify/blobs';
import { result, stake } from './ledger.mjs';

export const defaults = { matched: true, settled: true, starting: false, lastChance: false };
export const openAlerts = () => getStore({ name: 'fripp-alerts', consistency: 'strong' });
export const openGames = () => getStore({ name: 'fripp-points', consistency: 'strong' });
export const readGames = async store => Object.values(await store.get('games-v2', { type: 'json' }) ?? {});
export const fiveMinutes = 5 * 60_000;
export const finalWindow = 12 * 60 * 60_000;

export function opposingCount(picks, side) {
  const opposite = side === 'home' ? 'away' : 'home';
  return side ? Object.values(picks).filter(pick => pick === opposite).length : 0;
}

export function enrollmentBaseline(entries, player, now) {
  return entries.reduce((baseline, { game, picks, final }) => {
    if (Date.parse(game.start) < now - finalWindow) return baseline;
    const opponents = opposingCount(picks, picks[player]);
    if (opponents) baseline.matched.push(game.id);
    if (opponents && final) baseline.settled.push(game.id);
    return baseline;
  }, { matched: [], settled: [] });
}

export function gameAlerts(entry, current, subscriber, now) {
  const { game, picks, line } = entry;
  const { player, preferences, baseline } = subscriber;
  const side = picks[player];
  const opponents = opposingCount(picks, side);
  const name = game.away.name + ' at ' + game.home.name;
  const remaining = Date.parse(current?.start ?? game.start) - now;
  const alerts = [];
  const outcome = current && ['final', 'void'].includes(current.state) ? result(current, line) : null;
  if (outcome) {
    if (opponents && preferences.settled && !baseline.settled.includes(game.id) && remaining >= -finalWindow) {
      const amount = '$' + opponents * stake;
      const summary = outcome === 'push' ? 'Push · $0' : outcome === side ? 'Won · +' + amount : 'Lost · −' + amount;
      alerts.push({ type: 'settled', title: 'Bet settled', body: name + ' · ' + summary });
    }
    return alerts;
  }

  if (opponents && preferences.matched && !baseline.matched.includes(game.id)
      && remaining >= -fiveMinutes && (!current || ['pre', 'live'].includes(current.state))) {
    alerts.push({ type: 'matched', title: 'Bet matched', body: name + ' · Someone took the other side of your pick.' });
  }
  if (current?.state === 'pre' && current.timeKnown && remaining > 0 && remaining <= 2 * fiveMinutes) {
    if (opponents && preferences.starting) {
      alerts.push({ type: 'starting', title: 'Game about to start', body: name + ' · Your matched bet starts soon.' });
    }
    if (!side && preferences.lastChance && Object.keys(picks).length) {
      alerts.push({ type: 'lastChance', title: 'Last chance to pick', body: name + ' · Picks close at game time.' });
    }
  }
  return alerts;
}
