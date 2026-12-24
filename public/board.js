import { setAlertsAvailable } from './alerts.js?v=3';
import { updateSeason } from './settle-poll.js?v=6';

const labels = { ncaaf: 'College football', ncaam: 'College basketball', nfl: 'NFL', nba: 'NBA', ucl: 'Champions League' };
// Google Material Symbols Rounded, weight 300. See licenses/material-symbols.txt.
const sportIconPaths = {
  basketball: 'M161 -510H288Q283 -553 264.0 -591.5Q245 -630 215 -659Q193 -627 179.0 -589.5Q165 -552 161 -510ZM672 -510H799Q795 -551 781.0 -588.5Q767 -626 745 -658Q714 -629 695.5 -591.0Q677 -553 672 -510ZM215 -302Q245 -331 264.0 -369.0Q283 -407 288 -450H161Q165 -408 179.0 -371.0Q193 -334 215 -302ZM745 -302Q767 -334 781.0 -371.5Q795 -409 799 -450H672Q677 -407 695.5 -369.0Q714 -331 745 -302ZM349 -510H450V-799Q392 -793 341.5 -769.0Q291 -745 253 -705Q293 -666 318.0 -616.5Q343 -567 349 -510ZM510 -510H611Q617 -567 642.0 -617.0Q667 -667 707 -705Q669 -745 618.5 -769.0Q568 -793 510 -799ZM450 -161V-450H349Q343 -392 318.0 -343.0Q293 -294 253 -256Q291 -216 341.0 -191.5Q391 -167 450 -161ZM510 -161Q568 -167 618.5 -191.0Q669 -215 707 -255Q667 -293 642.0 -342.5Q617 -392 611 -450H510ZM480 -480Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480 -480ZM480 -100Q401 -100 332.0 -130.0Q263 -160 211.5 -211.5Q160 -263 130.0 -332.0Q100 -401 100.0 -480.0Q100 -559 130.0 -628.0Q160 -697 211.5 -748.5Q263 -800 332.0 -830.0Q401 -860 480 -860Q559 -860 628.0 -830.0Q697 -800 748.5 -748.5Q800 -697 830.0 -628.0Q860 -559 860.0 -480.0Q860 -401 830.0 -332.0Q800 -263 748.5 -211.5Q697 -160 628.0 -130.0Q559 -100 480 -100Z',
  football: 'M480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480ZM376 -204 204 -376Q199 -337 200.0 -290.0Q201 -243 208 -210Q233 -202 285.5 -200.5Q338 -199 376 -204ZM448 -216Q507 -227 558.5 -252.5Q610 -278 646 -314Q681 -349 706.0 -399.5Q731 -450 744 -510L510 -744Q453 -732 402.5 -706.0Q352 -680 317 -645Q282 -610 256.0 -559.5Q230 -509 216 -448ZM756 -582Q762 -623 760.5 -670.5Q759 -718 752 -750Q727 -758 674.5 -760.0Q622 -762 584 -756ZM313 -140Q261 -140 216.0 -147.5Q171 -155 162 -164Q154 -173 147.0 -217.0Q140 -261 140 -312Q140 -428 174.5 -526.0Q209 -624 273 -687Q336 -751 435.5 -785.5Q535 -820 651 -820Q703 -820 744.5 -813.0Q786 -806 796 -797Q806 -787 813.0 -744.0Q820 -701 820 -647Q820 -532 785.5 -433.5Q751 -335 688 -272Q626 -210 527.0 -175.0Q428 -140 313 -140ZM375 -417 543 -585Q551 -593 563.5 -593.5Q576 -594 585.0 -585.0Q594 -576 594.0 -564.0Q594 -552 585 -543L417 -375Q409 -367 396.5 -366.5Q384 -366 375.0 -375.0Q366 -384 366.0 -396.0Q366 -408 375 -417Z',
  soccer: 'M480 -100Q401 -100 332.0 -130.0Q263 -160 211.5 -211.5Q160 -263 130.0 -332.0Q100 -401 100.0 -480.0Q100 -559 130.0 -628.0Q160 -697 211.5 -748.5Q263 -800 332.0 -830.0Q401 -860 480 -860Q559 -860 628.0 -830.0Q697 -800 748.5 -748.5Q800 -697 830.0 -628.0Q860 -559 860.0 -480.0Q860 -401 830.0 -332.0Q800 -263 748.5 -211.5Q697 -160 628.0 -130.0Q559 -100 480 -100ZM673 -568 735 -589 752 -650Q720 -700 673.0 -735.5Q626 -771 569 -788L510 -746V-683ZM287 -568 450 -683V-746L391 -788Q334 -771 287.0 -735.5Q240 -700 208 -650L226 -589ZM240 -269 294 -274 329 -333 270 -510 206 -532 160 -499Q160 -431 177.5 -376.0Q195 -321 240 -269ZM584 -177 615 -244 584 -295H376L346 -244L377 -177Q402 -168 428.0 -164.0Q454 -160 480.0 -160.0Q506 -160 532.0 -164.0Q558 -168 584 -177ZM386 -355H575L632 -524L480 -630L329 -524ZM720 -269Q765 -321 782.5 -376.0Q800 -431 800 -499L755 -530L690 -511L631 -333L666 -274Z',
};
const leagueSports = { ncaaf: 'football', ncaam: 'basketball', nfl: 'football', nba: 'basketball', ucl: 'soccer' };

const regularSportIconPaths = {
  basketball: 'M162-520h114q-6-38-23-71t-43-59q-18 29-30.5 61.5T162-520Zm522 0h114q-5-36-17.5-68.5T750-650q-26 26-43 59t-23 71ZM210-310q26-26 43-59t23-71H162q5 36 17.5 68.5T210-310Zm540 0q18-29 30.5-61.5T798-440H684q6 38 23 71t43 59ZM358-520h82v-278q-53 8-98.5 29.5T260-712q39 38 64.5 86.5T358-520Zm162 0h82q8-57 33.5-105.5T700-712q-36-35-81.5-56.5T520-798v278Zm-80 358v-278h-82q-8 57-33.5 105.5T260-248q36 35 81.5 56.5T440-162Zm80 0q53-8 98.5-29.5T700-248q-39-38-64.5-86.5T602-440h-82v278Zm-40-318Zm0 400q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Z',
  football: 'M480-480ZM362-202 202-362q-3 38-1.5 79t7.5 73q23 7 69.5 9t84.5-1Zm96-16q59-13 106-37t82-59q34-34 58-80.5T742-500L500-742q-57 14-103 38.5T316-644q-35 35-59.5 81.5T218-458l240 240Zm300-378q4-39 2.5-81t-8.5-73q-23-8-69.5-10t-84.5 2l160 162ZM310-120q-57 0-104-8.5T148-148q-11-12-19.5-60T120-314q0-119 36-220.5T258-702q66-66 169-102t223-36q58 0 104.5 8.5T812-812q11 12 19.5 60t8.5 108q0 117-36 218.5T702-258q-65 65-168 101.5T310-120Zm58-304 168-168q11-11 28-11t28 11q11 11 11 28t-11 28L424-368q-11 11-28 11t-28-11q-11-11-11-28t11-28Z',
  soccer: 'M480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm200-500 54-18 16-54q-32-48-77-82.5T574-786l-54 38v56l160 112Zm-400 0 160-112v-56l-54-38q-54 17-99 51.5T210-652l16 54 54 18Zm-42 308 46-4 30-54-58-174-56-20-40 30q0 65 18 118.5T238-272Zm242 112q26 0 51-4t49-12l28-60-26-44H378l-26 44 28 60q24 8 49 12t51 4Zm-90-200h180l56-160-146-102-144 102 54 160Zm332 88q42-50 60-103.5T800-494l-40-28-56 18-58 174 30 54 46 4Z',
};

function sportIcon(league, labeled = false) {
  const paths = labeled ? regularSportIconPaths : sportIconPaths;
  const path = paths[leagueSports[league]];
  if (!path) return '';
  const accessibility = labeled ? 'role="img" aria-label="' + labels[league] + '"' : 'aria-hidden="true"';
  return '<svg class="sport-icon sport-icon--' + leagueSports[league] + '" ' + accessibility + ' viewBox="0 -960 960 960" fill="currentColor">'
    + '<path d="' + path + '"/></svg>';
}

const historyLabels = { ncaaf: 'CFB', ncaam: 'CBB', nfl: 'NFL', nba: 'NBA', ucl: 'UCL' };
const $ = (id) => document.getElementById(id);
const nameInput = $('player');
const playerDialog = $('player-dialog');
const confirmPlayer = $('confirm-player');
const playerPin = $('player-pin');
const repeatPin = $('player-pin-repeat');
let pinModes = {};
let lockedPlayer;
let switchingPlayer = false;
const historyPanel = $('betting-history');
const historyPlayerInput = $('history-player');
const historyList = $('betting-history-list');
const historyChart = $('history-balance-chart');
const balanceHistoryChart = $('balance-history-chart');
const multiColumnLayout = window.matchMedia('(width > 600px)');
const dayInput = $('game-day');
const lineMovement = $('line-movement-popover');
let lineMovementTrigger;
const statementView = document.documentElement.classList.contains('statement-view');
const investView = document.documentElement.classList.contains('invest-view');
const boardContent = $('board-content');
const balanceSummary = $('statement-summary');
const stickyBalance = $('sticky-balance');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let shortcutScrollFrame;

function cancelShortcutScroll() {
  if (shortcutScrollFrame === undefined) return;
  cancelAnimationFrame(shortcutScrollFrame);
  shortcutScrollFrame = undefined;
}

function scrollToShortcut(target) {
  cancelShortcutScroll();
  const root = document.scrollingElement;
  const start = window.scrollY;
  const end = Math.max(0, Math.min(target, root.scrollHeight - root.clientHeight));
  const distance = end - start;
  if (reducedMotion.matches || Math.abs(distance) < 2) {
    window.scrollTo({ top: end, behavior: 'instant' });
    return;
  }

  const startTime = performance.now();
  const duration = Math.min(560, 270 + Math.abs(distance) / 10);
  const settleAt = duration * (1 - 0.03 ** (1 / 5));
  function step(now) {
    const elapsed = Math.max(0, now - startTime);
    const settleElapsed = Math.max(0, elapsed - settleAt);
    // Ease the clock down to one-third speed without a velocity jump at 97%.
    const transition = 20 * (1 - Math.exp(-settleElapsed / 30));
    const progress = Math.min(1, (Math.min(elapsed, settleAt) + settleElapsed / 3 + transition) / duration);
    const eased = 1 - (1 - progress) ** 5;
    window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
    shortcutScrollFrame = progress < 1 ? requestAnimationFrame(step) : undefined;
  }
  shortcutScrollFrame = requestAnimationFrame(step);
}

for (const event of ['pointerdown', 'wheel', 'keydown']) {
  window.addEventListener(event, cancelShortcutScroll, { passive: true });
}

for (const button of document.querySelectorAll('.refresh-site')) {
  button.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.set('_refresh', Date.now());
    location.replace(url);
  });
}
const projectedBalanceLabel = investView ? 'If scores hold' : 'Live net';
const statementChart = $('statement-chart');
const time = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit',
});
const dateLabel = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric',
});
const shortDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric',
});
const recapHour = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23',
});
const easternSlateTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', hourCycle: 'h23',
});
const formatDay = (day, formatter = dateLabel) => formatter.format(new Date(day + 'T00:00:00Z'));

function shiftDay(day, offset) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function relativeDayLabel(day, today) {
  if (day === today) return 'Today';
  if (day === shiftDay(today, -1)) return 'Yesterday';
  if (day === shiftDay(today, 1)) return 'Tomorrow';
  return '';
}

