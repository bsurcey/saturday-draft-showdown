export const players = ['Brad', 'Jeff', 'Jason', 'Lay', 'Craig', 'Herb', 'Todd', 'Dave', 'Jayme', 'Peter', 'Spencer', 'Kiser', 'Jon'];
export const stake = 20;

const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
});
const centralHour = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hour: '2-digit', hourCycle: 'h23',
});

export const dayOf = (date) => calendar.format(new Date(date));

export function shiftDay(day, days) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function slateDay(date) {
  const day = dayOf(date);
  return Number(centralHour.format(date)) < 4 ? shiftDay(day, -1) : day;
}

export function weekOf(date) {
  const day = dayOf(date);
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  return shiftDay(day, -((weekday + 3) % 7));
}

// A total has its own lock and pairings. The ledger's two slots mean home = Over, away = Under.
export function totalMarket(game) {
  return { ...game, id: game.id + ':total', eventId: game.id, isTotal: true,
    homeLine: game.totalLine ?? null, openingHomeLine: game.openingTotal ?? null };
}

export function result(game, homeLine) {
  if (game.state === 'void') return 'push';
  if (!['live', 'final'].includes(game.state)) return null;
  if (game.league === 'ucl') {
    if (![game.home.score, game.away.score].every(Number.isFinite)) return null;
    return game.home.score === game.away.score ? 'draw'
      : game.home.score > game.away.score ? 'home' : 'away';
  }
  if (![game.home.score, game.away.score, homeLine].every(Number.isFinite)) return null;
  const margin = game.isTotal ? game.home.score + game.away.score - homeLine : game.home.score - game.away.score + homeLine;
  return margin === 0 ? 'push' : margin > 0 ? 'home' : 'away';
}

export function riskFor(entry, side) {
  if (entry.game.league === 'ucl') return Number(entry.risks?.[side] ?? entry.game.outcomeMarket?.risks?.[side] ?? 0);
  return stake;
}

export function pairAmount(entry, firstSide, secondSide, outcome) {
  if (!outcome || outcome === 'push') return 0;
  if (outcome === firstSide) return riskFor(entry, secondSide);
  if (outcome === secondSide) return -riskFor(entry, firstSide);
  return 0;
}

export function alignGame(game, original) {
  if (!game) return null;
  if (game.home.id === original.home.id && game.away.id === original.away.id) return game;
  if (game.home.id !== original.away.id || game.away.id !== original.home.id) return null;
  return {
    ...game, home: game.away, away: game.home,
    homeLine: game.isTotal ? game.homeLine : game.homeLine === null ? null : -game.homeLine,
    ...(game.outcomeMarket && { outcomeMarket: { ...game.outcomeMarket, risks: { ...game.outcomeMarket.risks, home: game.outcomeMarket.risks.away, away: game.outcomeMarket.risks.home }, prices: { ...game.outcomeMarket.prices, home: game.outcomeMarket.prices.away, away: game.outcomeMarket.prices.home } } }),
    openingHomeLine: game.isTotal ? game.openingHomeLine : Number.isFinite(game.openingHomeLine) ? -game.openingHomeLine : null,
  };
}

export function gameView(entry, games) {
  return entry.final ?? alignGame(games.get(entry.game.id), entry.game)
    ?? { ...entry.game, state: 'unknown', detail: 'Score update unavailable' };
}

export function groupStats(entries, games) {
  const stats = Object.fromEntries(players.map(name => [name, {
    name, games: 0, underdogs: 0, underdogWins: 0, favorites: 0, favoriteWins: 0,
    home: 0, homeWins: 0, road: 0, roadWins: 0,
  }]));
  let totalWagers = 0;
  for (const entry of entries) {
    const picks = Object.entries(entry.picks ?? {}).filter(([name, side]) => stats[name]
      && (entry.game.league === 'ucl' ? ['home', 'draw', 'away'].includes(side) : ['home', 'away'].includes(side)));
    const pairs = picks.flatMap((pick, index) => picks.slice(index + 1)
      .filter(other => other[1] !== pick[1]).map(other => [pick, other]));
    totalWagers += pairs.length;
    const outcome = entry.final ? result(gameView(entry, games), entry.line) : null;
    for (const [name, side] of picks) {
      const row = stats[name];
      const won = outcome && outcome !== 'push' && outcome === side;
      row.games += 1;
      if (entry.game.isTotal) continue;
      if (side === 'home') { row.home += 1; if (won) row.homeWins += 1; }
      else if (side === 'away') { row.road += 1; if (won) row.roadWins += 1; }
      const favorite = Number.isFinite(entry.line) ? entry.line < 0 ? 'home' : entry.line > 0 ? 'away' : null : null;
      if (side === favorite) { row.favorites += 1; if (won) row.favoriteWins += 1; }
      else if (favorite && side !== 'draw') { row.underdogs += 1; if (won) row.underdogWins += 1; }
    }
  }
  const totalDollars = entries.reduce((sum, entry) => {
    const picks = Object.entries(entry.picks ?? {});
    return sum + picks.reduce((n, [name, side], i) => n + picks.slice(i + 1)
      .filter(([, other]) => side !== other)
      .reduce((m, [, other]) => m + (entry.game.league === 'ucl' ? riskFor(entry, side) + riskFor(entry, other) : stake), 0), 0);
  }, 0);
  return { totalWagers, totalDollars, players: Object.values(stats) };
}

