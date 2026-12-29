import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMatchLockedPick, hasRetainedLock, isMatched, matchLockRule, unmatchedSpread } from '../netlify/lib/spread-lock.mjs';

const now = Date.parse('2026-12-26T15:00:00Z');
const game = { id: 'nfl:123', league: 'nfl', day: '2026-12-27', start: '2026-12-27T18:00:00Z', state: 'pre', timeKnown: true, homeLine: -3, home: {id: '1'}, away: {id: '2'} };
const legacy = { game, week: '2026-12-24', line: -3, lockedAt: '2026-12-25T18:00:00Z', picks: { A: 'home' }, pickTimes: { A: now - 10000 } };
function save(existing, player, side, homeLine, submittedLine = homeLine, at = now) {
  return applyMatchLockedPick(existing, { game: { ...game, homeLine }, week: '2026-12-24', player, side, submittedLine, now: at });
}

test('rollout depends on scheduled game day; legacy totals and soccer excluded', () => {
  assert.equal(matchLockRule({ ...game, day: '2026-12-26' }), false);
  assert.equal(matchLockRule(game), true);
  assert.equal(matchLockRule({ ...game, day: '2027-03-01' }), true);
  assert.equal(matchLockRule({ ...game, isTotal: true }), false);
  assert.equal(matchLockRule({ ...game, league: 'ucl' }), false);
});
test('existing Sunday solo lock is read as unlocked without changing the record', () => {
  const before = structuredClone(legacy);
  assert.equal(unmatchedSpread(legacy, game, now), true);
  assert.deepEqual(legacy, before);
  assert.equal(unmatchedSpread(legacy, {...game, day:'2026-12-26'}, now), false);
  assert.equal(unmatchedSpread({...legacy, final: game}, game, now), false);
  assert.equal(unmatchedSpread(legacy, {...game, state:'live'}, now), false);
});
test('first pick and additional same-side picks never lock; preserve pick timestamps', () => {
  const first = save(null, 'A', 'home', -3);
  assert.equal(first.lockedAt, null);
  const same = save(first, 'B', 'home', -4, -4, now+100);
  assert.equal(same.lockedAt, null);
  assert.equal(same.line, -4);
  assert.deepEqual(same.picks, { A: 'home', B: 'home' });
  assert.equal(same.pickTimes.A, now);
});
test('first opposing pick uses the fresh market, not legacy solo quote', () => {
  const matched = save(legacy, 'B', 'away', -4);
  assert.equal(matched.line, -4);
  assert.equal(matched.lockedAt, new Date(now).toISOString());
  assert.deepEqual(matched.picks, { A: 'home', B: 'away' });
  assert.equal(matched.pickTimes.A, legacy.pickTimes.A);
  assert.equal(isMatched(matched.picks), true);
  assert.equal(unmatchedSpread(matched, game, now), false);
});
test('stale quote or unavailable spread fails without modifying existing pick', () => {
  const before = structuredClone(legacy);
  assert.throws(() => save(legacy, 'B', 'away', -4, -3), { status: 409 });
  assert.throws(() => save(legacy, 'B', 'away', null, -3), { status: 409 });
  assert.deepEqual(legacy, before);
});
test('switching to the same side releases the spread, preserves selections and reprices to market', () => {
  const first = save(legacy, 'B', 'away', -4);
  const switched = save(first, 'B', 'home', -5, -4);
  assert.deepEqual(switched.picks, { A: 'home', B: 'home' });
  assert.equal(switched.line, -5);
  assert.equal(switched.lockedAt, null);
  assert.equal(switched.matchedLock, false);
  assert.equal(hasRetainedLock(switched), false);
  assert.equal(unmatchedSpread(switched, game, now), true);
  const cleared = save(switched, 'A', null, -6);
  assert.deepEqual(cleared.picks, { B: 'home' });
  assert.equal(cleared.line, -6);
});
test('last opposing player clearing releases the line, and rematching locks the new quote', () => {
  const first = save(legacy, 'B', 'away', -4);
  const one = save(first, 'A', null, -6);
  assert.deepEqual(one.picks, { B: 'away' });
  assert.equal(one.pickTimes.B, first.pickTimes.B);
  assert.equal(one.line, -6);
  assert.equal(one.lockedAt, null);
  assert.equal(hasRetainedLock(one), false);
  assert.equal(unmatchedSpread(one, game, now), true);
  assert.throws(() => save(one, 'C', 'home', -7, -4), {status:409});
  const rematched = save(one, 'C', 'home', -7, -7, now+100);
  assert.deepEqual(rematched.picks, { B: 'away', C: 'home' });
  assert.equal(rematched.line, -7);
  assert.equal(rematched.lockedAt, new Date(now+100).toISOString());
  assert.equal(rematched.matchedLock, true);
  assert.equal(save(one, 'B', null, -6), null);
});
test('remaining opposing picks preserve the original lock when someone clears or switches', () => {
  const first = save(legacy, 'B', 'away', -4);
  const three = save(first, 'C', 'home', -6, -4);
  const cleared = save(three, 'A', null, -7);
  assert.deepEqual(cleared.picks, { B: 'away', C: 'home' });
  assert.equal(cleared.line, -4);
  assert.equal(cleared.lockedAt, first.lockedAt);
  const switched = save(three, 'A', 'away', -7, -4);
  assert.equal(switched.line, -4);
  assert.equal(switched.lockedAt, first.lockedAt);
  assert.equal(hasRetainedLock(switched), true);
});
test('old same-side retained locks are read as unlocked before start, never after start', () => {
  const old = { ...legacy, matchedLock: true, picks: { A: 'home', B: 'home' } };
  const before = structuredClone(old);
  assert.equal(unmatchedSpread(old, game, now), true);
  assert.deepEqual(old, before);
  assert.equal(unmatchedSpread(old, {...game, state:'live'}, now), false);
  assert.equal(unmatchedSpread(old, game, Date.parse(game.start)), false);
  assert.equal(unmatchedSpread({...old, final:game}, game, now), false);
  const rematched = save(old, 'C', 'away', -7, -7, now+100);
  assert.equal(rematched.line, -7);
  assert.equal(rematched.lockedAt, new Date(now+100).toISOString());
});
test('legacy empty permanent-lock entry is unlocked and never reserves the old quote', () => {
  const empty = { ...legacy, matchedLock: true, picks: {}, pickTimes: {} };
  const before = structuredClone(empty);
  assert.equal(hasRetainedLock(empty), false);
  assert.equal(unmatchedSpread(empty, game, now), true);
  assert.deepEqual(empty, before);
  assert.throws(() => save(empty, 'C', 'home', -6, -3), {status:409});
  const joined = save(empty, 'C', 'home', -6);
  assert.equal(joined.line, -6);
  assert.equal(joined.lockedAt, null);
  assert.equal(joined.matchedLock, false);
});
test('never-matched picks can still clear or switch, including clearing without an available quote', () => {
  assert.equal(save(legacy, 'A', null, null), null);
  const switched = save(legacy, 'A', 'away', -4);
  assert.deepEqual(switched.picks, { A: 'away' });
  assert.equal(switched.lockedAt, null);
  assert.equal(switched.matchedLock, false);
  const same = save(legacy, 'B', 'home', -3);
  const remaining = save(same, 'A', null, null);
  assert.deepEqual(remaining.picks, { B: 'home' });
  assert.equal(remaining.lockedAt, null);
});
test('existing matched Sunday wager from prior deployment retains exact spread and timestamp', () => {
  const prior = { ...legacy, picks: { A: 'home', B: 'away' } };
  assert.equal(unmatchedSpread(prior, game, now), false);
  assert.equal(save(prior, 'A', 'home', -4), prior);
  const one = save(prior, 'A', null, -4);
  assert.deepEqual(one.picks, { B: 'away' });
  assert.equal(one.matchedLock, false);
  assert.equal(one.line, -4);
  const empty = save(one, 'B', null, -6);
  assert.equal(empty, null);
});
test('compare-and-swap retry releases a concurrent match when its last opponent clears', () => {
  const matched = save(legacy, 'B', 'away', -4);
  assert.equal(save(legacy, 'A', null, -4), null);
  const retried = save(matched, 'A', null, -5);
  assert.deepEqual(retried.picks, { B: 'away' });
  assert.equal(retried.line, -5);
  assert.equal(retried.matchedLock, false);
});
test('missing market does not prevent a clear; remaining unmatched picks cannot match a stale quote', () => {
  const matched = save(legacy, 'B', 'away', -4);
  const three = save(matched, 'C', 'away', null, -4);
  assert.equal(three.line, -4);
  assert.equal(three.lockedAt, matched.lockedAt);
  const one = save(three, 'A', null, null);
  assert.equal(one.lockedAt, null);
  assert.equal(one.matchedLock, false);
  assert.equal(unmatchedSpread(one, game, now), true);
  assert.throws(() => save(one, 'D', 'home', null, -4), {status:409});
  const empty = save(save(one, 'B', null, null), 'C', null, null);
  assert.equal(empty, null);
});