function currentSlateDay(now = Date.now()) {
  const { year, month, day, hour } = Object.fromEntries(
    easternSlateTime.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const date = `${year}-${month}-${day}`;
  return Number(hour) < 3 ? shiftDay(date, -1) : date;
}

function localGameDay(game) {
  if (!game.timeKnown) return game.day;
  const date = new Date(game.start);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const text = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
const signedMoney = n => n > 0 ? '+$' + n : n < 0 ? '−$' + Math.abs(n) : '$0';
const totalSide = side => side === 'home' ? 'Over' : 'Under';
const totalArrowPaths = {
  up: 'M440-647 244-451q-12 12-28 11.5T188-452q-11-12-11.5-28t11.5-28l264-264q6-6 13-8.5t15-2.5q8 0 15 2.5t13 8.5l264 264q11 11 11 27.5T772-452q-12 12-28.5 12T715-452L520-647v447q0 17-11.5 28.5T480-160q-17 0-28.5-11.5T440-200v-447Z',
  down: 'M440-313v-447q0-17 11.5-28.5T480-800q17 0 28.5 11.5T520-760v447l196-196q12-12 28-11.5t28 12.5q11 12 11.5 28T772-452L508-188q-6 6-13 8.5t-15 2.5q-8 0-15-2.5t-13-8.5L188-452q-11-11-11-27.5t11-28.5q12-12 28.5-12t28.5 12l195 195Z',
};
const lineLabel = n => n === null ? '—' : n === 0 ? 'PK' : signed(n);
const pointClass = n => n > 0 ? 'positive' : n < 0 ? 'negative' : 'neutral';

let board;
let player;
let activeDay;
let updating;
let saving = false;
let saveError = '';
let loadError = '';
let lastRender = '';

function weekLabel(day) {
  const last = new Date(day + 'T00:00:00Z');
  last.setUTCDate(last.getUTCDate() + 6);
  return formatDay(day, shortDate) + ' – ' + shortDate.format(last);
}

function refreshStatus() {
  const refreshLabel = $('refresh-label');
  refreshLabel.hidden = Boolean(board && !loadError);
  refreshLabel.textContent = loadError ? 'Reconnecting…' : board ? '' : 'Connecting';
  const feedIssue = board?.errors?.length
    ? 'Some ESPN scores or spreads are delayed. The board will retry automatically.' : '';
  const notice = saveError || loadError || feedIssue;
  $('notice').hidden = !notice;
  $('notice').textContent = notice;
}

function balanceAmount(pair, amount, name) {
  if (!amount) return '<span class="neutral">Even</span>';
  const winner = amount > 0 ? pair.first : pair.second;
  const owedToYou = name === winner;
  const direction = owedToYou ? 'positive' : 'negative';
  const label = owedToYou ? 'Owes you' : 'You owe';
  return '<span class="' + direction + '">' + label + ' <strong class="points">'
    + '$' + Math.abs(amount) + '</strong></span>';
}

function playersWithBets(pairs) {
  const names = new Set();
  for (const pair of pairs) {
    if (!pair.games.length) continue;
    names.add(pair.first);
    names.add(pair.second);
  }
  return names;
}

function renderBalances(activePlayers) {
  const target = $('balances');
  const name = player;
  const visible = board.pairs
    .filter(pair => (pair.first === name || pair.second === name)
      && activePlayers.has(pair.first) && activePlayers.has(pair.second))
    .map(pair => ({
      pair,
      other: name === pair.first ? pair.second : pair.first,
      settledBets: pair.games.filter(game => game.settled).length,
    }))
    .sort((a, b) => b.settledBets - a.settledBets || a.other.localeCompare(b.other));
  if (!visible.length) {
    target.innerHTML = '<p class="empty">Everyone is even. Balances will appear as picks face off.</p>';
    return;
  }

  const open = new Set([...target.querySelectorAll('.balance-item[open]')].map(item => item.dataset.pair));
  const { today } = board;
  const yesterday = shiftDay(today, -1);
  const tomorrow = shiftDay(today, 1);
  const rows = visible.map(({ pair, other }) => {
    const key = pair.first + '-' + pair.second;
    const perspective = name === pair.second ? -1 : 1;
    const renderBet = (game, showStatus = true) => {
      const mine = perspective === 1 ? game.firstSide : game.firstSide === 'home' ? 'away' : 'home';
      const side = mine === 'home' ? game.home : game.away;
      const line = mine === 'home' ? game.line : -game.line;
      const hasResult = game.settled || (game.state === 'live' && game.outcome);
      const points = hasResult ? game.points * perspective : 0;
      const amount = hasResult ? game.outcome === 'push' ? (game.settled ? 'Push' : 'Even live')
        : signedMoney(points) + (game.settled ? '' : ' live') : 'Pending';
      return '<li' + (game.state === 'live' && !game.settled ? ' class="balance-bet-live"' : '')
        + '><span>' + text(formatDay(game.day, shortDate) + ' · ' + game.away + ' vs. ' + game.home
        + ' · ' + name + ' took ' + (game.isTotal ? totalSide(mine) + ' ' + game.line : side + ' ' + lineLabel(line)))
        + '</span>' + (showStatus ? '<strong class="' + pointClass(points) + '">' + text(amount) + '</strong>' : '')
        + '</li>';
    };
    const live = pair.games.filter(game => !game.settled && game.state === 'live');
    const upcoming = pair.games.filter(game => !game.settled && game.state === 'pre'
      && (game.day === today || game.day === tomorrow)).reverse();
    let wins = 0;
    let losses = 0;
    let pushes = 0;
    const settled = pair.games.filter(game => {
      if (!game.settled) return false;
      const points = game.points * perspective;
      if (points > 0) wins++;
      else if (points < 0) losses++;
      else pushes++;
      return game.day === today || game.day === yesterday;
    });
    const record = wins || losses || pushes
      ? '<p class="head-to-head-record">Head-to-head <span aria-hidden="true">· <strong>'
        + [wins, losses, pushes].join('–') + '</strong></span><span class="sr-only"> '
        + wins + (wins === 1 ? ' win, ' : ' wins, ')
        + losses + (losses === 1 ? ' loss, ' : ' losses, ')
        + pushes + (pushes === 1 ? ' push' : ' pushes') + '</span></p>'
      : '';
    const groups = [['Live', live], ['Upcoming', upcoming], ['Settled today and yesterday', settled]]
      .filter(([, games]) => games.length)
      .map(([label, games]) => '<p><strong>' + label + '</strong></p><ul>'
        + games.map(game => renderBet(game, label !== 'Upcoming')).join('') + '</ul>').join('');
    return '<details class="balance-item" data-pair="' + key + '"' + (open.has(key) ? ' open' : '') + '>'
      + '<summary class="balance-row"><strong class="pair-title">' + text(other) + '</strong>'
      + balanceAmount(pair, pair.settled, name)
      + (investView && !live.length ? '<span aria-label="No active wager"></span>'
        : balanceAmount(pair, pair.live, name)) + '</summary>'
      + '<div class="balance-details">' + record + (groups || '<p>No live, upcoming, or recently settled bets in this view.</p>')
      + '</div></details>';
  }).join('');
  target.innerHTML = '<div class="balance-head"><span>Players</span>'
    + '<span>Owed now</span><span>' + projectedBalanceLabel + '</span>'
    + '</div>' + rows;
}

let historyChartSeries;
let balanceHistorySeries;

function updateHistoryChart(chart, activityDays, bets, name, today) {
  const groups = new Map();
  for (const bet of bets) {
    if (!groups.has(bet.day)) groups.set(bet.day, []);
    groups.get(bet.day).push(bet);
  }
  const dates = [...activityDays]
    .filter(day => day < today || (day === today && groups.has(today)))
    .sort();
  chart.hidden = !dates.length;
  if (chart.hidden) {
    if (chart === balanceHistoryChart) drawBalanceHistoryChart();
    return;
  }

  const days = [];
  let balance = 0;
  for (let day = dates[0]; day <= dates.at(-1); day = shiftDay(day, 1)) {
    const gameTotals = new Map();
    // Bets are ordered by start time. Group all opponents on the same game.
    for (const bet of groups.get(day) ?? []) {
      const gameId = bet.id.split(':', 2).join(':');
      gameTotals.set(gameId, (gameTotals.get(gameId) ?? 0) + bet.amount);
    }
    const balances = [];
    for (const amount of gameTotals.values()) {
      balance += amount;
      balances.push(balance);
    }
    days.push({ day, balances: balances.length ? balances : [balance] });
  }
  const series = fullHistorySeries(days);
  if (chart === balanceHistoryChart) balanceHistorySeries = series;
  else historyChartSeries = series;
  const { detail, openingDay, days: chartDays } = series;
  const order = detail === 'game' ? ', ordered by start time within each day' : '';
  chart.setAttribute('aria-label', name + '’s settled balance by ' + detail + order + '. '
    + formatDay(openingDay, shortDate) + ' opening balance, $0; '
    + chartDays.map(({ day, balances }) => formatDay(day, shortDate) + ', ' + balances.map(signedMoney).join(', ')).join('; '));
  if (chart === balanceHistoryChart) drawBalanceHistoryChart();
  else drawHistoryChart(chart, series);
}

function fullHistorySeries(allDays) {
  const openingDay = shiftDay(allDays[0].day, -1);
  const span = (Date.parse(allDays.at(-1).day) - Date.parse(openingDay)) / 86400000;
  if (span <= 30) return { openingDay, days: allDays, detail: 'game' };

  const days = allDays.map(({ day, balances }) => ({ day, balances: [balances.at(-1)] }));
  if (span <= 120) return { openingDay, days, detail: 'day' };

  const weeks = new Map();
  for (const point of days) {
    const weekday = new Date(point.day + 'T00:00:00Z').getUTCDay();
    const monday = shiftDay(point.day, -((weekday + 6) % 7));
    weeks.set(monday, point);
  }
  return { openingDay, days: [...weeks.values()], detail: 'week' };
}

function drawHistoryChart(chart, series, { flushEdges = false } = {}) {
  if (chart.hidden || !series) return;
  const { width, height } = flushEdges ? chart.getBoundingClientRect()
    : { width: chart.clientWidth, height: chart.clientHeight };
  if (!width || !height) return;
  const context = chart.getContext('2d');
  if (!context) return;
  const scale = window.devicePixelRatio || 1;
  chart.width = Math.round(width * scale);
  chart.height = Math.round(height * scale);
  context.scale(chart.width / width, chart.height / height);

  const colors = getComputedStyle(chart);
  const { openingDay, days: chartDays } = series;
  const labels = [openingDay, ...chartDays.map(({ day }) => day)]
    .map(day => formatDay(day, shortDate));
  context.font = '11px ' + colors.getPropertyValue('--font-sans').trim();
  const inset = Math.max(14, context.measureText(labels[0]).width / 2 + 3, context.measureText(labels.at(-1)).width / 2 + 3);
  const left = flushEdges ? .5 : inset;
  const right = width - left;
  const top = flushEdges ? 0 : 12;
  const bottom = height - (flushEdges ? 17 : 25);
  let min = 0;
  let max = 0;
  for (const { balances } of chartDays) {
    min = Math.min(min, ...balances);
    max = Math.max(max, ...balances);
  }
  const padding = Math.max(5, (max - min) * .09);
  const y = value => top + (max + padding - value) / (max - min + 2 * padding) * (bottom - top);
  const zero = y(0);
  const spacing = (right - left) / chartDays.length;
  const dayX = index => left + (index + 1) * spacing;

  context.strokeStyle = colors.getPropertyValue('--surface-border').trim()
    || colors.getPropertyValue('--border').trim();
  context.beginPath();
  context.moveTo(left, top);
  context.lineTo(left, bottom);
  for (let index = 0; index < chartDays.length; index++) {
    context.moveTo(dayX(index), top);
    context.lineTo(dayX(index), bottom);
  }
  context.stroke();

  const line = new Path2D();
  const zeroLine = new Path2D();
  const area = new Path2D();
  area.moveTo(left, zero);
  let previousX = left;
  let previousBalance = 0;
  let previousPath;
  chartDays.forEach(({ balances }, dayIndex) => {
    const dayStart = left + dayIndex * spacing;
    balances.forEach((balance, gameIndex) => {
      const x = dayStart + (gameIndex + 1) / balances.length * spacing;
      const path = balance === 0 && previousBalance === 0 ? zeroLine : line;
      if (path !== previousPath) path.moveTo(previousX, y(previousBalance));
      path.lineTo(x, y(balance));
      area.lineTo(x, y(balance));
      previousX = x;
      previousBalance = balance;
      previousPath = path;
    });
  });
  area.lineTo(right, zero);
  area.closePath();

  context.lineWidth = 2;
  context.lineJoin = 'round';
  for (const [from, to, color] of [[top, zero, '#ccff00'], [zero, bottom, '#ff514b']]) {
    context.save();
    context.beginPath();
    context.rect(0, from, width, to - from);
    context.clip();
    const fill = context.createLinearGradient(0, zero, 0, from === zero ? to : from);
    fill.addColorStop(0, color + '00');
    fill.addColorStop(1, color + '33');
    context.fillStyle = fill;
    context.fill(area);
    context.strokeStyle = color;
    context.stroke(line);
    context.restore();
  }

  context.lineWidth = 1;
  context.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  context.beginPath();
  context.moveTo(left, zero);
  context.lineTo(right, zero);
  context.stroke();
  context.lineWidth = 2;
  context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  context.stroke(zeroLine);

  context.fillStyle = colors.getPropertyValue('--muted').trim();
  context.textAlign = 'center';
  const intervals = chartDays.length;
  let labelStep = Math.min(intervals, Math.max(1, Math.ceil(64 / spacing)));
  // A step that divides the number of intervals keeps both ends on the same cadence.
  while (intervals % labelStep !== 0) labelStep++;
  for (let index = 0; index <= intervals; index += labelStep) {
    if (flushEdges) {
      context.textAlign = index === 0 ? 'left' : index === intervals ? 'right' : 'center';
    }
    context.fillText(labels[index], dayX(index - 1), height - (flushEdges ? 3 : 8));
  }
}

function fitBalanceAmount(amount) {
  const value = amount.parentElement;
  value.style.removeProperty('font-size');
  balanceSummary.style.removeProperty('--balance-chart-fit-start');
  if (balanceHistoryChart.hidden) return;

  const context = balanceHistoryChart.getContext('2d');
  if (!context) return;
  const liveLabel = getComputedStyle($('statement-live').parentElement);
  context.font = liveLabel.fontWeight + ' ' + liveLabel.fontSize + ' ' + liveLabel.fontFamily;
  const gap = context.measureText('hold').width;
  const bounds = amount.getBoundingClientRect();
  const available = balanceHistoryChart.getBoundingClientRect().left - bounds.left - gap;
  if (available > 0 && bounds.width > available) {
    const fullSize = parseFloat(getComputedStyle(value).fontSize);
    const fittedSize = Math.floor(fullSize * (available - .25) / bounds.width * 10) / 10;
    value.style.fontSize = fittedSize + 'px';
  }

  const title = balanceSummary.querySelector('.balance-chart-top');
  const caption = balanceSummary.querySelector('.statement-live:not([hidden]) .balance-chart-anchor');
  const contentRight = Math.max(amount.getBoundingClientRect().right, title.getBoundingClientRect().left,
    caption?.getBoundingClientRect().left ?? bounds.left);
  const chartStart = contentRight - balanceSummary.getBoundingClientRect().left + gap;
  balanceSummary.style.setProperty('--balance-chart-fit-start', chartStart + 'px');
}

function drawBalanceHistoryChart() {
  const amount = $('statement-settled-amount');
  fitBalanceAmount(amount);
  if (balanceHistoryChart.hidden) return;
  const totals = balanceSummary.querySelector('.statement-totals');
  const top = totals.querySelector('.balance-chart-top').getBoundingClientRect().top;
  const subline = totals.querySelector('.statement-live:not([hidden]) .balance-chart-anchor');
  const bottom = subline ? subline.getBoundingClientRect().top + 3 : settledAmountBottom(amount);
  balanceHistoryChart.style.setProperty('--balance-chart-top', top - balanceSummary.getBoundingClientRect().top + 'px');
  balanceHistoryChart.style.setProperty('--balance-chart-height', bottom - top + 'px');
  drawHistoryChart(balanceHistoryChart, balanceHistorySeries, { flushEdges: true });
}

function settledAmountBottom(amount) {
  const context = balanceHistoryChart.getContext('2d');
  if (!context) return amount.getBoundingClientRect().bottom;
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(amount);
  context.font = fontWeight + ' ' + fontSize + ' ' + fontFamily;
  const { actualBoundingBoxDescent } = context.measureText(amount.textContent);
  const baseline = amount.nextElementSibling.getBoundingClientRect().top;
  return baseline + actualBoundingBoxDescent;
}

function renderBalanceHistory() {
  if (!investView || !multiColumnLayout.matches || !board || !player) {
    balanceHistoryChart.hidden = true;
    drawBalanceHistoryChart();
    return;
  }
  const activityDays = new Set();
  const bets = [];
  for (const pair of board.pairs) {
    const perspective = pair.first === player ? 1 : pair.second === player ? -1 : 0;
    for (const game of pair.games) {
      if (game.settled || game.day <= board.today) activityDays.add(game.day);
      if (game.settled && perspective) bets.push({ ...game, amount: game.points * perspective });
    }
  }
  bets.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  updateHistoryChart(balanceHistoryChart, activityDays, bets, player, board.today);
}

if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => drawHistoryChart(historyChart, historyChartSeries)).observe(historyChart);
  if (investView) new ResizeObserver(drawBalanceHistoryChart).observe(balanceSummary);
}
multiColumnLayout.addEventListener('change', renderBalanceHistory);
if (investView) document.fonts?.ready.then(drawBalanceHistoryChart);

function renderBettingHistory(history, name) {
  historyList._historyData = history;
  historyList._historyPlayer = name;
  const playerTransactions = (history.transactions ?? []).filter(item => item.homePlayer === name || item.awayPlayer === name)
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  let running = 0;
  const rows = playerTransactions.map(item => {
    const homePick = item.homePlayer === name;
    const amount = homePick ? item.homeAmount : -item.homeAmount;
    running += amount;
    return {
      ...item, amount, balance: running,
      opponent: homePick ? item.awayPlayer : item.homePlayer,
      pick: item.isTotal ? totalSide(homePick ? item.firstSide : item.secondSide) : item.league === 'ucl' ? (homePick ? item.firstSide : item.secondSide) === 'draw' ? 'Draw' : (homePick ? item.firstSide : item.secondSide) === 'home' ? item.home + ' win' : item.away + ' win' : homePick ? item.home : item.away,
      other: item.isTotal ? item.away + ' at ' + item.home : item.league === 'ucl' ? (homePick ? item.secondSide : item.firstSide) === 'draw' ? 'Draw' : (homePick ? item.secondSide : item.firstSide) === 'home' ? item.home + ' win' : item.away + ' win' : homePick ? item.away : item.home,
      pickLine: homePick ? item.line : -item.line,
      pickRisk: homePick ? item.firstRisk : item.secondRisk,
    };
  });
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.day)) groups.set(row.day, []);
    groups.get(row.day).push(row);
  }
  const activityDays = new Set((history.transactions ?? []).map(bet => bet.day));
  // Collect the shared history dates, including past games that were still unsettled.
  for (const pair of history.pairs) {
    for (const game of pair.games) {
      if (game.day <= history.today) activityDays.add(game.day);
    }
  }
  updateHistoryChart(historyChart, activityDays, rows, name, history.today);
  if (!rows.length) {
    historyList.innerHTML = '<p class="empty">No completed bets yet.</p>';
    return;
  }
  const days = [...groups.keys()].sort().reverse();
  const visibleCount = Math.min(rows.length, historyList._visibleCount ?? 10);
  const visibleRowsByDay = new Map();
  let remainingToShow = visibleCount;
  for (const day of days) {
    const dayRows = groups.get(day);
    const shown = dayRows.slice(Math.max(0, dayRows.length - remainingToShow));
    if (shown.length) visibleRowsByDay.set(day, shown);
    remainingToShow -= shown.length;
    if (remainingToShow <= 0) break;
  }
  const visibleDays = days.filter(day => visibleRowsByDay.has(day));
  const visibleRows = visibleCount;
  const historyRows = visibleDays.map(day => {
    const items = visibleRowsByDay.get(day);
    const daily = items.reduce((total, item) => total + item.amount, 0);
    const lines = [...items].reverse().map(item => {
      const resultLabel = item.amount > 0 ? 'Win' : item.amount < 0 ? 'Loss' : 'Push';
      return '<li class="history-transaction"><div><strong class="history-pick">' + text(item.league === 'ucl' ? item.pick + ' · Risk $' + Number(item.pickRisk).toFixed(2) : item.pick + ' ' + (item.isTotal ? item.line : lineLabel(item.pickLine)))
        + '</strong><span>' + text(historyLabels[item.league] + (item.isTotal ? ' · ' : ' · vs. ') + item.other + ' · ' + resultLabel + ' against ' + item.opponent)
        + '</span></div><div class="history-amount"><strong class="' + pointClass(item.amount) + '">' + signedMoney(item.amount)
        + '</strong><span>Balance ' + signedMoney(item.balance) + '</span></div></li>';
    }).join('');
    return '<section class="history-day"><div class="history-day-heading"><strong>' + formatDay(day)
      + '</strong><span>Day ' + signedMoney(daily) + '</span></div><ul>' + lines + '</ul></section>';
  }).join('');
  const remaining = rows.length - visibleRows;
  historyList.innerHTML = '<div class="history-total"><span>Current settled balance</span><strong class="'
    + pointClass(running) + '">' + signedMoney(running) + '</strong></div>' + historyRows
    + (remaining > 0 ? '<button type="button" class="history-load-more" data-history-load-more>Load more (' + Math.min(10, remaining) + ')</button>' : '');
}

historyList.addEventListener('click', event => {
  if (!event.target.closest('[data-history-load-more]')) return;
  historyList._visibleCount = (historyList._visibleCount ?? 10) + 10;
  renderBettingHistory(historyList._historyData, historyList._historyPlayer);
});

function livePickStatus(game, side) {
  if (game.state !== 'live' || !side
    || ![game.home.score, game.away.score, game.homeLine].every(Number.isFinite)) return null;
  const homeMargin = game.isTotal ? game.home.score + game.away.score - game.homeLine : game.home.score - game.away.score + game.homeLine;
  const margin = side === 'home' ? homeMargin : -homeMargin;
  const pointsNeeded = Math.floor(-margin) + 1;
  return {
    label: margin > 0 ? 'Winning' : margin < 0 ? 'Losing' : 'Even',
    outcome: margin > 0 ? 'win' : margin < 0 ? 'loss' : 'push',
    cover: game.isTotal ? (homeMargin > 0 ? 'Over by ' + homeMargin : homeMargin === 0 ? 'Push if score holds' : 'Under by ' + -homeMargin)
      : margin > 0 ? 'Covering by ' + margin
      : margin === 0 ? 'Push if score holds'
        : 'Needs ' + pointsNeeded + (pointsNeeded === 1 ? ' point' : ' points') + ' to cover',
  };
}

function finalSpreadOutcome(game) {
  if (game.state === 'void') return 'push';
  if (game.state !== 'final'
    || ![game.home.score, game.away.score, game.homeLine].every(Number.isFinite)) return null;
  const margin = game.isTotal ? game.home.score + game.away.score - game.homeLine : game.home.score - game.away.score + game.homeLine;
  return margin === 0 ? 'push' : margin > 0 ? 'home' : 'away';
}

