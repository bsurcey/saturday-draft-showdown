// Spread policy transition is scoped to the scheduled game date, not the date a pick is saved.
export function matchLockRule(game) {
  return !game.isTotal && game.league !== 'ucl' && game.day >= '2026-12-27';
}

export function isMatched(picks) {
  const sides = Object.values(picks ?? {});
  return sides.includes('home') && sides.includes('away');
}

// Retain the matched spread as long as any picks remain. Old lock-only entries
// from the permanent-lock rollout are interpreted as unlocked without rewriting data.
// Legacy solo entries may have lockedAt but never created an opposing wager.
export function hasRetainedLock(entry) {
  return !!entry && Object.keys(entry.picks ?? {}).length > 0
    && (entry.matchedLock === true || isMatched(entry.picks));
}

const conflict = message => Object.assign(new Error(message), { status: 409 });

// Called inside the ledger's compare-and-swap update, including on retries.
// The aligned feed and submitted spread are in the saved entry's team order.
export function applyMatchLockedPick(existing, { game, week, player, side, submittedLine, now }) {
  const before = existing?.picks ?? {};
  const previous = before[player] ?? null;
  const locked = hasRetainedLock(existing);
  if (previous === side) return existing;

  const line = locked ? existing.line : game.homeLine;
  if (side && (!Number.isFinite(line) || !Number.isFinite(submittedLine) || line !== submittedLine)) {
    throw conflict('The spread changed. Check the updated line and pick again.');
  }

  const picks = { ...before };
  const pickTimes = { ...existing?.pickTimes };
  if (side) {
    picks[player] = side;
    pickTimes[player] = now;
  } else {
    delete picks[player];
    delete pickTimes[player];
  }
  const matchedLock = locked || isMatched(picks);
  // The last player clearing releases the line. The caller deletes the empty entry.
  if (!Object.keys(picks).length) return null;

  const lockedAt = locked ? existing.lockedAt : matchedLock ? new Date(now).toISOString() : null;
  return {
    ...(existing ?? { game, week }),
    // Keep a finite snapshot for historical solo-pick stats when the feed has no line.
    // The board shows the current market before a match and again after all picks clear.
    line: Number.isFinite(line) ? line : existing?.line ?? null,
    lockedAt,
    matchedLock,
    picks,
    pickTimes,
  };
}

// Read-only interpretation of never-matched and legacy lock-only future entries.
export function unmatchedSpread(entry, game, now) {
  return matchLockRule(game) && !entry.final && !hasRetainedLock(entry)
    && ((game.state === 'pre' && !game.timeKnown)
      || (['pre', 'unknown'].includes(game.state) && Date.parse(game.start) > now));
}
