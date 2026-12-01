import webPush from 'web-push';

export function validSubscription(subscription) {
  const { endpoint, keys } = subscription ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false;
  const url = URL.parse(endpoint);
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return false;
  const supported = /^(?:[a-z0-9-]+\.)*push\.apple\.com$/i.test(url.hostname)
    || ['fcm.googleapis.com', 'updates.push.services.mozilla.com'].includes(url.hostname);
  return supported && typeof keys?.p256dh === 'string' && /^[A-Za-z0-9_-]{87}$/.test(keys.p256dh)
    && typeof keys?.auth === 'string' && /^[A-Za-z0-9_-]{22}$/.test(keys.auth);
}

export async function getPushKeys(store) {
  const existing = await store.get('vapid', { type: 'json' });
  if (existing) return existing;
  const keys = webPush.generateVAPIDKeys();
  const saved = await store.setJSON('vapid', keys, { onlyIfNew: true });
  return saved.modified ? keys : store.get('vapid', { type: 'json' });
}