export function transactionHistory(entries, games) {
  const transactions = [];
  for (const entry of entries) {
    if (!entry.final) continue;
    const game = gameView(entry, games);
    const outcome = result(game, entry.line);
    if (!outcome) continue;
    const picks = Object.entries(entry.picks ?? {}).filter(([name]) => players.includes(name));
    for (let i = 0; i < picks.length; i++) for (let j = i + 1; j < picks.length; j++) {
      const [[firstPlayer, firstSide], [secondPlayer, secondSide]] = [picks[i], picks[j]];
      if (firstSide === secondSide) continue;
      transactions.push({
        ...(game.isTotal && { isTotal: true }), id: `${game.id}:${firstPlayer}:${secondPlayer}`,
        league: game.id.split(':')[0], start: game.start, day: game.day ?? dayOf(game.start),
        away: game.away.abbr, home: game.home.abbr, line: entry.line,
        homePlayer: firstPlayer, awayPlayer: secondPlayer,
        homeAmount: pairAmount(entry, firstSide, secondSide, outcome),
        firstSide, secondSide, firstRisk: riskFor(entry, firstSide), secondRisk: riskFor(entry, secondSide),
      });
    }
  }
  return transactions.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}

export function offshoreNotes(transactions, entries) {
  const rivalries = new Map();
  const matchups = new Map();
  const sports = new Map();
  const days = new Map();
  const teams = new Map();
  const streaks = new Map();
  const underdogs = new Map(players.map(name => [name, { name, wins: 0, losses: 0 }]));
  for (const bet of transactions) {
    const { id, homePlayer, awayPlayer, homeAmount } = bet;
    const [first, second] = [homePlayer, awayPlayer].sort();
    const pairKey = first + '/' + second;
    const pair = rivalries.get(pairKey) ?? { first, second, count: 0, firstWins: 0, secondWins: 0 };
    pair.count++;
    const winner = homeAmount > 0 ? homePlayer : homeAmount < 0 ? awayPlayer : null;
    if (winner === first) pair.firstWins++;
    if (winner === second) pair.secondWins++;
    rivalries.set(pairKey, pair);

    if (bet.isTotal) continue;
    const gameId = id.split(':', 2).join(':');
    const matchup = matchups.get(gameId) ?? { home: new Set(), away: new Set(), balances: new Map(), count: 0, bet };
    matchup.home.add(homePlayer);
    matchup.away.add(awayPlayer);
    matchup.count++;
    matchup.balances.set(homePlayer, (matchup.balances.get(homePlayer) ?? 0) + homeAmount);
    matchup.balances.set(awayPlayer, (matchup.balances.get(awayPlayer) ?? 0) - homeAmount);
    matchups.set(gameId, matchup);

    sports.set(bet.league, (sports.get(bet.league) ?? 0) + 1);
    const balances = days.get(bet.day) ?? new Map();
    balances.set(homePlayer, (balances.get(homePlayer) ?? 0) + homeAmount);
    balances.set(awayPlayer, (balances.get(awayPlayer) ?? 0) - homeAmount);
    days.set(bet.day, balances);
  }

  let biggestWin = null;
  let biggestLoss = null;
  let closestCover = null;
  let biggestUnderdog = null;
  let biggestUpset = null;
  let longestStreak = null;
  let longestLosingStreak = null;
  const finals = new Map(entries.filter(entry => entry.final).map(entry => [entry.game.id, entry.final]));
  for (const [gameId, { home, away, balances, bet }] of matchups) {
    const final = finals.get(gameId);
    for (const [side, picks] of [['home', home], ['away', away]]) {
      const team = final[side];
      const teamKey = bet.league + ':' + (team.id ?? bet[side]);
      const total = teams.get(teamKey) ?? {
        name: team.name ?? bet[side], abbr: team.abbr ?? bet[side], league: bet.league, count: 0, losses: 0,
      };
      total.count += picks.size;
      if ((side === 'home' ? bet.homeAmount : -bet.homeAmount) < 0) total.losses += picks.size;
      teams.set(teamKey, total);
    }

    const match = bet.away + ' vs. ' + bet.home;
    const { league } = bet;
    const lowestBalance = Math.min(...balances.values());
    if (lowestBalance < 0 && (!biggestLoss || lowestBalance < biggestLoss.amount)) {
      const names = [...balances].filter(([, amount]) => amount === lowestBalance).map(([name]) => name).sort();
      biggestLoss = { names, amount: lowestBalance, match, league };
    }
    if (!bet.homeAmount) continue;
    const homeWon = bet.homeAmount > 0;
    const winners = homeWon ? home : away;
    const opponents = homeWon ? away : home;
    const winningTeam = homeWon ? final.home : final.away;
    const winnerAbbr = winningTeam.abbr ?? (homeWon ? bet.home : bet.away);
    const winner = winningTeam.name ?? winnerAbbr;
    const names = [...winners].sort();
    const amount = opponents.size * stake;
    if (!biggestWin || amount > biggestWin.amount) biggestWin = { names, amount, match, league };

    const margin = Math.abs(final.home.score - final.away.score + bet.line);
    if (!closestCover || margin < closestCover.margin) closestCover = { winner, winnerAbbr, margin, match, league };

    for (const name of opponents) {
      const count = Math.min(streaks.get(name) ?? 0, 0) - 1;
      streaks.set(name, count);
      if (!longestLosingStreak || -count > longestLosingStreak.count) longestLosingStreak = { name, count: -count };
    }
    for (const name of names) {
      const count = Math.max(streaks.get(name) ?? 0, 0) + 1;
      streaks.set(name, count);
      if (!longestStreak || count > longestStreak.count) longestStreak = { name, count };
    }

    if (bet.line === 0) continue;
    const homeUnderdog = bet.line > 0;
    const spread = Math.abs(bet.line);
    if (homeUnderdog === homeWon && (!biggestUnderdog || spread > biggestUnderdog.spread)) {
      biggestUnderdog = { winner, winnerAbbr, spread, match, league };
    }
    const losingTeam = homeWon ? final.away : final.home;
    if (homeUnderdog === homeWon && winningTeam.score > losingTeam.score
        && (!biggestUpset || spread > biggestUpset.spread)) {
      biggestUpset = { winner, winnerAbbr, spread, match, league };
    }
    for (const name of homeUnderdog ? home : away) {
      const record = underdogs.get(name);
      if (homeUnderdog === homeWon) record.wins++;
      else record.losses++;
    }
  }

  const pairs = [...rivalries.values()].sort((a, b) => b.count - a.count);
  const sportRecords = Object.fromEntries(['ncaaf', 'nfl', 'ncaam'].map(league => {
    const records = new Map(players.map(name => [name, { name, wins: 0, losses: 0 }]));
    for (const bet of transactions) {
      if (bet.league !== league || !bet.homeAmount) continue;
      const home = records.get(bet.homePlayer);
      const away = records.get(bet.awayPlayer);
      if (!home || !away) continue;
      if (bet.homeAmount > 0) { home.wins++; away.losses++; }
      else { home.losses++; away.wins++; }
    }
    const leader = [...records.values()].filter(row => row.wins + row.losses >= 10)
      .sort((a, b) => b.wins / (b.wins + b.losses) - a.wins / (a.wins + a.losses)
        || b.wins + b.losses - a.wins - a.losses || a.name.localeCompare(b.name))[0];
    return [league, leader ? { ...leader, percentage: Math.round(leader.wins / (leader.wins + leader.losses) * 100) } : null];
  }));
  const rivalry = pairs[0];
  const winRateGap = ({ firstWins, secondWins }) => Math.abs(firstWins - secondWins) / (firstWins + secondWins);
  const tightestRivalry = pairs.filter(pair => pair.count >= 10 && pair.firstWins + pair.secondWins > 0)
    .sort((a, b) => winRateGap(a) - winRateGap(b) || b.count - a.count)[0];
  const lopsided = pairs.filter(pair => pair.firstWins + pair.secondWins >= 5 && pair.firstWins !== pair.secondWins)
    .sort((a, b) => Math.abs(b.firstWins - b.secondWins) - Math.abs(a.firstWins - a.secondWins))[0];
  const bestUnderdog = [...underdogs.values()].filter(row => row.wins + row.losses >= 5 && row.wins > 0)
    .sort((a, b) => b.wins / (b.wins + b.losses) - a.wins / (a.wins + a.losses)
      || b.wins - a.wins || a.name.localeCompare(b.name))[0];
  const worstUnderdog = [...underdogs.values()].filter(row => row.wins + row.losses >= 5 && row.losses > 0)
    .sort((a, b) => a.wins / (a.wins + a.losses) - b.wins / (b.wins + b.losses)
      || b.losses - a.losses || a.name.localeCompare(b.name))[0];
  const dailyResults = [...days].sort(([a], [b]) => a.localeCompare(b)).flatMap(([day, balances]) =>
    [...balances].map(([name, amount]) => ({ day, name, amount })));
  const biggestDay = dailyResults.filter(row => row.amount > 0).sort((a, b) => b.amount - a.amount)[0];
  const worstDay = dailyResults.filter(row => row.amount < 0).sort((a, b) => a.amount - b.amount)[0];
  const balanceRuns = new Map();
  for (const { name, amount } of dailyResults) {
    const run = balanceRuns.get(name) ?? { name, balance: 0, low: 0 };
    run.balance += amount;
    run.low = Math.min(run.low, run.balance);
    balanceRuns.set(name, run);
  }
  const comeback = [...balanceRuns.values()].filter(run => run.low < 0 && run.balance > run.low)
    .map(run => ({ ...run, amount: run.balance - run.low }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name))[0];
  const activeStreak = [...streaks].filter(([, count]) => count > 0)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0];
  const activeLosingStreak = [...streaks].filter(([, count]) => count < 0)
    .map(([name, count]) => ({ name, count: -count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0];
  const mostBetGame = [...matchups.values()].sort((a, b) => b.count - a.count)[0];
  const favoriteTeam = [...teams.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0];
  const losingTeam = [...teams.values()].filter(team => team.losses > 0)
    .sort((a, b) => b.losses - a.losses || a.name.localeCompare(b.name))[0];
  const popularSport = [...sports].map(([league, count]) => ({ league, count }))
    .sort((a, b) => b.count - a.count || a.league.localeCompare(b.league))[0];

  return {
    settled: transactions.length, wagered: transactions.reduce((sum, bet) => sum + (bet.league === 'ucl' ? bet.firstRisk + bet.secondRisk : stake), 0),
    rivalry, biggestWin, biggestLoss, bestUnderdog, worstUnderdog, closestCover, lopsided,
    longestStreak, longestLosingStreak, biggestUnderdog, biggestDay, worstDay, favoriteTeam, popularSport,
    tightestRivalry, comeback, losingTeam, activeStreak, activeLosingStreak, biggestUpset, sportRecords,
    mostBetGame: mostBetGame && { match: mostBetGame.bet.away + ' vs. ' + mostBetGame.bet.home, count: mostBetGame.count, league: mostBetGame.bet.league },
  };
}

export function summarize(entries, games, week, { includeTrend = false } = {}) {
  const pairs = [];
  const standings = Object.fromEntries(players.map(name => [name, { name, settled: 0, live: 0 }]));
  const changesByPlayer = includeTrend ? Object.fromEntries(players.map(name => [name, new Map()])) : null;
  players.forEach((first, i) => {
    players.slice(i + 1).forEach(second => {
      const pair = { first, second, starting: 0, week: 0, settled: 0, live: 0, games: [] };
      for (const entry of entries) {
        if (entry.week > week || !entry.picks[first] || !entry.picks[second]
          || entry.picks[first] === entry.picks[second]) continue;
        const game = gameView(entry, games);
        const outcome = result(game, entry.line);
        const points = pairAmount(entry, entry.picks[first], entry.picks[second], outcome);
        if (entry.final && entry.week < week) pair.starting += points;
        if (entry.final && entry.week === week) pair.week += points;
        if (changesByPlayer && entry.final && outcome) {
          const day = game.day ?? dayOf(game.start);
          const firstChanges = changesByPlayer[first];
          const secondChanges = changesByPlayer[second];
          firstChanges.set(day, (firstChanges.get(day) ?? 0) + points);
          secondChanges.set(day, (secondChanges.get(day) ?? 0) - points);
        }
        if (!entry.final && outcome) pair.live += points;
        pair.games.push({
          ...(game.isTotal && { isTotal: true }), id: game.id, start: game.start, day: game.day ?? dayOf(game.start),
          away: game.away.abbr, home: game.home.abbr, settled: Boolean(entry.final && outcome),
          firstSide: entry.picks[first], secondSide: entry.picks[second], line: entry.line, state: game.state, outcome, points,
          firstRisk: riskFor(entry, entry.picks[first]), secondRisk: riskFor(entry, entry.picks[second]),
        });
      }
      pair.games.sort((a, b) => b.start.localeCompare(a.start));
      pair.settled = pair.starting + pair.week;
      pair.live += pair.settled;
      pairs.push(pair);
      standings[first].settled += pair.settled;
      standings[first].live += pair.live;
      standings[second].settled -= pair.settled;
      standings[second].live -= pair.live;
    });
  });
  if (changesByPlayer) {
    for (const [name, changes] of Object.entries(changesByPlayer)) {
      let total = 0;
      standings[name].trend = [...changes.keys()].sort().map(day => {
        total += changes.get(day);
        return { day, total };
      });
    }
  }
  return { pairs, standings: Object.values(standings).sort((a, b) => b.live - a.live || a.name.localeCompare(b.name)) };
}
