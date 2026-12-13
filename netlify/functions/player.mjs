import { alertDeviceKey, openAlerts } from '../lib/alerts.mjs';
import { deviceCookie, devicePlayer, deviceToken, openDevices, pinCookie, pinSessionKey, savedPlayer } from '../lib/device.mjs';
import { players } from '../lib/ledger.mjs';
import { checkPin, pinMode } from '../lib/pin.mjs';

function json(body, status = 200, token, proof) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (proof) headers.append('Set-Cookie', pinCookie(proof));
  if (token) headers.append('Set-Cookie', deviceCookie(token));
  return Response.json(body, { status, headers });
}

export function makePlayerHandler(openStore = openDevices, alerts = openAlerts) {
  return async request => {
    const token = deviceToken(request);
    try {
      if (request.method === 'GET') {
        const store = openStore();
        const saved = await savedPlayer(store, token);
        const player = saved && await devicePlayer(store, request, saved);
        if (new URL(request.url).searchParams.has('switch')) {
          if (!player) return json({ error: 'Sign in to switch players.' }, 401);
          const choices = players.filter(name => name !== player);
          const pinModes = Object.fromEntries(await Promise.all(choices.map(async name => [name, await pinMode(store, name)])));
          return json({ players: choices, pinModes });
        }
        if (player) return json({ player, players }, 200, token);
        const choices = saved ? [saved] : players;
        const pinModes = Object.fromEntries(await Promise.all(choices.map(async name => [name, await pinMode(store, name)])));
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
      const switching = body.switchPlayer === true;
      if (switching) {
        if (origin !== new URL(request.url).origin) return json({ error: 'Open Fripp to switch players.' }, 403);
        if (!saved || !await devicePlayer(store, request, saved)) {
          return json({ error: 'Sign in to switch players.' }, 401);
        }
        if (saved === name) return json({ error: 'Choose a different player.' }, 400);
      } else if (saved && saved !== name) {
        return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
      }
      const error = await checkPin(store, name, body.pin, body.pinMode);
      if (error) return json({ error: error.error, pinMode: await pinMode(store, name) }, error.status);
      const nextToken = switching ? crypto.randomUUID() : token;
      if (!saved || switching) {
        const { modified } = await store.set(nextToken, name, { onlyIfNew: true });
        if (!modified && await savedPlayer(store, nextToken) !== name) {
          return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
        }
      }
      const proof = crypto.randomUUID();
      await store.set(pinSessionKey(proof), nextToken);
      if (switching) await alerts().delete(alertDeviceKey(token));
      return json({ player: name }, 200, switching ? nextToken : undefined, proof);
    } catch (error) {
      console.error('Fripp player:', error);
      return json({ error: 'Player lookup is temporarily unavailable. Please try again.' }, 503);
    }
  };
}

export default makePlayerHandler();
