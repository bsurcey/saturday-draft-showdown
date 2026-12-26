// Spread policy transition is scoped to the scheduled game date, not the date a pick is saved.
export function matchLockRule(game) {
  return !game.isTotal && game.league !== 'ucl' && game.day >= '2026-12-27';
}

export function isMatched(picks) {
  const sides = Object.values(picks ?? {});
  return sides.includes('home') && sides.includes('away');
}

const conflict = message => Object.assign(new Error(message), { status: 409 });

// Called inside the ledger's compare-and-swap update, including on retries.
// The aligned feed and submitted spread are in the saved entry's team order.
export function applyMatchLockedPick(existing, { game, week, player, side, submittedLine, now }) {
  const before = existing?.picks ?? {};
  const previous = before[player] ?? null;
  const matched = isMatched(before);
  if (matched && previous && previous !== side) {
    throw conflict('This pick is matched and cannot be changed or cleared.');
  }
  if (previous === side) return existing;

  const line = matched ? existing.line : game.homeLine;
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
  if (!Object.keys(picks).length) return null;

  const lockedAt = matched ? existing.lockedAt : isMatched(picks) ? new Date(now).toISOString() : null;
  return {
    ...(existing ?? { game, week }),
    // Keep a finite snapshot for historical solo-pick stats when the feed has no line.
    // The board always displays the actual current market for unmatched future picks.
    line: Number.isFinite(line) ? line : existing?.line ?? null,
    lockedAt,
    picks,
    pickTimes,
  };
}

// Read-only interpretation of legacy solo picks on or after the rollout date.
export function unmatchedSpread(entry, game, now) {
  return matchLockRule(game) && !entry.final && !isMatched(entry.picks)
    && ((game.state === 'pre' && !game.timeKnown)
      || (['pre', 'unknown'].includes(game.state) && Date.parse(game.start) > now));
}
