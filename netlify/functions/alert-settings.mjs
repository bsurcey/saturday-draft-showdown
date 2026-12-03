import { createHash, randomUUID } from 'node:crypto';
import { defaults, enrollmentBaseline, openAlerts, openGames, readGames, validTimeZone } from '../lib/alerts.mjs';
import { devicePlayer, deviceToken, openDevices } from '../lib/device.mjs';
import { getPushKeys, validSubscription } from '../lib/push.mjs';

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

export function makeSettingsHandler(alerts = openAlerts, devices = openDevices, games = openGames) {
  return async request => {
    const { method, headers } = request;
    if (!['GET', 'PUT', 'PATCH', 'DELETE'].includes(method)) return json({ error: 'Method not allowed.' }, 405);
    if (method !== 'GET' && headers.get('origin') !== new URL(request.url).origin) {
      return json({ error: 'Open alert settings in Fripp.' }, 403);
    }

    try {
      const token = deviceToken(request);
      const player = await devicePlayer(devices(), request);
      if (!player) return json({ error: 'Choose your player name before enabling alerts.' }, 401);
      const store = alerts();
      const key = 'device/' + createHash('sha256').update(token).digest('hex');
      if (method === 'DELETE') {
        await store.delete(key);
        return json({ enabled: false });
      }

      if (method === 'PATCH') {
        const body = await request.json().catch(() => null);
        const timeZone = validTimeZone(body?.timeZone);
        if (!timeZone) return json({ error: 'Invalid time zone.' }, 400);
        const current = await store.getWithMetadata(key, { type: 'json' });
        if (current?.data.player === player && current.data.timeZone !== timeZone) {
          const saved = await store.setJSON(key, { ...current.data, timeZone }, { onlyIfMatch: current.etag });
          if (!saved.modified) return json({ error: 'Alert settings changed. Try again.' }, 409);
        }
        return new Response(null, { status: 204 });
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
      const enrolledAt = Date.now();
      const record = sameSubscription ? existing : {
        id: randomUUID(), player, enrolledAt,
        baseline: enrollmentBaseline(await readGames(games()), player, enrolledAt),
      };
      const { endpoint, keys: { p256dh, auth } } = body.subscription;
      const timeZone = validTimeZone(body.timeZone) ?? record.timeZone ?? null;
      await store.setJSON(key, { ...record, preferences, timeZone, subscription: { endpoint, keys: { p256dh, auth } } });
      return json({ enabled: true, preferences });
    } catch (error) {
      console.error('Alert settings failed:', error.name);
      return json({ error: 'Alert settings are temporarily unavailable. Try again.' }, 503);
    }
  };
}

export default makeSettingsHandler();