function renderTeam(game, side, editable, picked, liveResult, finalOutcome) {
  const team = game.isTotal ? { name: totalSide(side) } : game[side];
  const names = Object.entries(game.picks ?? {}).filter(([, pick]) => pick === side).map(([name]) => name);
  const spread = game.homeLine === null ? null : side === 'home' ? game.homeLine : -game.homeLine;
  const selected = picked === side;
  const coveredSpread = finalOutcome === side;
  const coveringSpread = !selected && livePickStatus(game, side)?.outcome === 'win';
  const pickStatus = selected && finalOutcome
    ? finalOutcome === 'push' ? 'pick-push' : coveredSpread ? 'pick-win' : 'pick-loss'
    : '';
  const classes = 'team' + (selected ? ' selected' : '')
    + (selected && game.state === 'pre' ? ' pick-pending' : '')
    + (pickStatus ? ' ' + pickStatus : '');
  const resultLabel = liveResult ? '<span class="sr-only">' + liveResult.label + ' against the spread.</span>'
    : pickStatus ? '<span class="sr-only">Your pick '
    + (pickStatus === 'pick-win' ? 'won' : pickStatus === 'pick-loss' ? 'lost' : 'pushed')
    + ' against the spread.</span>'
    : coveredSpread ? '<span class="sr-only">Won against the spread.</span>'
    : coveringSpread ? '<span class="sr-only">Currently covering the spread.</span>' : '';
  const content = (game.isTotal ? '<svg class="total-arrow" aria-hidden="true" viewBox="0 -960 960 960" fill="currentColor"><path d="' + (side === 'home' ? totalArrowPaths.up : totalArrowPaths.down) + '"/></svg>' : team.logo ? '<img class="team-logo" src="' + text(team.logo) + '" alt="" loading="lazy">' : '<span></span>')
    + '<span class="team-name">' + (team.rank ? '<small>' + team.rank + '</small>' : '') + text(team.name)
    + (team.record ? ' <span class="team-record">(' + text(team.record) + ')</span>' : '')
    + (game.isTotal ? resultLabel.replaceAll('against the spread', 'on the total').replace('covering the spread', 'ahead on the total') : resultLabel) + (names.length ? '<span class="side-players">' + names.map(text).join(', ') + '</span>' : '') + '</span>'
    + '<span class="score">' + (!game.isTotal && ['live', 'final'].includes(game.state) ? text(team.score ?? '') : '') + '</span>'
    + '<span class="spread' + (coveredSpread || coveringSpread ? ' spread-winner' : '') + '">' + (game.isTotal ? game.homeLine : lineLabel(spread)) + '</span>';
  const liveOutcome = liveResult ? ' data-live-outcome="' + liveResult.outcome + '"' : '';
  if (!editable) return '<div class="' + classes + '"' + liveOutcome + '>' + content + '</div>';
  return '<button class="' + classes + '" type="button" data-side="' + side + '" data-game="' + game.id
    + '" aria-pressed="' + (picked === side) + '"' + (saving ? ' disabled' : '') + '>' + content + '</button>';
}

function opponentCount(picks, name) {
  const side = picks?.[name];
  if (!side) return 0;
  return Object.entries(picks ?? {}).filter(([other, pick]) => other !== name && pick !== side).length;
}

function hasOpposingPicks(picks) {
  return new Set(Object.values(picks ?? {})).size > 1;
}

function hasLiveMatchedBet(name) {
  return board.games.some(game => game.state === 'live' && game.picks?.[name]
    && hasOpposingPicks(game.picks));
}

function belongsOnActiveBoard(game) {
  if (!game.isTotal && (game.isCollegeBowl || game.isCollegeFootballPlayoff)
    && game.state === 'pre') return true;
  const hasStarted = game.state !== 'pre'
    || (game.timeKnown && Date.parse(game.start) <= Date.now());
  return !hasStarted || hasOpposingPicks(game.picks);
}

function lineDetailsLabel(game) {
  if (game?.state !== 'pre' || !Number.isFinite(game.homeLine)) return '';
  if (game.lockedAt) return game.isTotal ? 'Total locked' : 'Line locked';
  return Object.keys(game.picks ?? {}).length ? '' : game.isTotal ? 'Current total' : 'Current line';
}

function finalGameStatus(detail) {
  return (detail || 'Final').replace(/^Final\s*\/\s*(?=(?:\d+)?OT\b)/i, 'Final · ');
}

function renderSoccerGame(game) {
  const picked = game.picks?.[player];
  const risks = game.outcomeMarket?.risks;
  const open = game.timeKnown && game.state === 'pre' && Date.parse(game.start) > Date.now()
    && board.season !== 'settlement' && board.currentWeek === board.week;
  const editable = !!player && open && game.bettingEnabled !== false && risks
    && ['home', 'draw', 'away'].every(side => Number.isFinite(risks[side]));
  const scoresValid = [game.home.score, game.away.score].every(Number.isFinite);
  const result = ['live', 'final'].includes(game.state) && scoresValid
    ? game.home.score === game.away.score ? 'draw' : game.home.score > game.away.score ? 'home' : 'away' : null;
  const settled = game.state === 'final' || game.state === 'void';
  const final = game.state === 'void' ? 'push' : settled ? result : null;
  const status = game.state === 'pre' ? game.timeKnown ? time.format(new Date(game.start)) : 'Time TBD'
    : game.state === 'live' ? game.detail || 'Live'
      : game.state === 'final' ? finalGameStatus(game.detail)
        : game.state === 'void' ? game.detail || 'Canceled' : game.detail || 'Upcoming';
  const networks = game.state === 'pre' ? (game.networks ?? []).map((network, index) =>
    '<span>' + ((status || index) ? ' · ' : '') + text(network) + '</span>').join('') : '';
  const timing = '<span class="game-status">' + text(status) + '</span>' + networks;
  const outcomeNames = {
    home: game.home.name + ' win',
    draw: 'Draw',
    away: game.away.name + ' win',
  };
  const money = value => '$' + Math.round(value);
  const sides = ['home', 'draw', 'away'];
  const buttons = sides.map(side => {
    const sidePlayers = Object.entries(game.picks ?? {}).filter(([, pick]) => pick === side).map(([name]) => name);
    const selected = picked === side;
    const isResult = result === side;
    const classes = 'soccer-price-button' + (selected ? ' selected' : '')
      + (selected && settled ? (final === 'push' ? ' pick-push' : isResult ? ' pick-win' : ' pick-loss') : '')
      + (selected && game.state === 'live' ? (isResult ? ' pick-win' : ' pick-loss') : '');
    const risk = Number.isFinite(risks?.[side]) ? Math.round(risks[side]) : null;
    const amount = risk === null ? '—' : money(risk);
    const amountLabel = risk === null ? text(amount)
      : '<span class="soccer-risk-amount">' + text(amount) + '</span>';
    const names = sidePlayers.length
      ? '<small class="soccer-picked-by">' + sidePlayers.map(text).join(', ') + '</small>' : '';
    if (!editable) return '<div class="soccer-price-option"><div class="soccer-outcome-label">'
      + text(side === 'home' ? 'Home' : side === 'draw' ? 'Draw' : 'Away') + '</div>'
      + '<div class="' + classes + '" aria-label="' + text(outcomeNames[side] + ', risk ' + (amount === '—' ? 'unavailable' : amount) + ' per opposing pick') + '">'
      + amountLabel + names + '</div></div>';
    return '<div class="soccer-price-option"><div class="soccer-outcome-label">'
      + text(side === 'home' ? 'Home' : side === 'draw' ? 'Draw' : 'Away') + '</div>'
      + '<button class="' + classes + '" type="button" data-side="' + side + '" data-game="' + text(game.id)
      + '" aria-label="' + text('Pick ' + outcomeNames[side] + ' with risk ' + (amount === '—' ? 'unavailable' : amount) + ' per opposing pick') + '" aria-pressed="' + selected + '"'
      + (saving ? ' disabled' : '') + '>' + amountLabel + names + '</button></div>';
  }).join('');
  const entries = Object.entries(game.picks ?? {});
  const opponents = picked
    ? entries.filter(([name, side]) => name !== player && side !== picked)
    : [];
  const opposingRiskCents = opponents.reduce((sum, [, side]) => sum + Math.round((risks?.[side] ?? 0) * 100), 0);
  let bottom = 'How this bet works';
  if (picked && settled) {
    const netCents = game.state === 'void' ? 0 : opponents.reduce((sum, [, side]) => {
      if (result === picked) return sum + Math.round((risks?.[side] ?? 0) * 100);
      if (result === side) return sum - Math.round((risks?.[picked] ?? 0) * 100);
      return sum;
    }, 0);
    bottom = netCents > 0 ? 'Your pick won ' + money(netCents / 100)
      : netCents < 0 ? 'Your pick lost ' + money(Math.abs(netCents) / 100)
        : 'Push · no change to your balance';
  } else if (game.bettingEnabled === false && !picked) {
    bottom = 'Soccer picks are paused for now';
  } else if (picked && opponents.length) {
    bottom = opponents.length + (opponents.length === 1 ? ' opponent' : ' opponents')
      + ' · risk ' + money(risks?.[picked] ?? 0) + ' each · win ' + money(opposingRiskCents / 100) + ' if your pick hits';
  } else if (picked) {
    bottom = 'Your ' + outcomeNames[picked] + ' pick · risk ' + money(risks?.[picked] ?? 0)
      + ' per opponent · waiting for an opposing pick';
  } else if (entries.length) {
    bottom = entries.slice(0, 2).map(([name, side]) => name + ': ' + outcomeNames[side]
      + ' · risk ' + money(risks?.[side] ?? 0)).join('  /  ');
    if (entries.length > 2) bottom += '  /  +' + (entries.length - 2) + ' more';
  }
  const liveStatus = picked && opponents.length && game.state === 'live' && result
    ? '<span class="cover-margin cover-' + (result === picked ? 'win' : 'loss') + '">'
      + (result === picked ? 'Winning' : 'Losing') + '</span>' : '';
  const clear = picked && open
    ? '<button type="button" class="clear" data-game="' + text(game.id) + '" data-side="clear"'
      + (saving ? ' disabled' : '') + '>Clear pick</button>' : '';
  return '<article class="game soccer-game" id="pick-' + text(game.id) + '">'
    + '<div class="game-meta ' + (game.state === 'live' ? 'live' : '') + '">'
    + '<strong class="game-league">' + sportIcon(game.league) + 'Champions League</strong>'
    + '<span class="game-timing">' + timing + '</span></div>'
    + '<div class="soccer-content">'
    + '<div class="soccer-teams">'
    + '<div class="soccer-team">' + (game.home.logo ? '<img src="' + text(game.home.logo) + '" alt="" loading="lazy">' : '<span></span>')
    + '<span>' + text(game.home.name) + '</span><strong>' + (['live', 'final'].includes(game.state) ? text(game.home.score ?? '') : '') + '</strong></div>'
    + '<div class="soccer-versus">vs</div>'
    + '<div class="soccer-team">' + (game.away.logo ? '<img src="' + text(game.away.logo) + '" alt="" loading="lazy">' : '<span></span>')
    + '<span>' + text(game.away.name) + '</span><strong>' + (['live', 'final'].includes(game.state) ? text(game.away.score ?? '') : '') + '</strong></div>'
    + '</div><div class="soccer-market-grid">' + buttons + '</div></div>'
    + '<div class="game-bottom soccer-bottom"><span>'
    + (!picked && !entries.length
      ? '<button type="button" class="soccer-help-link" data-soccer-help>How this bet works</button>'
      : text(bottom))
    + '</span>' + liveStatus + clear + '</div></article>';
}

