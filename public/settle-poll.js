const byId = id => document.getElementById(id);
const dialog = byId('settle-poll');
const title = byId('settle-poll-title');
const date = byId('season-date');
const copy = byId('season-copy');
const status = byId('season-status');
const close = byId('season-close');
const link = byId('settle-poll-link');
const banner = byId('season-banner');
const endpoint = '/api/settle-poll?season=2027';
const titles = {announce:'Settle Up Day', month:'One month to settle up', week:'One week to settle up', settlement:'Settle Up Day'};
const money = value => (value < 0 ? '−' : value > 0 ? '+' : '') + '$' + Math.abs(value).toLocaleString('en-US');
const color = value => value < 0 ? 'negative' : value > 0 ? 'positive' : '';
let current, checked, acknowledging, busy = false;
function add(parent, tag, value, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  parent.append(node);
  return node;
}
async function request(body, archive = false) {
  const response = await fetch(endpoint + (archive ? '&archive=1' : ''), {
    cache:'no-store', ...(body && {method:'PUT', headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Please try again.');
  return data;
}
function showNotice(info) {
  const {stage,player} = info;
  title.textContent = titles[stage];
  date.hidden = false;
  copy.replaceChildren();
  status.textContent = '';
  acknowledging = stage !== 'settlement' && !info.seen ? {action:'ack', stage, player} : null;
  close.textContent = acknowledging ? 'Got it' : 'Close';
  if (stage === 'announce') {
    add(copy,'p','We’re letting it ride until the Monday after Selection Sunday.');
    add(copy,'p','That gets us through football season and the college basketball conference tournaments, just in time for March Madness.');
    add(copy,'p','We’ll settle up, archive the season and start fresh at $0.');
    add(copy,'p','Until then, plenty of time to dig yourself out of a hole.');
  } else {
    const balance = current.balance;
    const panel = add(copy,'div','', 'season-balance');
    add(panel,'small',stage === 'settlement' && !info.pending ? 'Your final balance' : 'Your current balance');
    add(panel,'div',money(balance),'season-amount ' + color(balance));
    if (stage === 'settlement') {
      add(copy,'p',info.pending ? 'We’re waiting for the last matched bets to settle. Hold off on payments until the results are final.' :
        'Picks are paused. Balances stay here until everyone has been paid and Brad starts the next season.');
      if (info.version) addReset(info);
    } else {
      const lines = stage === 'month'
        ? ['You’ve got one month left to turn things around.', 'All that work to break even.', 'Plenty of time to give it all back.']
        : ['Seven days left to turn things around.', 'One week left to break the tie.', 'Seven days left. Protect that lead.'];
      add(copy,'p',lines[Math.sign(balance)+1]);
      add(copy,'p','Games starting through March 14 Eastern count. We’ll settle up here on Monday, March 15.');
    }
  }
  dialog.showModal();
  dialog.querySelector('.guide-content').scrollTop = 0;
}
function addReset(info) {
  const details = add(copy,'details','');
  add(details,'summary','Archive and start a new season');
  add(details,'p','This preserves the final standings and history, resets all balances to $0 and reopens picks for everyone.');
  const label = add(details,'label',' Everyone has paid and all winners have received their money.');
  const paid = document.createElement('input');
  paid.type = 'checkbox';
  label.prepend(paid);
  const field = add(details,'label','Type RESET to confirm');
  const input = add(field,'input','');
  input.type = 'text';
  input.autocomplete = 'off';
  const button = add(details,'button','Archive and reset','primary');
  button.disabled = true;
  details.oninput = () => {button.disabled = busy || !paid.checked || input.value !== 'RESET';};
  button.onclick = async () => {
    if (busy || !paid.checked || input.value !== 'RESET') return;
    busy = button.disabled = close.disabled = true;
    try {
      await request({player:info.player,action:'reset',paid:true,confirmation:input.value,version:info.version});
      location.reload();
    } catch (error) {
      status.textContent = error.message;
      busy = close.disabled = false;
      details.oninput();
    }
  };
}
function showArchive(data) {
  title.textContent = '2026–27 season archive';
  date.hidden = true;
  copy.replaceChildren();
  acknowledging = null;
  close.textContent = 'Close';
  status.textContent = '';
  const row = (parent,label,amount) => {
    const line = add(parent,'div','','archive-row');
    add(line,'span',label);
    add(line,'strong',money(amount),color(amount));
  };
  add(copy,'p',data.stats.totalWagers + ' head-to-head bets · $' + data.stats.totalDollars.toLocaleString('en-US') + ' in action');
  for (const player of data.standings) row(copy,player.name,player.settled);
  const select = add(add(copy,'label','Player history'),'select','');
  for (const {name} of data.standings) select.add(new Option(name,name));
  select.value = current.player;
  const history = add(copy,'div','');
  select.onchange = () => {
    history.replaceChildren();
    const name = select.value;
    const stat = data.stats.players.find(p => p.name === name);
    if (stat) add(history,'p',stat.games + ' picks · ' + stat.favoriteWins + ' favorite wins · ' + stat.underdogWins + ' underdog wins');
    for (const pair of data.pairs) {
      if (![pair.first,pair.second].includes(name) || !pair.games.length) continue;
      const sign = pair.first === name ? 1 : -1;
      const other = sign === 1 ? pair.second : pair.first;
      const wins = pair.games.filter(g=>g.points*sign>0).length;
      const losses = pair.games.filter(g=>g.points*sign<0).length;
      row(history,other + ' · ' + wins + '–' + losses + '–' + (pair.games.length-wins-losses),pair.settled*sign);
    }
    const bets = add(history,'details','');
    add(bets,'summary','Betting history');
    for (const bet of [...data.transactions].reverse()) {
      if (![bet.homePlayer,bet.awayPlayer].includes(name)) continue;
      const first = bet.homePlayer === name;
      const side = first ? bet.firstSide : bet.secondSide;
      const line = side === 'home' ? bet.line : -bet.line;
      const pick = bet.isTotal ? (side === 'home' ? 'Over ' : 'Under ') + bet.line :
        bet.league === 'ucl' ? (side === 'draw' ? 'Draw' : bet[side]) : bet[side] + ' ' + (line>0?'+':'') + line;
      row(bets,bet.day + ' · ' + bet.away + ' vs. ' + bet.home + ' · ' + pick + ' against ' + (first?bet.awayPlayer:bet.homePlayer), first?bet.homeAmount:-bet.homeAmount);
    }
  };
  select.onchange();
  dialog.showModal();
  dialog.querySelector('.guide-content').scrollTop = 0;
}
async function open(manual = false) {
  const session = current;
  if (!session || busy || document.hidden || document.querySelector('dialog[open]')) return;
  const {stage,player} = session;
  if (!manual && (!titles[stage] || stage === 'settlement' || checked === session.id)) return;
  busy = true;
  try {
    const data = await request(null,stage === 'archived');
    if (current.id !== session.id || document.hidden || document.querySelector('dialog[open]')) return;
    if (stage === 'archived') return showArchive(data);
    if (data.player !== player || data.stage !== stage) return;
    checked = session.id;
    if (manual || !data.seen) showNotice(data);
  } catch {
    if (manual) banner.textContent = 'Could not load the season. Please try again.';
    if (manual) banner.hidden = false;
  } finally {busy=false;}
}
link.onclick = () => open(true);
close.onclick = async () => {
  if (busy) return;
  if (acknowledging) {
    busy = close.disabled = true;
    try {await request(acknowledging);}
    catch {status.textContent = 'Couldn’t save that. You can close this and try again next time.';}
    finally {busy = close.disabled = false; acknowledging = null;}
    if (status.textContent) {close.textContent='Close';return;}
  }
  dialog.close();
};
dialog.oncancel = event => {
  if (busy || acknowledging) event.preventDefault();
  if (!busy && acknowledging) close.click();
};
dialog.onclick = event => {
  if (event.target !== dialog || busy) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close.click();
};
document.addEventListener('close', event => {if (event.target !== dialog) setTimeout(()=>open(),0);},true);
export function updateSeason(board,player) {
  const stage = board.season;
  const id = player + '/' + stage;
  if (current?.id !== id && dialog.open && !busy) dialog.close();
  current = {id,player,stage,balance:board.standings.find(row=>row.name===player)?.settled ?? 0};
  link.hidden = !stage;
  link.textContent = stage === 'archived' ? '2026–27 season archive' : 'Settle Up Day';
  banner.hidden = stage !== 'settlement';
  if (!banner.hidden) banner.textContent = board.pendingSettlement ? 'Picks paused. Waiting for the last bets to settle.' :
    'Season closed. Balances are frozen until everyone is paid.' + (player==='Brad' ? ' Open Settle Up Day below to start the next season.' : '');
  document.querySelector('.season-note').textContent = stage === 'archived' ? 'New season' : stage ? 'Settle Up Day · March 15' : '2026–27 season';
  open();
}
