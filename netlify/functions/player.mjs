import { deviceCookie, devicePlayer, deviceToken, openDevices, pinCookie, pinSessionKey, savedPlayer } from '../lib/device.mjs';
import { players } from '../lib/ledger.mjs';
import { checkPin, pinMode, pinPlayers } from '../lib/pin.mjs';

function json(body, status = 200, token, proof) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (proof) headers.set('Set-Cookie', pinCookie(proof));
  else if (token) headers.set('Set-Cookie', deviceCookie(token));
  return Response.json(body, { status, headers });
}

export function makePlayerHandler(openStore = openDevices) {
  return async request => {
    const token = deviceToken(request);
    try {
      if (request.method === 'GET') {
        const store = openStore();
        const saved = await savedPlayer(store, token);
        const player = saved && await devicePlayer(store, request, saved);
        if (player) return json({ player, players }, 200, token);
        const pinModes = Object.fromEntries(await Promise.all(pinPlayers.map(async name => [name, await pinMode(store, name)])));
        return json({ player: null, players, pinModes, lockedPlayer: saved }, 200, token ?? crypto.randomUUID());
      }
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
        return json({ error: 'Send the player name as JSON.' }, 415);
      }
      const origin = request.headers.get('origin');
      if (origin && origin !== new URL(request.url).origin) return json({ error: 'Invalid origin.' }, 403);
      if (!token) return json({ error: 'Enable cookies for this site, then reload to choose your name.' }, 400);
      const body = await request.json().catch(() => null);
      if (!players.includes(body?.player)) return json({ error: 'Choose your name to continue.' }, 400);

      const store = openStore();
      const saved = await savedPlayer(store, token);
      const name = body.player;
      if (saved && saved !== name) {
        return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
      }
      let proof;
      if (pinPlayers.includes(name)) {
        const error = await checkPin(store, name, body.pin, body.pinMode);
        if (error) return json({ error: error.error, pinMode: await pinMode(store, name) }, error.status);
        proof = crypto.randomUUID();
      }
      if (!saved) {
        const { modified } = await store.set(token, name, { onlyIfNew: true });
        if (!modified && await savedPlayer(store, token) !== name) {
          return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
        }
      }
      if (proof) await store.set(pinSessionKey(proof), token);
      return json({ player: name }, 200, token, proof);
    } catch (error) {
      console.error('Fripp player:', error);
      return json({ error: 'Player lookup is temporarily unavailable. Please try again.' }, 503);
    }
  };
}

export default makePlayerHandler();