function fitPostseason(label) {
  const full = label.title;
  const name = label.lastElementChild;
  name.textContent = full;
  if (label.scrollWidth <= label.clientWidth) return;

  const withoutSponsor = full.replace(/^Old Dominion Freight Line\s+/i, '')
    .replace(/^.*?\b(?=(?:Rose|Sugar|Orange|Cotton|Peach|Fiesta|Pinstripe|Fenway|Citrus|Alamo|Gator|Holiday|Liberty|Sun|Las Vegas|Pop-Tarts|Independence|Music City|ReliaQuest|Texas|Arizona|Birmingham|New Orleans|Hawaii|New Mexico|Military|Boca Raton|Gasparilla|First Responder|Armed Forces|Frisco|Duke's Mayo) Bowl\b)/i, '');
  name.textContent = withoutSponsor;
  if (label.scrollWidth <= label.clientWidth) return;

  const short = withoutSponsor.replace('Conference', 'Conf.').replace('Championship', 'Champ.')
    .replace('Divisional Round', 'Divisional');
  name.textContent = short;
  if (label.scrollWidth > label.clientWidth) name.textContent = short.split(' · ')[0]
    .replace(/\b(\w)[\w'-]* (?=.+ Bowl)/g, '$1. ');
}

const postseasonSizes = new ResizeObserver(entries => {
  for (const entry of entries) fitPostseason(entry.target);
});

function renderGame(game) {
  if (game.league === 'ucl') return renderSoccerGame(game);
  let state = game.detail;
  if (game.state === 'pre') state = game.timeKnown ? time.format(new Date(game.start)) : 'Time TBD';
  if (game.state === 'live') {
    state = (state || 'Live').replace(/^(\d{1,2}(?::\d{2}(?:\.\d+)?|\.\d+))\s+[-–—]\s+/, '$1 · ');
  }
  if (game.state === 'final') state = finalGameStatus(state);
  if (game.state === 'void') state = state || 'Canceled';
  if (game.state === 'postponed') state = state || 'Postponed';
  const networks = (game.state === 'final' ? [] : game.networks ?? []).map((network, index) => {
    const separator = index ? ' / ' : state ? ' · ' : '';
    return '<span>' + separator + text(network) + '</span>';
  }).join('');
  const statusText = ['pre', 'live'].includes(game.state)
    ? text(state).replace(/\b\d{1,2}(?::\d{2}(?:\.\d+)?|\.\d+)\b/, '<span class="game-clock">$&</span>')
    : text(state);
  const timing = (state ? '<span class="game-status">' + statusText + '</span>' : '') + networks;
  const total = board.totals?.find(item => item.eventId === game.id && belongsOnActiveBoard(item));
  return '<article class="game" id="pick-' + text(game.id) + '"><div class="game-meta ' + (game.state === 'live' ? 'live' : '') + '">'
    + '<strong class="game-league' + (game.postseason ? ' postseason" title="' + text(game.postseason) : '')
    + '">' + sportIcon(game.league)
    + '<span>' + text(game.postseason || labels[game.league]) + '</span></strong>'
    + '<span class="game-timing">' + timing + '</span></div>'
    + renderMarket(game) + (total ? renderMarket(total) : '') + '</article>';
}

function projectedGameTotal(game) {
  const score = game.home.score + game.away.score;
  if (!Number.isFinite(score) || game.state !== 'live') return null;

  const period = Number(game.period);
  const clockText = String(game.detail ?? '').match(/(?:^|\b)(\d{1,2}):(\d{2})(?:\b|$)/);
  if (!Number.isFinite(period) || period < 1 || !clockText) return null;

  const remainingSeconds = Number(clockText[1]) * 60 + Number(clockText[2]);
  const periodMinutes = game.league === 'ncaam' ? 20 : game.league === 'nba' ? 12 : 15;
  const regulationPeriods = ['ncaam'].includes(game.league) ? 2 : 4;
  const regulationMinutes = periodMinutes * regulationPeriods;
  let elapsedMinutes = (period - 1) * periodMinutes + (periodMinutes - remainingSeconds / 60);
  let projectionMinutes = regulationMinutes;

  if (period > regulationPeriods) {
    // Include overtime played in both the elapsed time and projection horizon.
    const overtimeMinutes = game.league === 'ncaam' ? 5 : 5;
    elapsedMinutes = regulationMinutes + (period - regulationPeriods - 1) * overtimeMinutes
      + (overtimeMinutes - remainingSeconds / 60);
    projectionMinutes = regulationMinutes + (period - regulationPeriods) * overtimeMinutes;
  } else {
    elapsedMinutes = Math.min(regulationMinutes, Math.max(0, elapsedMinutes));
  }

  if (elapsedMinutes <= 0 || remainingSeconds < 0) return null;
  return Math.round(score / elapsedMinutes * projectionMinutes);
}

function renderMarket(game) {
  const picked = game.picks?.[player];
  const open = game.timeKnown && game.state === 'pre' && Date.parse(game.start) > Date.now()
    && board.season !== 'settlement' && board.currentWeek === board.week;
  const editable = !!player && open && game.homeLine !== null;
  const opponents = opponentCount(game.picks, player);
  const liveResult = opponents > 0 ? livePickStatus(game, picked) : null;
  const finalOutcome = finalSpreadOutcome(game);
  const detailsLabel = lineDetailsLabel(game);
  const status = picked ? opponents + (opponents === 1 ? ' opponent' : ' opponents') + ' · '
    + '$' + opponents * board.stake : detailsLabel ? ''
      : game.isTotal ? 'Total locked' : game.lockedAt ? 'Line locked' : game.homeLine === null ? 'Spread unavailable' : 'Current line';
  const lineDetails = detailsLabel ? (status ? ' · ' : '')
    + '<button class="line-details" type="button" aria-haspopup="dialog" aria-expanded="false"'
    + ' aria-controls="line-movement-popover" popovertarget="line-movement-popover" data-line-details="' + text(game.id) + '">' + detailsLabel + '</button>' : '';
  const combined = ['live','final'].includes(game.state) && [game.home.score, game.away.score].every(Number.isFinite)
    ? game.state === 'live'
      ? '<span>Projected total: ' + (projectedGameTotal(game) ?? '—') + '</span>'
      : '<span>' + (game.home.score + game.away.score) + ' combined</span>'
    : '';
  return (game.isTotal ? '<div class="total-heading"><strong>Total points</strong>' + combined + '</div>' : '')
    + '<div class="teams">'
    + renderTeam(game, game.isTotal ? 'home' : 'away', editable, picked, picked === (game.isTotal ? 'home' : 'away') ? liveResult : null, finalOutcome)
    + renderTeam(game, game.isTotal ? 'away' : 'home', editable, picked, picked === (game.isTotal ? 'away' : 'home') ? liveResult : null, finalOutcome) + '</div>'
    + '<div class="game-bottom"><span>' + status + lineDetails + '</span>'
    + (liveResult ? '<span class="cover-margin cover-' + liveResult.outcome + '">' + text(liveResult.cover) + '</span>' : '')
    + (picked && editable ? '<button type="button" class="clear" data-game="' + game.id + '" data-side="clear"'
      + (saving ? ' disabled' : '') + '>Clear pick</button>' : '') + '</div>';
}

// Let the grid size each row to its content. A total spans two rows
// including their gutter. Picks can grow a row without reshuffling cards.
const threeColumnLayout = matchMedia('(width > 850px)');

function refreshGameLayout() {
  if (statementView) return;
  const columns = threeColumnLayout.matches ? 3 : multiColumnLayout.matches ? 2 : 1;
  const stacked = columns > 1;
  for (const grid of $('games').querySelectorAll('.game-grid')) {
    grid.classList.toggle('stacked-games', stacked);
    const nextRow = Array(columns).fill(1);
    for (const card of grid.children) {
      if (!stacked) {
        card.style.removeProperty('--game-grid-area');
        continue;
      }
      const row = Math.min(...nextRow);
      const column = nextRow.indexOf(row);
      const span = card.querySelector('.total-heading') ? 2 : 1;
      card.style.setProperty('--game-grid-area', row + ' / ' + (column + 1) + ' / span ' + span + ' / span 1');
      nextRow[column] += span;
    }
  }
}
multiColumnLayout.addEventListener('change', refreshGameLayout);
threeColumnLayout.addEventListener('change', refreshGameLayout);

function renderGames(slateDay = currentSlateDay()) {
  const days = [-2, -1, 0, 1, 2].map(offset => shiftDay(board.today, offset));
  if (!days.includes(activeDay)) activeDay = undefined;
  const selectedDay = activeDay ?? slateDay;
  if (dayInput.options[0]?.value !== days[0]) {
    dayInput.replaceChildren(...days.map(day => {
      const relative = relativeDayLabel(day, board.today);
      const label = relative ? relative + ' · ' + formatDay(day, shortDate) : formatDay(day);
      return new Option(label, day);
    }));
  }
  if (dayInput.value !== selectedDay) dayInput.value = selectedDay;
  const matches = board.games.filter(game => !game.isTotal && (belongsOnActiveBoard(game)
    || board.totals?.some(t => t.eventId === game.id && belongsOnActiveBoard(t)))
    && localGameDay(game) === selectedDay);
  const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start);
  const hasConfirmedStart = game => game.state === 'pre' && game.timeKnown;
  const live = [];
  const upcoming = [];
  const completed = [];
  for (const game of matches) {
    if (game.state === 'live') live.push(game);
    else if (game.state === 'final' || game.state === 'void') completed.push(game);
    else upcoming.push(game);
  }
  live.sort(byStart);
  upcoming.sort((a, b) => Number(hasConfirmedStart(b)) - Number(hasConfirmedStart(a)) || byStart(a, b));
  // The score feed gives us start times, but no completion timestamps.
  completed.sort((a, b) => byStart(b, a));

  const groups = [['Live now', live], ['Upcoming', upcoming], ['Completed', completed]];
  const focusedLineDetails = lineMovementTrigger && document.activeElement === lineMovementTrigger;
  $('games').innerHTML = groups.filter(([, games]) => games.length)
    .map(([label, games]) => '<section class="game-group"><h3>' + label + '</h3><div class="game-grid">'
      + games.map(renderGame).join('') + '</div></section>').join('')
    || '<p class="empty">No matchups on this board yet.</p>';
  postseasonSizes.disconnect();
  $('games').querySelectorAll('.postseason').forEach(label => postseasonSizes.observe(label));
  refreshGameLayout();
  if (lineMovementTrigger) {
    const replacement = [...$("games").querySelectorAll("[data-line-details]")].find(el => el.dataset.lineDetails === lineMovementTrigger.dataset.lineDetails);
    if (replacement && updateLineMovement(replacement.dataset.lineDetails)) {
      lineMovementTrigger = replacement;
      replacement.setAttribute('aria-expanded', 'true');
      if (focusedLineDetails) replacement.focus({ preventScroll: true });
      positionLineMovement();
    } else {
      lineMovement.hidePopover();
    }
  }
}

function settlementPlan(standings) {
  const debtors = standings.filter(row => row.settled < 0)
    .map(row => ({ name: row.name, remaining: -row.settled }))
    .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
  const creditors = standings.filter(row => row.settled > 0)
    .map(row => ({ name: row.name, remaining: row.settled }))
    .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
  let best;

  function search(transfers) {
    if (best && transfers.length >= best.length) return;
    const debtor = debtors.find(item => item.remaining > 0);
    if (!debtor) {
      best = transfers;
      return;
    }
    const triedAmounts = new Set();
    for (const creditor of creditors) {
      if (!creditor.remaining || triedAmounts.has(creditor.remaining)) continue;
      triedAmounts.add(creditor.remaining);
      const amount = Math.min(debtor.remaining, creditor.remaining);
      debtor.remaining -= amount;
      creditor.remaining -= amount;
      search([...transfers, { from: debtor.name, to: creditor.name, amount }]);
      debtor.remaining += amount;
      creditor.remaining += amount;
    }
  }

  search([]);
  return best ?? [];
}

function renderSettlements() {
  const plan = settlementPlan(board.standings);
  $('settlements').innerHTML = plan.length
    ? '<ol class="settlement-list">' + plan.map(payment => '<li><span><strong>' + text(payment.from)
      + '</strong> pays <strong>' + text(payment.to) + '</strong></span><strong class="points">$'
      + payment.amount + '</strong></li>').join('') + '</ol>'
    : '<p class="empty">No payments needed. Everyone is even.</p>';
}

function offshoreTeamName(name, abbr, league) {
  if (league !== 'ncaaf' && league !== 'ncaam') return name;
  if (name === 'Alabama') return 'BAMA';
  if (/^San Jos[eé] (?:St\.?|State)$/i.test(name)) return 'SJSU';
  return abbr || name;
}

function renderOffshoreNotes() {
  const target = $('offshore-notes');
  const notes = board.offshoreNotes;
  if (!notes) {
    target.innerHTML = '<p class="empty">Stats will appear after the first settled bet.</p>';
    return;
  }
  const { rivalry, biggestWin, biggestLoss, bestUnderdog, worstUnderdog, closestCover, lopsided,
    tightestRivalry, comeback, losingTeam, activeStreak, activeLosingStreak, biggestUpset,
    mostBetGame, favoriteTeam, popularSport, longestStreak, longestLosingStreak, biggestUnderdog, biggestDay, worstDay } = notes;
  const sportNames = { ...labels, nfl: 'Pro football', nba: 'Pro basketball' };
  const sportRecord = (record) => record
    ? record.name + ' · ' + record.percentage + '% (' + record.wins + '–' + record.losses + ')'
    : 'Not enough results yet';
  const rows = [
    ['Bets settled', notes.settled.toLocaleString()],
    ['Total wagered', '$' + notes.wagered.toLocaleString()],
    ['Most popular sport', popularSport && sportNames[popularSport.league] + ' · '
      + Math.round(popularSport.count / notes.settled * 100) + '%'],
    ['Most-bet game', mostBetGame && mostBetGame.match + ' · ' + mostBetGame.count
      + (mostBetGame.count === 1 ? ' bet' : ' bets'), null, mostBetGame?.league],
    ['Favorite team to bet on', favoriteTeam && offshoreTeamName(favoriteTeam.name, favoriteTeam.abbr, favoriteTeam.league) + ' · ' + favoriteTeam.count
      + (favoriteTeam.count === 1 ? ' pick' : ' picks'), null, favoriteTeam?.league],
    ['Team that burned us', losingTeam && offshoreTeamName(losingTeam.name, losingTeam.abbr, losingTeam.league) + ' · ' + losingTeam.losses
      + (losingTeam.losses === 1 ? ' losing pick' : ' losing picks'), null, losingTeam?.league],
    ['Most frequent matchup', rivalry && rivalry.first + ' & ' + rivalry.second + ' · ' + rivalry.count],
    ['Rivalry deadlock', tightestRivalry && tightestRivalry.first + ' & ' + tightestRivalry.second + ' · '
      + tightestRivalry.firstWins + '–' + tightestRivalry.secondWins + ' in ' + tightestRivalry.count + ' bets'],
    ['Most lopsided rivalry', lopsided && (lopsided.firstWins > lopsided.secondWins
      ? lopsided.first + ' over ' + lopsided.second : lopsided.second + ' over ' + lopsided.first)
      + ' · ' + Math.max(lopsided.firstWins, lopsided.secondWins) + '–' + Math.min(lopsided.firstWins, lopsided.secondWins)],
    ['Hot right now', activeStreak && activeStreak.name + ' · ' + activeStreak.count
      + (activeStreak.count === 1 ? ' straight win' : ' straight wins')],
    ['Cold right now', activeLosingStreak && activeLosingStreak.name + ' · ' + activeLosingStreak.count
      + (activeLosingStreak.count === 1 ? ' straight loss' : ' straight losses')],
    ['Longest winning streak', longestStreak && longestStreak.name + ' · ' + longestStreak.count
      + (longestStreak.count === 1 ? ' game' : ' games')],
    ['Longest losing streak', longestLosingStreak && longestLosingStreak.name + ' · ' + longestLosingStreak.count
      + (longestLosingStreak.count === 1 ? ' game' : ' games')],
    ['Biggest comeback', comeback && comeback.name + ' · ' + signedMoney(comeback.amount) + ' from ' + signedMoney(comeback.low),
      comeback && 'From the lowest end-of-day balance to ' + signedMoney(comeback.balance) + ' today'],
    ['Biggest day', biggestDay && biggestDay.name + ' · ' + signedMoney(biggestDay.amount),
      biggestDay && formatDay(biggestDay.day, shortDate)],
    ['Worst day', worstDay && worstDay.name + ' · ' + signedMoney(worstDay.amount),
      worstDay && formatDay(worstDay.day, shortDate)],
    ['Best underdog record', bestUnderdog && bestUnderdog.name + ' · ' + bestUnderdog.wins + '–' + bestUnderdog.losses],
    ['Worst underdog record', worstUnderdog && worstUnderdog.name + ' · ' + worstUnderdog.wins + '–' + worstUnderdog.losses],
    ['Biggest win on one game', biggestWin && biggestWin.names.join(' & ') + ' · $' + biggestWin.amount, biggestWin?.match, biggestWin?.league],
    ['Biggest loss on one game', biggestLoss && biggestLoss.names.join(' & ') + ' · ' + signedMoney(biggestLoss.amount), biggestLoss?.match, biggestLoss?.league],
    ['Biggest underdog to cover', biggestUnderdog && offshoreTeamName(biggestUnderdog.winner, biggestUnderdog.winnerAbbr, biggestUnderdog.league) + ' +' + biggestUnderdog.spread
     , biggestUnderdog?.match, biggestUnderdog?.league],
    ['Biggest outright upset', biggestUpset && offshoreTeamName(biggestUpset.winner, biggestUpset.winnerAbbr, biggestUpset.league) + ' +' + biggestUpset.spread
     , biggestUpset?.match, biggestUpset?.league],
    ['Closest cover', closestCover && offshoreTeamName(closestCover.winner, closestCover.winnerAbbr, closestCover.league) + ' · ' + closestCover.margin
      + (closestCover.margin === 1 ? ' point' : ' points'), closestCover?.match, closestCover?.league],
    ['Best CFB winning percentage', sportRecord(notes.sportRecords?.ncaaf)],
    ['Best NFL winning percentage', sportRecord(notes.sportRecords?.nfl)],
    ['Best CBB winning percentage', sportRecord(notes.sportRecords?.ncaam)],
  ];
  target.innerHTML = '<ul class="settlement-list">' + rows
    .map(([label, value, detail, league]) => {
      const icon = sportIcon(league, true);
      return '<li><span>' + text(label) + '</span><strong'
        + (detail ? ' title="' + text(detail) + '"' : '') + '>' + text(value ?? '—')
        + (icon ? ' ·&nbsp;' + icon : '') + '</strong></li>';
    }).join('') + '</ul>';
}

function namesLabel(rows) {
  const names = rows.map(row => row.name);
  if (names.length < 2) return names[0] ?? '';
  if (names.length === 2) return names.join(' & ');
  return names.slice(0, -1).join(', ') + ' & ' + names.at(-1);
}

function countLeader(rows, field, empty = 'No wins yet') {
  const maximum = Math.max(0, ...rows.map(row => row[field]));
  if (!maximum) return { value: empty, detail: '' };
  const leaders = rows.filter(row => row[field] === maximum);
  return { value: namesLabel(leaders), detail: maximum + ' ' + (maximum === 1 ? 'win' : 'wins') };
}

function percentageLeader(rows, field, empty) {
  const eligible = rows.filter(row => row.games > 0);
  if (!eligible.length) return { value: 'No bets yet', detail: '' };
  const maximum = Math.max(...eligible.map(row => row[field] / row.games));
  if (!maximum) return { value: empty, detail: '' };
  const leaders = eligible.filter(row => Math.abs(row[field] / row.games - maximum) < Number.EPSILON);
  const leader = leaders[0];
  return {
    value: namesLabel(leaders),
    detail: Math.round(maximum * 100) + '%'
      + (leaders.length === 1 ? ' · ' + leader[field] + ' of ' + leader.games + ' picks' : ' of their picks'),
  };
}

function renderGroupStats() {
  const stats = board.groupStats;
  if (!stats) {
    $('group-stats').innerHTML = '<p class="empty">Group stats will appear as picks face off.</p>';
    return;
  }
  const rows = stats.players;
  const maximumGames = Math.max(0, ...rows.map(row => row.games));
  const mostGames = maximumGames ? {
    value: namesLabel(rows.filter(row => row.games === maximumGames)),
    detail: maximumGames + ' ' + (maximumGames === 1 ? 'game' : 'games'),
  } : { value: 'No bets yet', detail: '' };
  const cards = [
    { label: 'Total bet by the group', value: '$' + stats.totalDollars.toLocaleString(),
      detail: stats.totalWagers + ' head-to-head ' + (stats.totalWagers === 1 ? 'wager' : 'wagers'), total: true },
    { label: 'Most games bet', ...mostGames },
    { label: 'Underdog picks', ...percentageLeader(rows, 'underdogs', 'No underdog picks yet') },
    { label: 'Most underdog wins', ...countLeader(rows, 'underdogWins') },
    { label: 'Favorite picks', ...percentageLeader(rows, 'favorites', 'No favorite picks yet') },
    { label: 'Most favorite wins', ...countLeader(rows, 'favoriteWins') },
    { label: 'Home-team picks', ...percentageLeader(rows, 'home', 'No home-team picks yet') },
    { label: 'Most home-team wins', ...countLeader(rows, 'homeWins') },
    { label: 'Road-team picks', ...percentageLeader(rows, 'road', 'No road-team picks yet') },
    { label: 'Most road-team wins', ...countLeader(rows, 'roadWins') },
  ];
  $('group-stats').innerHTML = cards.map(card => '<article class="stat-card' + (card.total ? ' stat-total' : '') + '">'
    + '<span class="stat-label">' + text(card.label) + '</span>'
    + '<strong class="stat-value">' + text(card.value) + '</strong>'
    + (card.detail ? '<span class="stat-detail">' + text(card.detail) + '</span>' : '') + '</article>').join('');
}

function drawStatementChart() {
  const trend = board?.standings.find(row => row.name === player)?.trend;
  if (!trend?.length || !$('statement-trend').clientWidth) return;
  const context = statementChart.getContext('2d');
  if (!context) return;
  const width = statementChart.clientWidth;
  const height = statementChart.clientHeight;
  const scale = window.devicePixelRatio || 1;
  statementChart.width = Math.round(width * scale);
  statementChart.height = Math.round(height * scale);
  context.scale(scale, scale);

  const dayTime = day => Date.parse(day + 'T00:00:00Z');
  const firstDay = dayTime(trend[0].day) - 86400000;
  const last = trend.at(-1);
  const duration = dayTime(last.day) - firstDay;
  const totals = trend.map(point => point.total);
  const min = Math.min(0, ...totals);
  const max = Math.max(0, ...totals);
  const x = day => 6 + (dayTime(day) - firstDay) / duration * (width - 12);
  const y = total => min === max ? height / 2 : 8 + (max - total) / (max - min) * (height - 16);
  const colors = getComputedStyle(statementChart);

  context.strokeStyle = colors.getPropertyValue('--border').trim();
  context.setLineDash([3, 5]);
  context.beginPath();
  context.moveTo(0, y(0));
  context.lineTo(width, y(0));
  context.stroke();

  const color = colors.getPropertyValue(last.total < 0 ? '--red' : last.total > 0 ? '--green' : '--muted').trim();
  context.strokeStyle = context.fillStyle = color;
  context.setLineDash([]);
  context.lineWidth = 2;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(6, y(0));
  let previous = 0;
  for (const point of trend) {
    context.lineTo(x(point.day), y(previous));
    context.lineTo(x(point.day), y(point.total));
    previous = point.total;
  }
  context.stroke();
  context.beginPath();
  context.arc(x(last.day), y(last.total), 3.5, 0, Math.PI * 2);
  context.fill();
}

function nightlyRecap(pairs, day, name, label, soFar = false) {
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let total = 0;
  let hasUnsettledBets = false;
  for (const pair of pairs) {
    const perspective = pair.first === name ? 1 : -1;
    for (const game of pair.games) {
      if (game.day !== day || game.state === 'void' || game.state === 'postponed') continue;
      if (!game.settled) {
        hasUnsettledBets = true;
        continue;
      }
      const amount = game.points * perspective;
      total += amount;
      if (amount > 0) wins++;
      else if (amount < 0) losses++;
      else pushes++;
    }
  }
  if (!wins && !losses && !pushes) return '';
  const record = [wins, losses, ...(pushes ? [pushes] : [])].join('–');
  const result = total > 0 ? 'netted 

function balanceRecap(pairs, games, slateDay, today, name) {
  const label = relativeDayLabel(slateDay, today) || formatDay(slateDay);
  const slate = games.filter(game => game.day === slateDay);
  const started = slate.some(game => game.state === 'live' || game.state === 'final');
  const soFar = started && slate.some(game => game.state === 'live' || game.state === 'pre');
  const previousDay = shiftDay(slateDay, -1);
  return nightlyRecap(pairs, slateDay, name, label, soFar)
    || (started ? label + ': no bets settled yet.'
      : nightlyRecap(pairs, previousDay, name, relativeDayLabel(previousDay, today) || formatDay(previousDay)));
}

function renderBalanceSummary(slateDay) {
  const row = board.standings.find(item => item.name === player);
  if (!row) return;
  balanceSummary.hidden = false;
  const settled = $('statement-settled');
  $('statement-settled-amount').textContent = signedMoney(row.settled);
  settled.className = 'statement-value points ' + pointClass(row.settled);
  const live = $('statement-live');
  live.textContent = signedMoney(row.live);
  live.className = 'points ' + pointClass(row.live);
  live.parentElement.hidden = investView && !hasLiveMatchedBet(player);
  if (investView) {
    const pairs = board.pairs.filter(pair => pair.first === player || pair.second === player);
    const recap = live.parentElement.hidden ? balanceRecap(pairs, board.games, slateDay, board.today, player) : '';
    const recapLine = $('statement-recap');
    recapLine.hidden = !recap;
    $('statement-recap-text').textContent = recap;
    const stickySettled = $('sticky-settled');
    stickySettled.textContent = settled.textContent;
    stickySettled.className = 'points ' + pointClass(row.settled);
    const activeBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'live').length, 0);
    const upcomingBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'pre').length, 0);
    const activeLabel = activeBets + (activeBets === 1 ? ' active bet' : ' active bets');
    const upcomingLabel = upcomingBets + (upcomingBets === 1 ? ' upcoming bet' : ' upcoming bets');
    $('sticky-active-bets').textContent = upcomingBets > 0
      ? activeBets > 0 ? activeLabel + ' · ' + upcomingLabel : upcomingLabel
      : activeLabel;
    renderBalanceHistory();
  }
  if (!statementView) return;
  const trend = row.trend ?? [];
  $('statement-trend').hidden = !trend.length;
  if (!trend.length) return;
  $('statement-to').textContent = formatDay(trend.at(-1).day, shortDate);
  statementChart.setAttribute('aria-label', 'Settled balance by game date: '
    + trend.map(point => formatDay(point.day, shortDate) + ' ' + signedMoney(point.total)).join(', '));
  drawStatementChart();
}

if (investView && typeof IntersectionObserver === 'function') {
  stickyBalance.hidden = false;
  let stickyCanShow = true;

  const hideStickyBalance = () => {
    stickyBalance.classList.remove('is-visible');
    stickyBalance.inert = true;
  };

  const summaryObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      stickyCanShow = true;
      return;
    }
    const { bottom, height } = entry.boundingClientRect;
    const show = stickyCanShow && height > 0 && bottom <= 0;
    if (show) {
      stickyBalance.classList.add('is-visible');
      stickyBalance.inert = false;
    }
  });
  summaryObserver.observe(balanceSummary);

  const mastheadObserver = new IntersectionObserver(([entry]) => {
    const mastheadAboveViewport = entry.boundingClientRect.bottom <= 0;
    if (entry.isIntersecting) {
      stickyCanShow = false;
      hideStickyBalance();
    } else if (mastheadAboveViewport) {
      stickyCanShow = true;
    }
  });
  const masthead = document.querySelector('.masthead');
  if (masthead) mastheadObserver.observe(masthead);
}

