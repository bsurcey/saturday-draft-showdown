import { deviceCookie, devicePlayer, deviceToken, openDevices, pinCookie, pinSessionKey, savedPlayer } from '../lib/device.mjs';
import { players } from '../lib/ledger.mjs';
import { checkPin, pinMode } from '../lib/pin.mjs';
import { acknowledgeLineLockNotice, lineLockNoticePending } from '../lib/line-lock-notice.mjs';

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
        if (player) {
          const modes = new URL(request.url).searchParams.get('switch') === '1'
            ? Object.fromEntries(await Promise.all(players.map(async name => [name, await pinMode(store, name)])))
            : undefined;
          return json({ player, players, lineLockNoticePending: await lineLockNoticePending(store, player), ...(modes && { pinModes: modes }) }, 200, token);
        }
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
      const activePlayer = saved && await devicePlayer(store, request, saved);
      if (body.action === 'ack-line-lock-notice') {
        if (activePlayer !== name) return json({ error: 'Sign in to acknowledge the notice.' }, 403);
        await acknowledgeLineLockNotice(store, activePlayer);
        return json({ saved: true });
      }
      const switching = body.switching === true && activePlayer === saved;
      if (saved && saved !== name && !switching) {
        return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
      }
      const error = await checkPin(store, name, body.pin, body.pinMode);
      if (error) return json({ error: error.error, pinMode: await pinMode(store, name) }, error.status);
      if (!saved) {
        const { modified } = await store.set(token, name, { onlyIfNew: true });
        if (!modified && await savedPlayer(store, token) !== name) {
          return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
        }
      } else if (saved !== name && switching) {
        if (await savedPlayer(store, token) !== saved) {
          return json({ error: 'This browser already has a player. Reload to continue.' }, 409);
        }
        await store.set(token, name);
      }
      const proof = crypto.randomUUID();
      await store.set(pinSessionKey(proof), token);
      return json({ player: name, lineLockNoticePending: await lineLockNoticePending(store, name) }, 200, token, proof);
    } catch (error) {
      console.error('Fripp player:', error);
      return json({ error: 'Player lookup is temporarily unavailable. Please try again.' }, 503);
    }
  };
}

export default makePlayerHandler();
