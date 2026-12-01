import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import webPush from 'web-push';

const inviteHash = Buffer.from('6239a6ad6cbacf0b8b7dc28abeeaec3a79ad9cf9a22e3a68eaedb40c8ad8bbf5', 'hex');
const origin = 'https://sparkling-gumption-3bcec8.netlify.app';
const keyName = 'vapid';
const testMessage = JSON.stringify({
  web_push: 8030,
  notification: {
    title: 'Fripp Offshore',
    body: 'Your private test alert made it.',
    navigate: origin + '/alerts-pilot/',
  },
});

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

function validSubscription(subscription) {
  const { endpoint, keys } = subscription ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false;
  const url = URL.parse(endpoint);
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return false;
  const supported = /^(?:[a-z0-9-]+\.)*push\.apple\.com$/i.test(url.hostname)
    || ['fcm.googleapis.com', 'updates.push.services.mozilla.com'].includes(url.hostname);
  return supported && /^[A-Za-z0-9_-]{87}$/.test(keys?.p256dh ?? '')
    && /^[A-Za-z0-9_-]{22}$/.test(keys?.auth ?? '');
}

async function getKeys(store) {
  const existing = await store.get(keyName, { type: 'json' });
  if (existing) return existing;
  const keys = webPush.generateVAPIDKeys();
  const saved = await store.setJSON(keyName, keys, { onlyIfNew: true });
  return saved.modified ? keys : store.get(keyName, { type: 'json' });
}

export function makePilotHandler(
  openStore = () => getStore({ name: 'fripp-alert-pilot', consistency: 'strong' }),
  send = (...args) => webPush.sendNotification(...args),
  wait = delay,
) {
  return async request => {
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    if (request.headers.get('origin') !== new URL(request.url).origin) {
      return json({ error: 'Open the alert test on Fripp.' }, 403);
    }
    const invite = request.headers.get('x-fripp-invite') ?? '';
    if (!timingSafeEqual(createHash('sha256').update(invite).digest(), inviteHash)) {
      return json({ error: 'That invite code didn’t match.' }, 403);
    }
    const body = await request.json().catch(() => null);
    if (!body || !['unlock', 'test'].includes(body.action)) return json({ error: 'Unknown action.' }, 400);
    if (body.action === 'test' && !validSubscription(body.subscription)) {
      return json({ error: 'Enable alerts on this device first.' }, 400);
    }
    try {
      const keys = await getKeys(openStore());
      if (body.action === 'unlock') return json({ publicKey: keys.publicKey });
      if (body.delayed === true) await wait(8000);
      await send(body.subscription, testMessage, {
        TTL: 300,
        urgency: 'high',
        timeout: 5000,
        vapidDetails: { subject: origin, ...keys },
      });
      return json({ sent: true });
    } catch (error) {
      if ([404, 410].includes(error.statusCode)) {
        return json({ error: 'This device’s subscription expired. Turn alerts off and enable them again.' }, 410);
      }
      let reason;
      try { reason = JSON.parse(error.body)?.reason; } catch { /* Some push services return plain text. */ }
      if (reason === 'VapidPkHashMismatch') {
        return json({ error: 'This device has an old subscription. Turn alerts off and enable them again.' }, 410);
      }
      const detail = Number.isInteger(error.statusCode) ? ' (push service HTTP ' + error.statusCode + ')' : '';
      return json({ error: 'The test alert couldn’t be sent' + detail + '. Try again in a moment.' }, 502);
    }
  };
}

export default makePilotHandler();