if (statementView && typeof ResizeObserver === 'function') {
  new ResizeObserver(drawStatementChart).observe($('statement-trend'));
}

function render({ force = false } = {}) {
  refreshStatus();
  if (!board) return;
  const slateDay = currentSlateDay();
  const signature = JSON.stringify([board.week, board.today, board.history, board.games, board.pairs, board.groupStats, board.offshoreNotes,
    statementView || investView ? board.standings : null, slateDay, saving]);
  if (!force && signature === lastRender) return;
  lastRender = signature;

  const focused = document.activeElement;
  const focusedButton = focused.dataset.game && focused.dataset.side
    ? [...$('games').querySelectorAll('button[data-game]')].find(button => button === focused) : null;
  const focusedPair = focused.closest('.balance-item')?.dataset.pair;
  $('balances').ariaBusy = 'false';
  $('games').ariaBusy = 'false';

  const activePlayers = playersWithBets(board.pairs);
  renderBalances(activePlayers);
  renderGames(slateDay);
  renderSettlements();
  renderOffshoreNotes();
  renderGroupStats();
  if (statementView || investView) renderBalanceSummary(slateDay);
  const rankedStandings = board.standings.filter(row => activePlayers.has(row.name))
    .sort((a, b) => b.settled - a.settled || a.name.localeCompare(b.name));
  $('ranks').innerHTML = rankedStandings.length
    ? '<table class="rank-table"><thead><tr><th scope="col">Player</th>'
    + '<th scope="col" aria-sort="descending">Owed net</th>'
    + '<th scope="col">' + projectedBalanceLabel + '</th></tr></thead><tbody>' + rankedStandings.map(row => '<tr><th scope="row">'
    + text(row.name) + '</th><td class="points ' + pointClass(row.settled) + '">' + signedMoney(row.settled)
    + '</td><td class="points ' + pointClass(row.live) + '"'
    + (investView && !hasLiveMatchedBet(row.name) ? ' aria-label="No active matched bet"' : '') + '>'
    + (investView && !hasLiveMatchedBet(row.name) ? '' : signedMoney(row.live)) + '</td></tr>').join('')
    + '</tbody></table>'
    : '<p class="empty">Players will appear after their first matched bet.</p>';
  boardContent.removeAttribute('data-loading');
  if (focusedButton) {
    const { game, side } = focusedButton.dataset;
    $('games').querySelector('[data-game="' + game + '"][data-side="' + side + '"]')?.focus({ preventScroll: true });
  }
  if (focusedPair) {
    const row = $('balances').querySelector('[data-pair="' + focusedPair + '"]');
    row?.querySelector(':scope > summary')?.focus({ preventScroll: true });
  }
}

async function readResponse(response) {
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.error || 'The board is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return body;
}

async function load() {
  if (!player) return;
  if (updating) return updating;
  updating = (async () => {
    try {
      const refreshHistory = historyPanel.open && !historyPlayerInput.disabled;
      const openHistoryRequest = historyRequest;
      const url = statementView ? '/api/board?view=statement'
        : refreshHistory ? '/api/board?view=history' : '/api/board';
      const next = await readResponse(await fetch(url, { cache: 'no-store' }));
      next.games.push(...(next.totals ?? []));
      if (board && board.season !== 'archived' && next.season === 'archived') {
        location.reload();
        return;
      }
      board = next;
      updateSeason(next,player);
      loadError = '';
      render();
      if (next.transactions && historyPanel.open && openHistoryRequest === historyRequest) {
        bettingHistory = next;
        renderBettingHistory(next, historyPlayerInput.value);
      }
      scrollToReminderGame();
    } catch (err) {
      if (err.status === 401) {
        await checkIdentity();
        return;
      }
      loadError = err.message;
      refreshStatus();
      if (!board) {
        $('balances').ariaBusy = 'false';
        $('games').ariaBusy = 'false';
        $('balances').innerHTML = '<p class="empty">Waiting for the shared balances. Retrying shortly…</p>';
        $('games').innerHTML = '<p class="empty">Waiting for the matchup board…</p>';
      }
    }
  })();
  try { await updating; } finally { updating = undefined; }
}

function scrollToReminderGame() {
  const match = /^#pick-((?:nfl|ncaaf|ncaam|nba|ucl)(?::|%3A)\d+)$/i.exec(location.hash);
  if (!match || !player || !board) return;
  const gameId = decodeURIComponent(match[1]);
  const game = board.games.find(item => item.id === gameId);
  if (game) {
    activeDay = localGameDay(game);
    renderGames();
  }
  const target = $('pick-' + gameId) ?? $('matchups-heading');
  history.replaceState(history.state, '', location.pathname + location.search);
  const offset = stickyBalance.offsetHeight;
  window.scrollBy(0, target.getBoundingClientRect().top - offset - 12);
}

window.addEventListener('hashchange', scrollToReminderGame);

async function showBoard(name, showGuide = false) {
  if (playerDialog.open) playerDialog.close();
  player = name;
  $('player-name').textContent = name;
  $('identity').title = 'Playing as ' + name;
  $('identity').hidden = false;
  setAlertsAvailable(true);
  $('identity-status').hidden = true;
  boardContent.hidden = false;
  $('board-footer').hidden = false;
  render({ force: true });
  load();
  if (showGuide) openGuide();
}

async function checkIdentity() {
  const retry = $('retry-identity');
  retry.hidden = true;
  $('identity-message').textContent = 'Checking this browser…';
  try {
    const identity = await readResponse(await fetch('/api/player', { cache: 'no-store' }));
    if (identity.player) {
      await showBoard(identity.player);
      return;
    }
    player = undefined;
    $('identity').hidden = true;
    setAlertsAvailable(false);
    $('identity-status').hidden = true;
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    nameInput.length = 1;
    for (const name of [...identity.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    pinModes = identity.pinModes ?? {};
    lockedPlayer = identity.lockedPlayer;
    nameInput.value = lockedPlayer ?? '';
    nameInput.disabled = Boolean(lockedPlayer);
    updatePlayerForm();
    if (!playerDialog.open) playerDialog.showModal();
    if (lockedPlayer) playerPin.focus();
  } catch (error) {
    player = undefined;
    $('identity').hidden = true;
    setAlertsAvailable(false);
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    if (playerDialog.open) playerDialog.close();
    $('identity-status').hidden = false;
    $('identity-message').textContent = error.message;
    retry.hidden = false;
  }
}

playerDialog.addEventListener('cancel', event => {
  if (!switchingPlayer) event.preventDefault();
});
playerDialog.addEventListener('close', () => {
  if (switchingPlayer) {
    switchingPlayer = false;
    lockedPlayer = player;
    nameInput.disabled = true;
    updatePlayerForm();
  }
});
$('cancel-player-switch').addEventListener('click', () => playerDialog.close());
$('retry-identity').addEventListener('click', checkIdentity);
function updatePlayerForm() {
  const name = nameInput.value;
  const mode = pinModes[name];
  const create = mode === 'create';
  $('choose-title').textContent = switchingPlayer ? 'Switch player' : lockedPlayer ? (create ? 'Set up your PIN' : 'Enter your PIN') : 'Who’s picking?';
  $('choose-description').textContent = switchingPlayer
    ? 'Choose the player for this browser. Their PIN is required to switch.'
    : 'Choose your own name. This browser will remember you for future visits.';
  $('cancel-player-switch').hidden = !switchingPlayer;
  $('player-pin-fields').hidden = !mode;
  $('player-pin-repeat-fields').hidden = !create;
  $('player-pin-help').textContent = create
    ? 'Create a four-digit PIN so only you can pick under your name. Fripp remembers you here, so you’ll only need the PIN in a new browser or on a new device.'
    : 'Enter the four-digit PIN you created. If you need help, contact Brad.';
  playerPin.autocomplete = create ? 'new-password' : 'current-password';
  playerPin.disabled = !mode;
  playerPin.required = Boolean(mode);
  repeatPin.disabled = !create;
  repeatPin.required = create;
  playerPin.value = '';
  repeatPin.value = '';
  confirmPlayer.disabled = !name;
  confirmPlayer.textContent = create ? 'Save PIN' : name ? 'Continue as ' + name : 'Continue';
  $('player-error').hidden = true;
}

nameInput.addEventListener('change', updatePlayerForm);

$('player-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (confirmPlayer.disabled) return;
  const name = nameInput.value;
  const mode = pinModes[name];
  const errorMessage = $('player-error');
  if (mode === 'create' && playerPin.value !== repeatPin.value) {
    errorMessage.textContent = 'Those PINs don’t match. Try again.';
    errorMessage.hidden = false;
    repeatPin.focus();
    return;
  }
  nameInput.disabled = true;
  confirmPlayer.disabled = true;
  errorMessage.hidden = true;
  try {
    const response = await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, ...(mode && { pin: playerPin.value, pinMode: mode }), ...(switchingPlayer && { switching: true }) }),
    });
    if (response.status === 409 && mode) {
      const conflict = await response.clone().json().catch(() => null);
      if (conflict?.pinMode && conflict.pinMode !== mode) {
        pinModes[name] = conflict.pinMode;
        updatePlayerForm();
      }
    }
    const identity = await readResponse(response);
    playerPin.value = '';
    repeatPin.value = '';
    const wasSwitching = switchingPlayer;
    switchingPlayer = false;
    await showBoard(identity.player, !wasSwitching && !lockedPlayer && mode !== 'enter');
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    nameInput.disabled = Boolean(lockedPlayer);
    confirmPlayer.disabled = !nameInput.value;
  }
});

const guideLink = $('guide-link');
const guideDialog = $('guide-dialog');
let guideRequest;
guideLink.addEventListener('click', event => {
  if (typeof guideDialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openGuide();
});

function openGuide() {
  if (typeof guideDialog.showModal !== 'function' || guideDialog.open) return;
  guideDialog.showModal();
  if (guideRequest) return;
  const status = $('guide-status');
  const fallback = $('guide-fallback');
  status.textContent = 'Loading guide…';
  fallback.hidden = true;
  guideRequest = fetch(guideLink.href).then(async response => {
    if (!response.ok) throw new Error('Guide unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const sections = page.querySelectorAll('main.how-to-play > section');
    if (!sections.length) throw new Error('Guide sections unavailable');
    sections.forEach(section => section.classList.remove('board-panel'));
    $('guide-content').replaceChildren(...sections);
  }).catch(() => {
    status.textContent = 'Could not load the guide.';
    fallback.hidden = false;
    guideRequest = undefined;
  });
}

for (const label of document.querySelectorAll('[data-projected-balance-label]')) {
  label.textContent = projectedBalanceLabel;
}
for (const button of document.querySelectorAll('.panel-info[aria-controls]')) {
  const dialog = $(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => dialog.showModal());
}

for (const dialog of document.querySelectorAll('.guide-dialog:not(#settle-poll)')) {
  const isOnBackdrop = event => {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  let startedOnBackdrop = false;
  dialog.addEventListener('pointerdown', event => {
    startedOnBackdrop = isOnBackdrop(event);
  });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && isOnBackdrop(event)) dialog.close();
    startedOnBackdrop = false;
  });
}

let historyRequest;
let bettingHistory;
historyPlayerInput.addEventListener('change', () => {
  if (bettingHistory) renderBettingHistory(bettingHistory, historyPlayerInput.value);
});

historyPanel.addEventListener('toggle', async () => {
  historyRequest?.abort();
  historyPlayerInput.disabled = true;
  historyChart.hidden = true;
  if (!historyPanel.open) return;
  historyPlayerInput.replaceChildren(new Option('You (' + player + ')', player));
  const request = new AbortController();
  historyRequest = request;
  historyList.innerHTML = '<p class="empty" role="status">Loading betting history…</p>';
  try {
    const history = await readResponse(await fetch('/api/board?view=history', {
      cache: 'no-store', signal: request.signal,
    }));
    if (request.signal.aborted || !historyPanel.open) return;
    bettingHistory = history;
    const names = playersWithBets(history.pairs);
    names.delete(player);
    for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
      historyPlayerInput.add(new Option(name, name));
    }
    historyPlayerInput.disabled = false;
    renderBettingHistory(history, player);
  } catch {
    if (request.signal.aborted || !historyPanel.open) return;
    historyList.innerHTML = '<p class="empty" role="status">Could not load betting history. Close and reopen this section to retry.</p>';
  }
});

dayInput.addEventListener('change', () => {
  if (!board) return;
  const slateDay = currentSlateDay();
  activeDay = dayInput.value === slateDay ? undefined : dayInput.value;
  renderGames(slateDay);
});

function updateLineMovement(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!lineDetailsLabel(game)) return;

  const pick = game.picks?.[player];
  const side = pick ?? 'home';
  const sign = game.isTotal || side === 'home' ? 1 : -1;
  const formatLine = game.isTotal ? String : lineLabel;
  const lockedLine = sign * game.homeLine;
  const isLocked = Boolean(game.lockedAt);
  const market = isLocked ? game.marketHomeLine : game.homeLine;
  const marketLine = Number.isFinite(market) ? sign * market : null;
  const locked = formatLine(lockedLine);
  $('line-movement-title').textContent = game.isTotal ? (pick ? totalSide(pick) : 'Total points') : game[side].name;
  const opening = $('line-movement-opening');
  const hasOpening = Number.isFinite(game.openingHomeLine);
  opening.hidden = isLocked && !hasOpening;
  $('line-movement-opening-label').hidden = opening.hidden;
  opening.textContent = hasOpening ? formatLine(sign * game.openingHomeLine) : 'Unavailable';
  const lockedValue = $('line-movement-locked');
  lockedValue.hidden = lockedValue.previousElementSibling.hidden = !isLocked;
  lockedValue.textContent = locked;
  $('line-movement-current').textContent = marketLine === null ? 'Unavailable' : formatLine(marketLine);
  const indicator = $('line-movement-indicator');
  indicator.hidden = !pick || marketLine === null || lockedLine === marketLine;
  if (!indicator.hidden) {
    const better = game.isTotal && side === 'home' ? lockedLine < marketLine : lockedLine > marketLine;
    indicator.textContent = better ? '😎' : '😬';
    indicator.setAttribute('aria-label', better ? 'Better than the current market for your pick'
      : 'Worse than the current market for your pick');
  }
  $('line-movement-note').hidden = !pick;
  $('line-movement-note-text').textContent = pick ? 'Your pick still uses ' + locked + '.' : '';
  return true;
}

