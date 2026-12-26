import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMatchLockedPick, isMatched, matchLockRule, unmatchedSpread } from '../netlify/lib/spread-lock.mjs';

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
test('matched picks cannot clear or switch; existing matched line never reprices', () => {
  const matched = save(legacy, 'B', 'away', -4);
  assert.throws(() => save(matched, 'A', null, -5), { status: 409 });
  assert.throws(() => save(matched, 'B', 'home', -5, -4), { status: 409 });
  const next = save(matched, 'C', 'home', -5, -4, now+200);
  assert.equal(next.line, -4);
  assert.equal(next.lockedAt, matched.lockedAt);
  assert.throws(() => save(next, 'C', null, -5), { status: 409 });
  assert.deepEqual(next.picks, { A: 'home', B: 'away', C: 'home' });
});
test('unmatched picks can clear and switch, including clearing with no available quote', () => {
  assert.equal(save(legacy, 'A', null, null), null);
  const switched = save(legacy, 'A', 'away', -4);
  assert.deepEqual(switched.picks, { A: 'away' });
  assert.equal(switched.lockedAt, null);
  const same = save(legacy, 'B', 'home', -3);
  const remaining = save(same, 'A', null, null);
  assert.deepEqual(remaining.picks, { B: 'home' });
  assert.equal(remaining.lockedAt, null);
});
test('existing matched legacy Sunday wager retains exact spread and timestamp', () => {
  const prior = { ...legacy, picks: { A: 'home', B: 'away' } };
  assert.equal(unmatchedSpread(prior, game, now), false);
  assert.equal(save(prior, 'A', 'home', -4), prior);
  assert.throws(() => save(prior, 'A', null, -4), { status: 409 });
  const joined = save(prior, 'C', 'away', -4, -3);
  assert.equal(joined.line, -3);
  assert.equal(joined.lockedAt, prior.lockedAt);
});
test('compare-and-swap retry sees concurrent match before permitting a cancellation', () => {
  const matched = save(legacy, 'B', 'away', -4);
  // A clear could have succeeded on the old snapshot; retry on the latest must reject it.
  assert.equal(save(legacy, 'A', null, -4), null);
  assert.throws(() => save(matched, 'A', null, -4), { status: 409 });
});
