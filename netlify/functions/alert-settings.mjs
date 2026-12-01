import { createHash, randomUUID } from 'node:crypto';
import { defaults, enrollmentBaseline, openAlerts, openGames, readGames } from '../lib/alerts.mjs';
import { devicePlayer, deviceToken, openDevices } from '../lib/device.mjs';
import { getPushKeys, validSubscription } from '../lib/push.mjs';

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

export function makeSettingsHandler(alerts = openAlerts, devices = openDevices, games = openGames) {
  return async request => {
    const { method, headers } = request;
    if (!['GET', 'PUT', 'DELETE'].includes(method)) return json({ error: 'Method not allowed.' }, 405);
    if (method !== 'GET' && headers.get('origin') !== new URL(request.url).origin) {
      return json({ error: 'Open alert settings in Fripp.' }, 403);
    }

    try {
      const token = deviceToken(request);
      const player = await devicePlayer(devices(), token);
      if (!player) return json({ error: 'Choose your player name before enabling alerts.' }, 401);
      const store = alerts();
      const key = 'device/' + createHash('sha256').update(token).digest('hex');
      if (method === 'DELETE') {
        await store.delete(key);
        return json({ enabled: false });
      }

      const saved = await store.get(key, { type: 'json' });
      const existing = saved?.player === player ? saved : null;
      if (method === 'GET') {
        const { publicKey } = await getPushKeys(store);
        return json({ publicKey, enabled: Boolean(existing), preferences: existing?.preferences ?? defaults });
      }

      const body = await request.json().catch(() => null);
      if (!body || !validSubscription(body.subscription)
          || Object.keys(defaults).some(name => typeof body.preferences?.[name] !== 'boolean')) {
        return json({ error: 'Those alert settings couldn’t be saved.' }, 400);
      }
      const preferences = Object.fromEntries(Object.keys(defaults).map(name => [name, body.preferences[name]]));
      const sameSubscription = existing?.subscription.endpoint === body.subscription.endpoint;
      const record = sameSubscription ? existing : {
        id: randomUUID(), player, baseline: enrollmentBaseline(await readGames(games()), player, Date.now()),
      };
      const { endpoint, keys: { p256dh, auth } } = body.subscription;
      await store.setJSON(key, { ...record, preferences, subscription: { endpoint, keys: { p256dh, auth } } });
      return json({ enabled: true, preferences });
    } catch (error) {
      console.error('Alert settings failed:', error.name);
      return json({ error: 'Alert settings are temporarily unavailable. Try again.' }, 503);
    }
  };
}

export default makeSettingsHandler();