function positionPopover(popover, trigger, preferAbove = true) {
  const anchor = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const edge = 8;
  const gap = 6;
  if (anchor.bottom <= 0 || anchor.top >= viewportHeight) {
    popover.hidePopover();
    return;
  }
  const below = anchor.bottom + gap;
  const above = anchor.top - height - gap;
  const placeAbove = above >= edge && (preferAbove || below + height + edge > viewportHeight);
  const top = placeAbove ? above : below;
  popover.dataset.placement = placeAbove ? 'above' : 'below';
  popover.style.left = Math.max(edge, Math.min(anchor.left, viewportWidth - width - edge)) + 'px';
  popover.style.top = Math.max(edge, Math.min(top, viewportHeight - height - edge)) + 'px';
}

function positionLineMovement() {
  if (lineMovementTrigger) positionPopover(lineMovement, lineMovementTrigger);
}

lineMovement.addEventListener('beforetoggle', event => {
  if (event.newState === 'closed') {
    lineMovementTrigger?.setAttribute('aria-expanded', 'false');
    lineMovementTrigger = undefined;
  } else {
    lineMovement.removeAttribute('data-scroll-dismissed');
  }
});
const profileButton = $('identity');
const profilePopover = $('profile-popover');
profilePopover.addEventListener('beforetoggle', event => {
  profileButton.setAttribute('aria-expanded', String(event.newState === 'open'));
});
profileButton.addEventListener('click', event => {
  event.preventDefault();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.hidePopover();
  } else {
    profilePopover.removeAttribute('data-scroll-dismissed');
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

$('switch-player').addEventListener('click', async () => {
  profilePopover.hidePopover();
  const message = $('profile-error');
  message.hidden = true;
  try {
    const options = await readResponse(await fetch('/api/player?switch=1', { cache: 'no-store' }));
    if (!options.player || options.player !== player) throw new Error('Could not verify this player session. Reload and try again.');
    switchingPlayer = true;
    lockedPlayer = null;
    pinModes = options.pinModes ?? {};
    nameInput.length = 1;
    nameInput.options[0].textContent = 'Choose a player';
    for (const name of [...options.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    nameInput.value = '';
    nameInput.disabled = false;
    updatePlayerForm();
    playerDialog.showModal();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

window.addEventListener('resize', () => {
  positionLineMovement();
  if (profilePopover.matches(':popover-open')) positionPopover(profilePopover, profileButton, false);
});
window.addEventListener('scroll', () => {
  lineMovement.toggleAttribute('data-scroll-dismissed', true);
  if (lineMovementTrigger) lineMovement.hidePopover();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.setAttribute('data-scroll-dismissed', '');
    profilePopover.hidePopover();
  }

  if (!investView || !CSS.supports('selector(select:open::picker(select))')) return;
  const select = document.querySelector(':is(#game-day, #history-player, #player):open');
  if (!select || getComputedStyle(select).appearance !== 'base-select') return;

  select.setAttribute('data-scroll-dismissed', '');
  // Opening an auto popover dismisses the browser's select picker.
  const dismissPicker = document.createElement('div');
  dismissPicker.popover = 'auto';
  dismissPicker.hidden = true;
  document.body.append(dismissPicker);
  dismissPicker.showPopover();
  dismissPicker.remove();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => select.removeAttribute('data-scroll-dismissed'));
  });
}, { passive: true });

// Native outside dismissal can close the popover before the click handler runs.
let lineMovementAtPointerDown;
window.addEventListener('pointerdown', () => {
  lineMovementAtPointerDown = lineMovementTrigger;
}, { capture: true });

$('games').addEventListener('click', async event => {
  const previousTrigger = event.detail > 0 ? lineMovementAtPointerDown : undefined;
  lineMovementAtPointerDown = undefined;
  const details = event.target.closest('button[data-line-details]');
  if (details) {
    event.preventDefault();
    if (lineMovementTrigger === details || previousTrigger === details) {
      if (lineMovementTrigger) lineMovement.hidePopover();
    } else if (updateLineMovement(details.dataset.lineDetails)) {
      lineMovementTrigger?.setAttribute('aria-expanded', 'false');
      lineMovementTrigger = details;
      details.setAttribute('aria-expanded', 'true');
      if (!lineMovement.matches(':popover-open')) lineMovement.showPopover({ source: details });
      positionLineMovement();
    }
    return;
  }
  const soccerHelp = event.target.closest('button[data-soccer-help]');
  if (soccerHelp) {
    event.preventDefault();
    $('soccer-help-dialog').showModal();
    return;
  }
  const button = event.target.closest('button[data-game]');
  if (!button) return;
  if (lineMovementTrigger || previousTrigger) {
    if (lineMovementTrigger) lineMovement.hidePopover();
    return;
  }
  if (saving) return;
  const game = board.games.find(item => item.id === button.dataset.game);
  if (!game || !player) return;
  saveError = '';
  saving = true;
  const previousPicks = game.picks;
  const nextSide = button.dataset.side === 'clear' ? null : button.dataset.side;
  game.picks = { ...(game.picks ?? {}) };
  if (nextSide === null) delete game.picks[player];
  else game.picks[player] = nextSide;
  render({ force: true });
  try {
    await readResponse(await fetch('/api/board', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player, id: game.id, day: game.day, home: game.home.id, away: game.away.id, line: game.homeLine,
        side: nextSide,
        market: game.league === 'ucl' ? game.outcomeMarket?.risks ?? null : undefined,
      }),
    }));
  } catch (err) {
    game.picks = previousPicks;
    saveError = err.message;
    if (err.status === 401 || err.status === 403) await checkIdentity();
  } finally {
    saving = false;
    render({ force: true });
    // Reconcile balances and other players' picks after the immediate local update.
    void (async () => {
      if (updating) await updating;
      await load();
    })();
  }
});

checkIdentity();
setInterval(() => { if (!saving) load(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !saving) load(); });
 + total
    : total < 0 ? 'dropped 

function balanceRecap(pairs, games, slateDay, today, name) {
  const label = relativeDayLabel(slateDay, today) || formatDay(slateDay);
  const slate = games.filter(game => game.day === slateDay);
  const started = slate.some(game => game.state === 'live' || game.state === 'final');
  const soFar = started && slate.some(game => game.state === 'live' || game.state === 'pre');
  const previousDay = shiftDay(slateDay, -1);
  return nightlyRecap(pairs, slateDay, name, label, soFar)
    || (started ? label + ' · No bets settled'
      : nightlyRecap(pairs, previousDay, name, relativeDayLabel(previousDay, today) || formatDay(previousDay)));
}

function renderBalanceSummary(slateDay) {
  const row = board.standings.find(item => item.name === player);
  if (!row) return;
  balanceSummary.hidden = false;
  const settled = $('statement-settled');
  $('statement-settled-amount').textContent = signedMoney(row.settled);
  settled.className = 'statement-value points ' + pointClass(row.settled);
  const live = $('statement-live');
  live.textContent = signedMoney(row.live);
  live.className = 'points ' + pointClass(row.live);
  live.parentElement.hidden = investView && !hasLiveMatchedBet(player);
  if (investView) {
    const pairs = board.pairs.filter(pair => pair.first === player || pair.second === player);
    const recap = live.parentElement.hidden ? balanceRecap(pairs, board.games, slateDay, board.today, player) : '';
    const recapLine = $('statement-recap');
    recapLine.hidden = !recap;
    $('statement-recap-text').textContent = recap;
    const stickySettled = $('sticky-settled');
    stickySettled.textContent = settled.textContent;
    stickySettled.className = 'points ' + pointClass(row.settled);
    const activeBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'live').length, 0);
    const upcomingBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'pre').length, 0);
    const activeLabel = activeBets + (activeBets === 1 ? ' active bet' : ' active bets');
    const upcomingLabel = upcomingBets + (upcomingBets === 1 ? ' upcoming bet' : ' upcoming bets');
    $('sticky-active-bets').textContent = upcomingBets > 0
      ? activeBets > 0 ? activeLabel + ' · ' + upcomingLabel : upcomingLabel
      : activeLabel;
    renderBalanceHistory();
  }
  if (!statementView) return;
  const trend = row.trend ?? [];
  $('statement-trend').hidden = !trend.length;
  if (!trend.length) return;
  $('statement-to').textContent = formatDay(trend.at(-1).day, shortDate);
  statementChart.setAttribute('aria-label', 'Settled balance by game date: '
    + trend.map(point => formatDay(point.day, shortDate) + ' ' + signedMoney(point.total)).join(', '));
  drawStatementChart();
}

if (investView && typeof IntersectionObserver === 'function') {
  stickyBalance.hidden = false;
  let stickyCanShow = true;

  const hideStickyBalance = () => {
    stickyBalance.classList.remove('is-visible');
    stickyBalance.inert = true;
  };

  const summaryObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      stickyCanShow = true;
      return;
    }
    const { bottom, height } = entry.boundingClientRect;
    const show = stickyCanShow && height > 0 && bottom <= 0;
    if (show) {
      stickyBalance.classList.add('is-visible');
      stickyBalance.inert = false;
    }
  });
  summaryObserver.observe(balanceSummary);

  const mastheadObserver = new IntersectionObserver(([entry]) => {
    const mastheadAboveViewport = entry.boundingClientRect.bottom <= 0;
    if (entry.isIntersecting) {
      stickyCanShow = false;
      hideStickyBalance();
    } else if (mastheadAboveViewport) {
      stickyCanShow = true;
    }
  });
  const masthead = document.querySelector('.masthead');
  if (masthead) mastheadObserver.observe(masthead);
}

if (statementView && typeof ResizeObserver === 'function') {
  new ResizeObserver(drawStatementChart).observe($('statement-trend'));
}

function render({ force = false } = {}) {
  refreshStatus();
  if (!board) return;
  const slateDay = currentSlateDay();
  const signature = JSON.stringify([board.week, board.today, board.history, board.games, board.pairs, board.groupStats, board.offshoreNotes,
    statementView || investView ? board.standings : null, slateDay, saving]);
  if (!force && signature === lastRender) return;
  lastRender = signature;

  const focused = document.activeElement;
  const focusedButton = focused.dataset.game && focused.dataset.side
    ? [...$('games').querySelectorAll('button[data-game]')].find(button => button === focused) : null;
  const focusedPair = focused.closest('.balance-item')?.dataset.pair;
  $('balances').ariaBusy = 'false';
  $('games').ariaBusy = 'false';

  const activePlayers = playersWithBets(board.pairs);
  renderBalances(activePlayers);
  renderGames(slateDay);
  renderSettlements();
  renderOffshoreNotes();
  renderGroupStats();
  if (statementView || investView) renderBalanceSummary(slateDay);
  const rankedStandings = board.standings.filter(row => activePlayers.has(row.name))
    .sort((a, b) => b.settled - a.settled || a.name.localeCompare(b.name));
  $('ranks').innerHTML = rankedStandings.length
    ? '<table class="rank-table"><thead><tr><th scope="col">Player</th>'
    + '<th scope="col" aria-sort="descending">Owed net</th>'
    + '<th scope="col">' + projectedBalanceLabel + '</th></tr></thead><tbody>' + rankedStandings.map(row => '<tr><th scope="row">'
    + text(row.name) + '</th><td class="points ' + pointClass(row.settled) + '">' + signedMoney(row.settled)
    + '</td><td class="points ' + pointClass(row.live) + '"'
    + (investView && !hasLiveMatchedBet(row.name) ? ' aria-label="No active matched bet"' : '') + '>'
    + (investView && !hasLiveMatchedBet(row.name) ? '' : signedMoney(row.live)) + '</td></tr>').join('')
    + '</tbody></table>'
    : '<p class="empty">Players will appear after their first matched bet.</p>';
  boardContent.removeAttribute('data-loading');
  if (focusedButton) {
    const { game, side } = focusedButton.dataset;
    $('games').querySelector('[data-game="' + game + '"][data-side="' + side + '"]')?.focus({ preventScroll: true });
  }
  if (focusedPair) {
    const row = $('balances').querySelector('[data-pair="' + focusedPair + '"]');
    row?.querySelector(':scope > summary')?.focus({ preventScroll: true });
  }
}

async function readResponse(response) {
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.error || 'The board is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return body;
}

async function load() {
  if (!player) return;
  if (updating) return updating;
  updating = (async () => {
    try {
      const refreshHistory = historyPanel.open && !historyPlayerInput.disabled;
      const openHistoryRequest = historyRequest;
      const url = statementView ? '/api/board?view=statement'
        : refreshHistory ? '/api/board?view=history' : '/api/board';
      const next = await readResponse(await fetch(url, { cache: 'no-store' }));
      next.games.push(...(next.totals ?? []));
      if (board && board.season !== 'archived' && next.season === 'archived') {
        location.reload();
        return;
      }
      board = next;
      updateSeason(next,player);
      loadError = '';
      render();
      if (next.transactions && historyPanel.open && openHistoryRequest === historyRequest) {
        bettingHistory = next;
        renderBettingHistory(next, historyPlayerInput.value);
      }
      scrollToReminderGame();
    } catch (err) {
      if (err.status === 401) {
        await checkIdentity();
        return;
      }
      loadError = err.message;
      refreshStatus();
      if (!board) {
        $('balances').ariaBusy = 'false';
        $('games').ariaBusy = 'false';
        $('balances').innerHTML = '<p class="empty">Waiting for the shared balances. Retrying shortly…</p>';
        $('games').innerHTML = '<p class="empty">Waiting for the matchup board…</p>';
      }
    }
  })();
  try { await updating; } finally { updating = undefined; }
}

function scrollToReminderGame() {
  const match = /^#pick-((?:nfl|ncaaf|ncaam|nba|ucl)(?::|%3A)\d+)$/i.exec(location.hash);
  if (!match || !player || !board) return;
  const gameId = decodeURIComponent(match[1]);
  const game = board.games.find(item => item.id === gameId);
  if (game) {
    activeDay = localGameDay(game);
    renderGames();
  }
  const target = $('pick-' + gameId) ?? $('matchups-heading');
  history.replaceState(history.state, '', location.pathname + location.search);
  const offset = stickyBalance.offsetHeight;
  window.scrollBy(0, target.getBoundingClientRect().top - offset - 12);
}

window.addEventListener('hashchange', scrollToReminderGame);

async function showBoard(name, showGuide = false) {
  if (playerDialog.open) playerDialog.close();
  player = name;
  $('player-name').textContent = name;
  $('identity').title = 'Playing as ' + name;
  $('identity').hidden = false;
  setAlertsAvailable(true);
  $('identity-status').hidden = true;
  boardContent.hidden = false;
  $('board-footer').hidden = false;
  render({ force: true });
  load();
  if (showGuide) openGuide();
}

async function checkIdentity() {
  const retry = $('retry-identity');
  retry.hidden = true;
  $('identity-message').textContent = 'Checking this browser…';
  try {
    const identity = await readResponse(await fetch('/api/player', { cache: 'no-store' }));
    if (identity.player) {
      await showBoard(identity.player);
      return;
    }
    player = undefined;
    $('identity').hidden = true;
    setAlertsAvailable(false);
    $('identity-status').hidden = true;
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    nameInput.length = 1;
    for (const name of [...identity.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    pinModes = identity.pinModes ?? {};
    lockedPlayer = identity.lockedPlayer;
    nameInput.value = lockedPlayer ?? '';
    nameInput.disabled = Boolean(lockedPlayer);
    updatePlayerForm();
    if (!playerDialog.open) playerDialog.showModal();
    if (lockedPlayer) playerPin.focus();
  } catch (error) {
    player = undefined;
    $('identity').hidden = true;
    setAlertsAvailable(false);
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    if (playerDialog.open) playerDialog.close();
    $('identity-status').hidden = false;
    $('identity-message').textContent = error.message;
    retry.hidden = false;
  }
}

playerDialog.addEventListener('cancel', event => {
  if (!switchingPlayer) event.preventDefault();
});
playerDialog.addEventListener('close', () => {
  if (switchingPlayer) {
    switchingPlayer = false;
    lockedPlayer = player;
    nameInput.disabled = true;
    updatePlayerForm();
  }
});
$('cancel-player-switch').addEventListener('click', () => playerDialog.close());
$('retry-identity').addEventListener('click', checkIdentity);
function updatePlayerForm() {
  const name = nameInput.value;
  const mode = pinModes[name];
  const create = mode === 'create';
  $('choose-title').textContent = switchingPlayer ? 'Switch player' : lockedPlayer ? (create ? 'Set up your PIN' : 'Enter your PIN') : 'Who’s picking?';
  $('choose-description').textContent = switchingPlayer
    ? 'Choose the player for this browser. Their PIN is required to switch.'
    : 'Choose your own name. This browser will remember you for future visits.';
  $('cancel-player-switch').hidden = !switchingPlayer;
  $('player-pin-fields').hidden = !mode;
  $('player-pin-repeat-fields').hidden = !create;
  $('player-pin-help').textContent = create
    ? 'Create a four-digit PIN so only you can pick under your name. Fripp remembers you here, so you’ll only need the PIN in a new browser or on a new device.'
    : 'Enter the four-digit PIN you created. If you need help, contact Brad.';
  playerPin.autocomplete = create ? 'new-password' : 'current-password';
  playerPin.disabled = !mode;
  playerPin.required = Boolean(mode);
  repeatPin.disabled = !create;
  repeatPin.required = create;
  playerPin.value = '';
  repeatPin.value = '';
  confirmPlayer.disabled = !name;
  confirmPlayer.textContent = create ? 'Save PIN' : name ? 'Continue as ' + name : 'Continue';
  $('player-error').hidden = true;
}

nameInput.addEventListener('change', updatePlayerForm);

$('player-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (confirmPlayer.disabled) return;
  const name = nameInput.value;
  const mode = pinModes[name];
  const errorMessage = $('player-error');
  if (mode === 'create' && playerPin.value !== repeatPin.value) {
    errorMessage.textContent = 'Those PINs don’t match. Try again.';
    errorMessage.hidden = false;
    repeatPin.focus();
    return;
  }
  nameInput.disabled = true;
  confirmPlayer.disabled = true;
  errorMessage.hidden = true;
  try {
    const response = await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, ...(mode && { pin: playerPin.value, pinMode: mode }), ...(switchingPlayer && { switching: true }) }),
    });
    if (response.status === 409 && mode) {
      const conflict = await response.clone().json().catch(() => null);
      if (conflict?.pinMode && conflict.pinMode !== mode) {
        pinModes[name] = conflict.pinMode;
        updatePlayerForm();
      }
    }
    const identity = await readResponse(response);
    playerPin.value = '';
    repeatPin.value = '';
    const wasSwitching = switchingPlayer;
    switchingPlayer = false;
    await showBoard(identity.player, !wasSwitching && !lockedPlayer && mode !== 'enter');
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    nameInput.disabled = Boolean(lockedPlayer);
    confirmPlayer.disabled = !nameInput.value;
  }
});

