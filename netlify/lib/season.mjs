import { groupStats, offshoreNotes, result, summarize, transactionHistory, weekOf } from './ledger.mjs';

// 2 a.m. Eastern for announcements. Midnight after Selection Sunday is EDT.
export const cutoff = Date.parse('2027-03-15T00:00:00-04:00');
export const archiveKey = 'archive/2026-27';
export const originalKey = 'games-v2';
export const nextKey = 'games-after-2027-03-15';
export function phase(now) {
  if (now >= cutoff) return 'settlement';
  if (now >= Date.parse('2027-03-08T02:00:00-05:00')) return 'week';
  if (now >= Date.parse('2027-02-15T02:00:00-05:00')) return 'month';
  if (now >= Date.parse('2026-12-13T02:00:00-05:00')) return 'announce';
  return null;
}

// The presence of a complete, write-once archive is the season switch.
// No reset ever overwrites the previous ledger.
export async function ledgerKey(store, now) {
  return now >= cutoff && await store.getMetadata(archiveKey) ? nextKey : originalKey;
}
export function inSeason(game, key) {
  const start = Date.parse(game.start);
  return key === originalKey ? start < cutoff : start >= cutoff;
}
export function pendingCount(entries) {
  return entries.filter(e => new Set(Object.values(e.picks)).size > 1 &&
    (!e.final || !['final','void'].includes(e.final.state) || !result(e.final,e.line))).length;
}
export function snapshot(data, now) {
  const entries = Object.values(data);
  const games = new Map();
  const transactions = transactionHistory(entries,games);
  const summary = summarize(entries,games,weekOf(now));
  return { archivedAt: new Date(now).toISOString(), archivedBy: 'Brad',
    ...summary, transactions, stats: groupStats(entries,games), notes: offshoreNotes(transactions,entries) };
}
