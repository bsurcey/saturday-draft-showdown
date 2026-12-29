// Spread policy transition is scoped to the scheduled game date, not the date a pick is saved.
export function matchLockRule(game) {
  return !game.isTotal && game.league !== 'ucl' && game.day >= '2026-12-27';
}

export function isMatched(picks) {
  const sides = Object.values(picks ?? {});
  return sides.includes('home') && sides.includes('away');
}

// A spread is retained only while actual opposing selections remain.
// Old matchedLock markers on unmatched entries no longer reserve a quote.
export function hasRetainedLock(entry) {
  return !!entry && isMatched(entry.picks);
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
  const matchedLock = isMatched(picks);
  // The caller deletes an empty entry. Any remaining same-side picks follow market.
  if (!Object.keys(picks).length) return null;

  const lockedAt = matchedLock ? (locked ? existing.lockedAt : new Date(now).toISOString()) : null;
  const nextLine = matchedLock ? line : game.homeLine;
  return {
    ...(existing ?? { game, week }),
    // Keep a finite snapshot for historical solo-pick stats when the feed has no line.
    // Unmatched picks display the current market even when a saved snapshot exists.
    line: Number.isFinite(nextLine) ? nextLine : existing?.line ?? null,
    lockedAt,
    matchedLock,
    picks,
    pickTimes,
  };
}

// Read-only interpretation of unmatched future entries, including old retained locks.
export function unmatchedSpread(entry, game, now) {
  return matchLockRule(game) && !entry.final && !hasRetainedLock(entry)
    && ((game.state === 'pre' && !game.timeKnown)
      || (['pre', 'unknown'].includes(game.state) && Date.parse(game.start) > now));
}