const guideLink = $('guide-link');
const guideDialog = $('guide-dialog');
let guideRequest;
guideLink.addEventListener('click', event => {
  if (typeof guideDialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openGuide();
});

function openGuide() {
  if (typeof guideDialog.showModal !== 'function' || guideDialog.open) return;
  guideDialog.showModal();
  if (guideRequest) return;
  const status = $('guide-status');
  const fallback = $('guide-fallback');
  status.textContent = 'Loading guide…';
  fallback.hidden = true;
  guideRequest = fetch(guideLink.href).then(async response => {
    if (!response.ok) throw new Error('Guide unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const sections = page.querySelectorAll('main.how-to-play > section');
    if (!sections.length) throw new Error('Guide sections unavailable');
    sections.forEach(section => section.classList.remove('board-panel'));
    $('guide-content').replaceChildren(...sections);
  }).catch(() => {
    status.textContent = 'Could not load the guide.';
    fallback.hidden = false;
    guideRequest = undefined;
  });
}

for (const label of document.querySelectorAll('[data-projected-balance-label]')) {
  label.textContent = projectedBalanceLabel;
}
for (const button of document.querySelectorAll('.panel-info[aria-controls]')) {
  const dialog = $(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => dialog.showModal());
}

for (const dialog of document.querySelectorAll('.guide-dialog:not(#settle-poll)')) {
  const isOnBackdrop = event => {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  let startedOnBackdrop = false;
  dialog.addEventListener('pointerdown', event => {
    startedOnBackdrop = isOnBackdrop(event);
  });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && isOnBackdrop(event)) dialog.close();
    startedOnBackdrop = false;
  });
}

let historyRequest;
let bettingHistory;
historyPlayerInput.addEventListener('change', () => {
  if (bettingHistory) renderBettingHistory(bettingHistory, historyPlayerInput.value);
});

historyPanel.addEventListener('toggle', async () => {
  historyRequest?.abort();
  historyPlayerInput.disabled = true;
  historyChart.hidden = true;
  if (!historyPanel.open) return;
  historyPlayerInput.replaceChildren(new Option('You (' + player + ')', player));
  const request = new AbortController();
  historyRequest = request;
  historyList.innerHTML = '<p class="empty" role="status">Loading betting history…</p>';
  try {
    const history = await readResponse(await fetch('/api/board?view=history', {
      cache: 'no-store', signal: request.signal,
    }));
    if (request.signal.aborted || !historyPanel.open) return;
    bettingHistory = history;
    const names = playersWithBets(history.pairs);
    names.delete(player);
    for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
      historyPlayerInput.add(new Option(name, name));
    }
    historyPlayerInput.disabled = false;
    renderBettingHistory(history, player);
  } catch {
    if (request.signal.aborted || !historyPanel.open) return;
    historyList.innerHTML = '<p class="empty" role="status">Could not load betting history. Close and reopen this section to retry.</p>';
  }
});

dayInput.addEventListener('change', () => {
  if (!board) return;
  const slateDay = currentSlateDay();
  activeDay = dayInput.value === slateDay ? undefined : dayInput.value;
  renderGames(slateDay);
});

function updateLineMovement(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!lineDetailsLabel(game)) return;

  const pick = game.picks?.[player];
  const side = pick ?? 'home';
  const sign = game.isTotal || side === 'home' ? 1 : -1;
  const formatLine = game.isTotal ? String : lineLabel;
  const lockedLine = sign * game.homeLine;
  const isLocked = Boolean(game.lockedAt);
  const market = isLocked ? game.marketHomeLine : game.homeLine;
  const marketLine = Number.isFinite(market) ? sign * market : null;
  const locked = formatLine(lockedLine);
  $('line-movement-title').textContent = game.isTotal ? (pick ? totalSide(pick) : 'Total points') : game[side].name;
  const opening = $('line-movement-opening');
  const hasOpening = Number.isFinite(game.openingHomeLine);
  opening.hidden = isLocked && !hasOpening;
  $('line-movement-opening-label').hidden = opening.hidden;
  opening.textContent = hasOpening ? formatLine(sign * game.openingHomeLine) : 'Unavailable';
  const lockedValue = $('line-movement-locked');
  lockedValue.hidden = lockedValue.previousElementSibling.hidden = !isLocked;
  lockedValue.textContent = locked;
  $('line-movement-current').textContent = marketLine === null ? 'Unavailable' : formatLine(marketLine);
  const indicator = $('line-movement-indicator');
  indicator.hidden = !pick || marketLine === null || lockedLine === marketLine;
  if (!indicator.hidden) {
    const better = game.isTotal && side === 'home' ? lockedLine < marketLine : lockedLine > marketLine;
    indicator.textContent = better ? '😎' : '😬';
    indicator.setAttribute('aria-label', better ? 'Better than the current market for your pick'
      : 'Worse than the current market for your pick');
  }
  $('line-movement-note').hidden = !pick;
  $('line-movement-note-text').textContent = pick ? 'Your pick still uses ' + locked + '.' : '';
  return true;
}

function positionPopover(popover, trigger, preferAbove = true) {
  const anchor = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const edge = 8;
  const gap = 6;
  if (anchor.bottom <= 0 || anchor.top >= viewportHeight) {
    popover.hidePopover();
    return;
  }
  const below = anchor.bottom + gap;
  const above = anchor.top - height - gap;
  const placeAbove = above >= edge && (preferAbove || below + height + edge > viewportHeight);
  const top = placeAbove ? above : below;
  popover.dataset.placement = placeAbove ? 'above' : 'below';
  popover.style.left = Math.max(edge, Math.min(anchor.left, viewportWidth - width - edge)) + 'px';
  popover.style.top = Math.max(edge, Math.min(top, viewportHeight - height - edge)) + 'px';
}

function positionLineMovement() {
  if (lineMovementTrigger) positionPopover(lineMovement, lineMovementTrigger);
}

lineMovement.addEventListener('beforetoggle', event => {
  if (event.newState === 'closed') {
    lineMovementTrigger?.setAttribute('aria-expanded', 'false');
    lineMovementTrigger = undefined;
  } else {
    lineMovement.removeAttribute('data-scroll-dismissed');
  }
});
const profileButton = $('identity');
const profilePopover = $('profile-popover');
profilePopover.addEventListener('beforetoggle', event => {
  profileButton.setAttribute('aria-expanded', String(event.newState === 'open'));
});
profileButton.addEventListener('click', event => {
  event.preventDefault();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.hidePopover();
  } else {
    profilePopover.removeAttribute('data-scroll-dismissed');
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

$('switch-player').addEventListener('click', async () => {
  profilePopover.hidePopover();
  const message = $('profile-error');
  message.hidden = true;
  try {
    const options = await readResponse(await fetch('/api/player?switch=1', { cache: 'no-store' }));
    if (!options.player || options.player !== player) throw new Error('Could not verify this player session. Reload and try again.');
    switchingPlayer = true;
    lockedPlayer = null;
    pinModes = options.pinModes ?? {};
    nameInput.length = 1;
    nameInput.options[0].textContent = 'Choose a player';
    for (const name of [...options.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    nameInput.value = '';
    nameInput.disabled = false;
    updatePlayerForm();
    playerDialog.showModal();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

window.addEventListener('resize', () => {
  positionLineMovement();
  if (profilePopover.matches(':popover-open')) positionPopover(profilePopover, profileButton, false);
});
window.addEventListener('scroll', () => {
  lineMovement.toggleAttribute('data-scroll-dismissed', true);
  if (lineMovementTrigger) lineMovement.hidePopover();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.setAttribute('data-scroll-dismissed', '');
    profilePopover.hidePopover();
  }

  if (!investView || !CSS.supports('selector(select:open::picker(select))')) return;
  const select = document.querySelector(':is(#game-day, #history-player, #player):open');
  if (!select || getComputedStyle(select).appearance !== 'base-select') return;

  select.setAttribute('data-scroll-dismissed', '');
  // Opening an auto popover dismisses the browser's select picker.
  const dismissPicker = document.createElement('div');
  dismissPicker.popover = 'auto';
  dismissPicker.hidden = true;
  document.body.append(dismissPicker);
  dismissPicker.showPopover();
  dismissPicker.remove();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => select.removeAttribute('data-scroll-dismissed'));
  });
}, { passive: true });

// Native outside dismissal can close the popover before the click handler runs.
let lineMovementAtPointerDown;
window.addEventListener('pointerdown', () => {
  lineMovementAtPointerDown = lineMovementTrigger;
}, { capture: true });

$('games').addEventListener('click', async event => {
  const previousTrigger = event.detail > 0 ? lineMovementAtPointerDown : undefined;
  lineMovementAtPointerDown = undefined;
  const details = event.target.closest('button[data-line-details]');
  if (details) {
    event.preventDefault();
    if (lineMovementTrigger === details || previousTrigger === details) {
      if (lineMovementTrigger) lineMovement.hidePopover();
    } else if (updateLineMovement(details.dataset.lineDetails)) {
      lineMovementTrigger?.setAttribute('aria-expanded', 'false');
      lineMovementTrigger = details;
      details.setAttribute('aria-expanded', 'true');
      if (!lineMovement.matches(':popover-open')) lineMovement.showPopover({ source: details });
      positionLineMovement();
    }
    return;
  }
  const soccerHelp = event.target.closest('button[data-soccer-help]');
  if (soccerHelp) {
    event.preventDefault();
    $('soccer-help-dialog').showModal();
    return;
  }
  const button = event.target.closest('button[data-game]');
  if (!button) return;
  if (lineMovementTrigger || previousTrigger) {
    if (lineMovementTrigger) lineMovement.hidePopover();
    return;
  }
  if (saving) return;
  const game = board.games.find(item => item.id === button.dataset.game);
  if (!game || !player) return;
  saveError = '';
  saving = true;
  const previousPicks = game.picks;
  const nextSide = button.dataset.side === 'clear' ? null : button.dataset.side;
  game.picks = { ...(game.picks ?? {}) };
  if (nextSide === null) delete game.picks[player];
  else game.picks[player] = nextSide;
  render({ force: true });
  try {
    await readResponse(await fetch('/api/board', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player, id: game.id, day: game.day, home: game.home.id, away: game.away.id, line: game.homeLine,
        side: nextSide,
        market: game.league === 'ucl' ? game.outcomeMarket?.risks ?? null : undefined,
      }),
    }));
  } catch (err) {
    game.picks = previousPicks;
    saveError = err.message;
    if (err.status === 401 || err.status === 403) await checkIdentity();
  } finally {
    saving = false;
    render({ force: true });
    // Reconcile balances and other players' picks after the immediate local update.
    void (async () => {
      if (updating) await updating;
      await load();
    })();
  }
});

checkIdentity();
setInterval(() => { if (!saving) load(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !saving) load(); });
 + Math.abs(total) : 'broke even';
  const period = label === 'Today' && (soFar || hasUnsettledBets) ? 'Today so far' : label;
  const lead = ['Today', 'Today so far', 'Yesterday'].includes(period)
    ? period + ' you went ' : period + ': you went ';
  return lead + record + ', ' + result + '.';
}

function balanceRecap(pairs, games, slateDay, today, name) {
  const label = relativeDayLabel(slateDay, today) || formatDay(slateDay);
  const slate = games.filter(game => game.day === slateDay);
  const started = slate.some(game => game.state === 'live' || game.state === 'final');
  const soFar = started && slate.some(game => game.state === 'live' || game.state === 'pre');
  const previousDay = shiftDay(slateDay, -1);
  return nightlyRecap(pairs, slateDay, name, label, soFar)
    || (started ? label + ' · No bets settled'
      : nightlyRecap(pairs, previousDay, name, relativeDayLabel(previousDay, today) || formatDay(previousDay)));
}

function renderBalanceSummary(slateDay) {
  const row = board.standings.find(item => item.name === player);
  if (!row) return;
  balanceSummary.hidden = false;
  const settled = $('statement-settled');
  $('statement-settled-amount').textContent = signedMoney(row.settled);
  settled.className = 'statement-value points ' + pointClass(row.settled);
  const live = $('statement-live');
  live.textContent = signedMoney(row.live);
  live.className = 'points ' + pointClass(row.live);
  live.parentElement.hidden = investView && !hasLiveMatchedBet(player);
  if (investView) {
    const pairs = board.pairs.filter(pair => pair.first === player || pair.second === player);
    const recap = live.parentElement.hidden ? balanceRecap(pairs, board.games, slateDay, board.today, player) : '';
    const recapLine = $('statement-recap');
    recapLine.hidden = !recap;
    $('statement-recap-text').textContent = recap;
    const stickySettled = $('sticky-settled');
    stickySettled.textContent = settled.textContent;
    stickySettled.className = 'points ' + pointClass(row.settled);
    const activeBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'live').length, 0);
    const upcomingBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'pre').length, 0);
    const activeLabel = activeBets + (activeBets === 1 ? ' active bet' : ' active bets');
    const upcomingLabel = upcomingBets + (upcomingBets === 1 ? ' upcoming bet' : ' upcoming bets');
    $('sticky-active-bets').textContent = upcomingBets > 0
      ? activeBets > 0 ? activeLabel + ' · ' + upcomingLabel : upcomingLabel
      : activeLabel;
    renderBalanceHistory();
  }
  if (!statementView) return;
  const trend = row.trend ?? [];
  $('statement-trend').hidden = !trend.length;
  if (!trend.length) return;
  $('statement-to').textContent = formatDay(trend.at(-1).day, shortDate);
  statementChart.setAttribute('aria-label', 'Settled balance by game date: '
    + trend.map(point => formatDay(point.day, shortDate) + ' ' + signedMoney(point.total)).join(', '));
  drawStatementChart();
}

if (investView && typeof IntersectionObserver === 'function') {
  stickyBalance.hidden = false;
  let stickyCanShow = true;

  const hideStickyBalance = () => {
    stickyBalance.classList.remove('is-visible');
    stickyBalance.inert = true;
  };

  const summaryObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      stickyCanShow = true;
      return;
    }
    const { bottom, height } = entry.boundingClientRect;
    const show = stickyCanShow && height > 0 && bottom <= 0;
    if (show) {
      stickyBalance.classList.add('is-visible');
      stickyBalance.inert = false;
    }
  });
  summaryObserver.observe(balanceSummary);

  const mastheadObserver = new IntersectionObserver(([entry]) => {
    const mastheadAboveViewport = entry.boundingClientRect.bottom <= 0;
    if (entry.isIntersecting) {
      stickyCanShow = false;
      hideStickyBalance();
    } else if (mastheadAboveViewport) {
      stickyCanShow = true;
    }
  });
  const masthead = document.querySelector('.masthead');
  if (masthead) mastheadObserver.observe(masthead);
}

if (statementView && typeof ResizeObserver === 'function') {
  new ResizeObserver(drawStatementChart).observe($('statement-trend'));
}

function render({ force = false } = {}) {
  refreshStatus();
  if (!board) return;
  const slateDay = currentSlateDay();
  const signature = JSON.stringify([board.week, board.today, board.history, board.games, board.pairs, board.groupStats, board.offshoreNotes,
    statementView || investView ? board.standings : null, slateDay, saving]);
  if (!force && signature === lastRender) return;
  lastRender = signature;

  const focused = document.activeElement;
  const focusedButton = focused.dataset.game && focused.dataset.side
    ? [...$('games').querySelectorAll('button[data-game]')].find(button => button === focused) : null;
  const focusedPair = focused.closest('.balance-item')?.dataset.pair;
  $('balances').ariaBusy = 'false';
  $('games').ariaBusy = 'false';

  const activePlayers = playersWithBets(board.pairs);
  renderBalances(activePlayers);
  renderGames(slateDay);
  renderSettlements();
  renderOffshoreNotes();
  renderGroupStats();
  if (statementView || investView) renderBalanceSummary(slateDay);
  const rankedStandings = board.standings.filter(row => activePlayers.has(row.name))
    .sort((a, b) => b.settled - a.settled || a.name.localeCompare(b.name));
  $('ranks').innerHTML = rankedStandings.length
    ? '<table class="rank-table"><thead><tr><th scope="col">Player</th>'
    + '<th scope="col" aria-sort="descending">Owed net</th>'
    + '<th scope="col">' + projectedBalanceLabel + '</th></tr></thead><tbody>' + rankedStandings.map(row => '<tr><th scope="row">'
    + text(row.name) + '</th><td class="points ' + pointClass(row.settled) + '">' + signedMoney(row.settled)
    + '</td><td class="points ' + pointClass(row.live) + '"'
    + (investView && !hasLiveMatchedBet(row.name) ? ' aria-label="No active matched bet"' : '') + '>'
    + (investView && !hasLiveMatchedBet(row.name) ? '' : signedMoney(row.live)) + '</td></tr>').join('')
    + '</tbody></table>'
    : '<p class="empty">Players will appear after their first matched bet.</p>';
  boardContent.removeAttribute('data-loading');
  if (focusedButton) {
    const { game, side } = focusedButton.dataset;
    $('games').querySelector('[data-game="' + game + '"][data-side="' + side + '"]')?.focus({ preventScroll: true });
  }
  if (focusedPair) {
    const row = $('balances').querySelector('[data-pair="' + focusedPair + '"]');
    row?.querySelector(':scope > summary')?.focus({ preventScroll: true });
  }
}

