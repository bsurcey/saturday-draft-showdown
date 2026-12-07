import { getStore } from '@netlify/blobs';
import { devicePlayer, openDevices } from '../lib/device.mjs';
import { players } from '../lib/ledger.mjs';

const options = [
  { date: '2027-01-28', label: 'Thursday, Jan. 28, 2027', description: 'After the college football championship, before the NFL title games.' },
  { date: '2027-02-19', label: 'Friday, Feb. 19, 2027', description: 'After the Super Bowl, during the NBA All-Star break.' },
  { date: '2027-03-15', label: 'Monday, March 15, 2027', description: 'Bracket day, after Selection Sunday.' },
  { date: '2027-06-20', label: 'Sunday, June 20, 2027', description: 'Target date around the end of the NBA Finals.' },
];
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function results(votes, player, eligiblePlayers) {
  const choices = options.map(option => ({
    ...option,
    voteCount: eligiblePlayers.filter(name => votes[name] === option.date).length,
  }));
  return {
    active: true,
    vote: votes[player] ?? null,
    options: choices,
    votesCast: choices.reduce((total, choice) => total + choice.voteCount, 0),
    eligibleVoters: eligiblePlayers.length,
  };
}

export function makeSettlePollHandler(openPoll = () => getStore({ name: 'fripp-polls', consistency: 'strong' }),
  openDeviceStore = openDevices, pilotPlayer = null) {
  const key = pilotPlayer ? 'settle-up-2027-pilot/' + pilotPlayer : 'settle-up-2027';
  const eligiblePlayers = pilotPlayer ? [pilotPlayer] : players;
  return async request => {
    const { method, headers } = request;
    if (!['GET', 'PUT'].includes(method)) return json({ error: 'Method not allowed.' }, 405);
    if (method === 'PUT' && headers.get('origin') !== new URL(request.url).origin) {
      return json({ error: 'Open the poll in Fripp to vote.' }, 403);
    }
    try {
      const player = await devicePlayer(openDeviceStore(), request);
      if (!player) return json({ error: 'Sign in to see the settle-up poll.' }, 401);
      if (pilotPlayer && player !== pilotPlayer) {
        return method === 'GET' ? json({ active: false }) : json({ error: 'The settle-up poll is not open for your account.' }, 403);
      }
      const store = openPoll();
      if (method === 'GET') return json(results(await store.get(key, { type: 'json' }) ?? {}, player, eligiblePlayers));

      const body = await request.json().catch(() => null);
      const date = body?.date;
      if (!options.some(option => option.date === date)) return json({ error: 'Choose one of the listed dates.' }, 400);
      for (let attempt = 0; attempt < 5; attempt++) {
        const current = await store.getWithMetadata(key, { type: 'json' });
        if (current?.data[player] === date) return json(results(current.data, player, eligiblePlayers));
        const votes = { ...current?.data, [player]: date };
        const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
        const saved = await store.setJSON(key, votes, condition);
        if (saved.modified) return json(results(votes, player, eligiblePlayers));
      }
      return json({ error: 'The poll changed while you were voting. Please try again.' }, 409);
    } catch (error) {
      console.error('Settle-up poll:', error);
      return json({ error: 'The poll is temporarily unavailable. Please try again.' }, 503);
    }
  };
}

export default makeSettlePollHandler();