async function readResponse(response) {
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.error || 'The board is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return body;
}

async function load() {
  if (!player) return;
  if (updating) return updating;
  updating = (async () => {
    try {
      const refreshHistory = historyPanel.open && !historyPlayerInput.disabled;
      const openHistoryRequest = historyRequest;
      const url = statementView ? '/api/board?view=statement'
        : refreshHistory ? '/api/board?view=history' : '/api/board';
      const next = await readResponse(await fetch(url, { cache: 'no-store' }));
      next.games.push(...(next.totals ?? []));
      if (board && board.season !== 'archived' && next.season === 'archived') {
        location.reload();
        return;
      }
      board = next;
      updateSeason(next,player);
      loadError = '';
      render();
      if (next.transactions && historyPanel.open && openHistoryRequest === historyRequest) {
        bettingHistory = next;
        renderBettingHistory(next, historyPlayerInput.value);
      }
      scrollToReminderGame();
    } catch (err) {
      if (err.status === 401) {
        await checkIdentity();
        return;
      }
      loadError = err.message;
      refreshStatus();
      if (!board) {
        $('balances').ariaBusy = 'false';
        $('games').ariaBusy = 'false';
        $('balances').innerHTML = '<p class="empty">Waiting for the shared balances. Retrying shortly…</p>';
        $('games').innerHTML = '<p class="empty">Waiting for the matchup board…</p>';
      }
    }
  })();
  try { await updating; } finally { updating = undefined; }
}

function scrollToReminderGame() {
  const match = /^#pick-((?:nfl|ncaaf|ncaam|nba|ucl)(?::|%3A)\d+)$/i.exec(location.hash);
  if (!match || !player || !board) return;
  const gameId = decodeURIComponent(match[1]);
  const game = board.games.find(item => item.id === gameId);
  if (game) {
    activeDay = localGameDay(game);
    renderGames();
  }
  const target = $('pick-' + gameId) ?? $('matchups-heading');
  history.replaceState(history.state, '', location.pathname + location.search);
  const offset = stickyBalance.offsetHeight;
  window.scrollBy(0, target.getBoundingClientRect().top - offset - 12);
}

window.addEventListener('hashchange', scrollToReminderGame);

async function showBoard(name, showGuide = false) {
  if (playerDialog.open) playerDialog.close();
  player = name;
  $('player-name').textContent = name;
  $('identity').title = 'Playing as ' + name;
  $('identity').hidden = false;
  setAlertsAvailable(true);
  $('identity-status').hidden = true;
  boardContent.hidden = false;
  $('board-footer').hidden = false;
  render({ force: true });
  load();
  if (showGuide) openGuide();
}

async function checkIdentity() {
  const retry = $('retry-identity');
  retry.hidden = true;
  $('identity-message').textContent = 'Checking this browser…';
  try {
    const identity = await readResponse(await fetch('/api/player', { cache: 'no-store' }));
    if (identity.player) {
      await showBoard(identity.player);
      return;
    }
    player = undefined;
    $('identity').hidden = true;
    setAlertsAvailable(false);
    $('identity-status').hidden = true;
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    nameInput.length = 1;
    for (const name of [...identity.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    pinModes = identity.pinModes ?? {};
    lockedPlayer = identity.lockedPlayer;
    nameInput.value = lockedPlayer ?? '';
    nameInput.disabled = Boolean(lockedPlayer);
    updatePlayerForm();
    if (!playerDialog.open) playerDialog.showModal();
    if (lockedPlayer) playerPin.focus();
  } catch (error) {
    player = undefined;
    $('identity').hidden = true;
    setAlertsAvailable(false);
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    if (playerDialog.open) playerDialog.close();
    $('identity-status').hidden = false;
    $('identity-message').textContent = error.message;
    retry.hidden = false;
  }
}

playerDialog.addEventListener('cancel', event => {
  if (!switchingPlayer) event.preventDefault();
});
playerDialog.addEventListener('close', () => {
  if (switchingPlayer) {
    switchingPlayer = false;
    lockedPlayer = player;
    nameInput.disabled = true;
    updatePlayerForm();
  }
});
$('cancel-player-switch').addEventListener('click', () => playerDialog.close());
$('retry-identity').addEventListener('click', checkIdentity);
function updatePlayerForm() {
  const name = nameInput.value;
  const mode = pinModes[name];
  const create = mode === 'create';
  $('choose-title').textContent = switchingPlayer ? 'Switch player' : lockedPlayer ? (create ? 'Set up your PIN' : 'Enter your PIN') : 'Who’s picking?';
  $('choose-description').textContent = switchingPlayer
    ? 'Choose the player for this browser. Their PIN is required to switch.'
    : 'Choose your own name. This browser will remember you for future visits.';
  $('cancel-player-switch').hidden = !switchingPlayer;
  $('player-pin-fields').hidden = !mode;
  $('player-pin-repeat-fields').hidden = !create;
  $('player-pin-help').textContent = create
    ? 'Create a four-digit PIN so only you can pick under your name. Fripp remembers you here, so you’ll only need the PIN in a new browser or on a new device.'
    : 'Enter the four-digit PIN you created. If you need help, contact Brad.';
  playerPin.autocomplete = create ? 'new-password' : 'current-password';
  playerPin.disabled = !mode;
  playerPin.required = Boolean(mode);
  repeatPin.disabled = !create;
  repeatPin.required = create;
  playerPin.value = '';
  repeatPin.value = '';
  confirmPlayer.disabled = !name;
  confirmPlayer.textContent = create ? 'Save PIN' : name ? 'Continue as ' + name : 'Continue';
  $('player-error').hidden = true;
}

nameInput.addEventListener('change', updatePlayerForm);

$('player-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (confirmPlayer.disabled) return;
  const name = nameInput.value;
  const mode = pinModes[name];
  const errorMessage = $('player-error');
  if (mode === 'create' && playerPin.value !== repeatPin.value) {
    errorMessage.textContent = 'Those PINs don’t match. Try again.';
    errorMessage.hidden = false;
    repeatPin.focus();
    return;
  }
  nameInput.disabled = true;
  confirmPlayer.disabled = true;
  errorMessage.hidden = true;
  try {
    const response = await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, ...(mode && { pin: playerPin.value, pinMode: mode }), ...(switchingPlayer && { switching: true }) }),
    });
    if (response.status === 409 && mode) {
      const conflict = await response.clone().json().catch(() => null);
      if (conflict?.pinMode && conflict.pinMode !== mode) {
        pinModes[name] = conflict.pinMode;
        updatePlayerForm();
      }
    }
    const identity = await readResponse(response);
    playerPin.value = '';
    repeatPin.value = '';
    const wasSwitching = switchingPlayer;
    switchingPlayer = false;
    await showBoard(identity.player, !wasSwitching && !lockedPlayer && mode !== 'enter');
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    nameInput.disabled = Boolean(lockedPlayer);
    confirmPlayer.disabled = !nameInput.value;
  }
});

const guideLink = $('guide-link');
const guideDialog = $('guide-dialog');
let guideRequest;
guideLink.addEventListener('click', event => {
  if (typeof guideDialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openGuide();
});

function openGuide() {
  if (typeof guideDialog.showModal !== 'function' || guideDialog.open) return;
  guideDialog.showModal();
  if (guideRequest) return;
  const status = $('guide-status');
  const fallback = $('guide-fallback');
  status.textContent = 'Loading guide…';
  fallback.hidden = true;
  guideRequest = fetch(guideLink.href).then(async response => {
    if (!response.ok) throw new Error('Guide unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const sections = page.querySelectorAll('main.how-to-play > section');
    if (!sections.length) throw new Error('Guide sections unavailable');
    sections.forEach(section => section.classList.remove('board-panel'));
    $('guide-content').replaceChildren(...sections);
  }).catch(() => {
    status.textContent = 'Could not load the guide.';
    fallback.hidden = false;
    guideRequest = undefined;
  });
}

for (const label of document.querySelectorAll('[data-projected-balance-label]')) {
  label.textContent = projectedBalanceLabel;
}
for (const button of document.querySelectorAll('.panel-info[aria-controls]')) {
  const dialog = $(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => dialog.showModal());
}

for (const dialog of document.querySelectorAll('.guide-dialog:not(#settle-poll)')) {
  const isOnBackdrop = event => {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  let startedOnBackdrop = false;
  dialog.addEventListener('pointerdown', event => {
    startedOnBackdrop = isOnBackdrop(event);
  });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && isOnBackdrop(event)) dialog.close();
    startedOnBackdrop = false;
  });
}

let historyRequest;
let bettingHistory;
historyPlayerInput.addEventListener('change', () => {
  if (bettingHistory) renderBettingHistory(bettingHistory, historyPlayerInput.value);
});

historyPanel.addEventListener('toggle', async () => {
  historyRequest?.abort();
  historyPlayerInput.disabled = true;
  historyChart.hidden = true;
  if (!historyPanel.open) return;
  historyPlayerInput.replaceChildren(new Option('You (' + player + ')', player));
  const request = new AbortController();
  historyRequest = request;
  historyList.innerHTML = '<p class="empty" role="status">Loading betting history…</p>';
  try {
    const history = await readResponse(await fetch('/api/board?view=history', {
      cache: 'no-store', signal: request.signal,
    }));
    if (request.signal.aborted || !historyPanel.open) return;
    bettingHistory = history;
    const names = playersWithBets(history.pairs);
    names.delete(player);
    for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
      historyPlayerInput.add(new Option(name, name));
    }
    historyPlayerInput.disabled = false;
    renderBettingHistory(history, player);
  } catch {
    if (request.signal.aborted || !historyPanel.open) return;
    historyList.innerHTML = '<p class="empty" role="status">Could not load betting history. Close and reopen this section to retry.</p>';
  }
});

dayInput.addEventListener('change', () => {
  if (!board) return;
  const slateDay = currentSlateDay();
  activeDay = dayInput.value === slateDay ? undefined : dayInput.value;
  renderGames(slateDay);
});

function updateLineMovement(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!lineDetailsLabel(game)) return;

  const pick = game.picks?.[player];
  const side = pick ?? 'home';
  const sign = game.isTotal || side === 'home' ? 1 : -1;
  const formatLine = game.isTotal ? String : lineLabel;
  const lockedLine = sign * game.homeLine;
  const isLocked = Boolean(game.lockedAt);
  const market = isLocked ? game.marketHomeLine : game.homeLine;
  const marketLine = Number.isFinite(market) ? sign * market : null;
  const locked = formatLine(lockedLine);
  $('line-movement-title').textContent = game.isTotal ? (pick ? totalSide(pick) : 'Total points') : game[side].name;
  const opening = $('line-movement-opening');
  const hasOpening = Number.isFinite(game.openingHomeLine);
  opening.hidden = isLocked && !hasOpening;
  $('line-movement-opening-label').hidden = opening.hidden;
  opening.textContent = hasOpening ? formatLine(sign * game.openingHomeLine) : 'Unavailable';
  const lockedValue = $('line-movement-locked');
  lockedValue.hidden = lockedValue.previousElementSibling.hidden = !isLocked;
  lockedValue.textContent = locked;
  $('line-movement-current').textContent = marketLine === null ? 'Unavailable' : formatLine(marketLine);
  const indicator = $('line-movement-indicator');
  indicator.hidden = !pick || marketLine === null || lockedLine === marketLine;
  if (!indicator.hidden) {
    const better = game.isTotal && side === 'home' ? lockedLine < marketLine : lockedLine > marketLine;
    indicator.textContent = better ? '😎' : '😬';
    indicator.setAttribute('aria-label', better ? 'Better than the current market for your pick'
      : 'Worse than the current market for your pick');
  }
  $('line-movement-note').hidden = !pick;
  $('line-movement-note-text').textContent = pick ? 'Your pick still uses ' + locked + '.' : '';
  return true;
}

function positionPopover(popover, trigger, preferAbove = true) {
  const anchor = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const edge = 8;
  const gap = 6;
  if (anchor.bottom <= 0 || anchor.top >= viewportHeight) {
    popover.hidePopover();
    return;
  }
  const below = anchor.bottom + gap;
  const above = anchor.top - height - gap;
  const placeAbove = above >= edge && (preferAbove || below + height + edge > viewportHeight);
  const top = placeAbove ? above : below;
  popover.dataset.placement = placeAbove ? 'above' : 'below';
  popover.style.left = Math.max(edge, Math.min(anchor.left, viewportWidth - width - edge)) + 'px';
  popover.style.top = Math.max(edge, Math.min(top, viewportHeight - height - edge)) + 'px';
}

function positionLineMovement() {
  if (lineMovementTrigger) positionPopover(lineMovement, lineMovementTrigger);
}

lineMovement.addEventListener('beforetoggle', event => {
  if (event.newState === 'closed') {
    lineMovementTrigger?.setAttribute('aria-expanded', 'false');
    lineMovementTrigger = undefined;
  } else {
    lineMovement.removeAttribute('data-scroll-dismissed');
  }
});
const profileButton = $('identity');
const profilePopover = $('profile-popover');
profilePopover.addEventListener('beforetoggle', event => {
  profileButton.setAttribute('aria-expanded', String(event.newState === 'open'));
});
profileButton.addEventListener('click', event => {
  event.preventDefault();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.hidePopover();
  } else {
    profilePopover.removeAttribute('data-scroll-dismissed');
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

$('switch-player').addEventListener('click', async () => {
  profilePopover.hidePopover();
  const message = $('profile-error');
  message.hidden = true;
  try {
    const options = await readResponse(await fetch('/api/player?switch=1', { cache: 'no-store' }));
    if (!options.player || options.player !== player) throw new Error('Could not verify this player session. Reload and try again.');
    switchingPlayer = true;
    lockedPlayer = null;
    pinModes = options.pinModes ?? {};
    nameInput.length = 1;
    nameInput.options[0].textContent = 'Choose a player';
    for (const name of [...options.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    nameInput.value = '';
    nameInput.disabled = false;
    updatePlayerForm();
    playerDialog.showModal();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

window.addEventListener('resize', () => {
  positionLineMovement();
  if (profilePopover.matches(':popover-open')) positionPopover(profilePopover, profileButton, false);
});
window.addEventListener('scroll', () => {
  lineMovement.toggleAttribute('data-scroll-dismissed', true);
  if (lineMovementTrigger) lineMovement.hidePopover();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.setAttribute('data-scroll-dismissed', '');
    profilePopover.hidePopover();
  }

  if (!investView || !CSS.supports('selector(select:open::picker(select))')) return;
  const select = document.querySelector(':is(#game-day, #history-player, #player):open');
  if (!select || getComputedStyle(select).appearance !== 'base-select') return;

  select.setAttribute('data-scroll-dismissed', '');
  // Opening an auto popover dismisses the browser's select picker.
  const dismissPicker = document.createElement('div');
  dismissPicker.popover = 'auto';
  dismissPicker.hidden = true;
  document.body.append(dismissPicker);
  dismissPicker.showPopover();
  dismissPicker.remove();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => select.removeAttribute('data-scroll-dismissed'));
  });
}, { passive: true });

// Native outside dismissal can close the popover before the click handler runs.
let lineMovementAtPointerDown;
window.addEventListener('pointerdown', () => {
  lineMovementAtPointerDown = lineMovementTrigger;
}, { capture: true });

$('games').addEventListener('click', async event => {
  const previousTrigger = event.detail > 0 ? lineMovementAtPointerDown : undefined;
  lineMovementAtPointerDown = undefined;
  const details = event.target.closest('button[data-line-details]');
  if (details) {
    event.preventDefault();
    if (lineMovementTrigger === details || previousTrigger === details) {
      if (lineMovementTrigger) lineMovement.hidePopover();
    } else if (updateLineMovement(details.dataset.lineDetails)) {
      lineMovementTrigger?.setAttribute('aria-expanded', 'false');
      lineMovementTrigger = details;
      details.setAttribute('aria-expanded', 'true');
      if (!lineMovement.matches(':popover-open')) lineMovement.showPopover({ source: details });
      positionLineMovement();
    }
    return;
  }
  const soccerHelp = event.target.closest('button[data-soccer-help]');
  if (soccerHelp) {
    event.preventDefault();
    $('soccer-help-dialog').showModal();
    return;
  }
  const button = event.target.closest('button[data-game]');
  if (!button) return;
  if (lineMovementTrigger || previousTrigger) {
    if (lineMovementTrigger) lineMovement.hidePopover();
    return;
  }
  if (saving) return;
  const game = board.games.find(item => item.id === button.dataset.game);
  if (!game || !player) return;
  saveError = '';
  saving = true;
  const previousPicks = game.picks;
  const nextSide = button.dataset.side === 'clear' ? null : button.dataset.side;
  game.picks = { ...(game.picks ?? {}) };
  if (nextSide === null) delete game.picks[player];
  else game.picks[player] = nextSide;
  render({ force: true });
  try {
    await readResponse(await fetch('/api/board', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player, id: game.id, day: game.day, home: game.home.id, away: game.away.id, line: game.homeLine,
        side: nextSide,
        market: game.league === 'ucl' ? game.outcomeMarket?.risks ?? null : undefined,
      }),
    }));
  } catch (err) {
    game.picks = previousPicks;
    saveError = err.message;
    if (err.status === 401 || err.status === 403) await checkIdentity();
  } finally {
    saving = false;
    render({ force: true });
    // Reconcile balances and other players' picks after the immediate local update.
    void (async () => {
      if (updating) await updating;
      await load();
    })();
  }
});

checkIdentity();
setInterval(() => { if (!saving) load(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !saving) load(); });
