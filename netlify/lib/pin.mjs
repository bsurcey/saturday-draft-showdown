import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const windowMs = 15 * 60_000;
const maxAttempts = 8;
const pinKey = player => 'pin/' + player;

export const pinMode = async (store, player) => await store.get(pinKey(player)) ? 'enter' : 'create';

// Account records predating the line-lock announcement lack creation metadata.
// Never expose PIN records or their contents to the client.
export async function isLegacyPinAccount(store, player) {
  const account = await store.get(pinKey(player), { type: 'json' });
  return Boolean(account && !account.createdAt);
}

export async function checkPin(store, player, pin, mode, now = Date.now()) {
  if (typeof pin !== 'string' || !/^[0-9]{4}$/.test(pin)) {
    return { error: 'Enter a four-digit PIN.', status: 400 };
  }

  const key = pinKey(player);
  const current = await store.get(key, { type: 'json' });
  if (!current && mode === 'create') {
    const salt = randomBytes(16).toString('hex');
    const hash = (await derive(pin, salt, 32)).toString('hex');
    const created = await store.setJSON(key, { salt, hash, createdAt: new Date(now).toISOString() }, { onlyIfNew: true });
    if (created.modified) return null;
  }
  if (!current || mode !== 'enter') {
    return { error: 'PIN setup has changed. Try again with the updated form.', status: 409 };
  }

  // Reserve the attempt before checking the PIN. Concurrent requests share the same limit.
  const attempts = 'pin-attempts/' + player;
  for (let retry = 0; retry < 5; retry++) {
    const previous = await store.getWithMetadata(attempts, { type: 'json' });
    const active = previous?.data.until > now;
    const count = active ? previous.data.count : 0;
    if (count >= maxAttempts) {
      return { error: 'Too many PIN attempts. Try again in a few minutes.', status: 429 };
    }
    const until = active ? previous.data.until : now + windowMs;
    const reserved = await store.setJSON(attempts, { count: count + 1, until },
      previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true });
    if (!reserved.modified) continue;

    const hash = await derive(pin, current.salt, 32);
    if (!timingSafeEqual(hash, Buffer.from(current.hash, 'hex'))) {
      return { error: 'That PIN doesn’t match. Try again or contact Brad.', status: 401 };
    }
    await store.setJSON(attempts, { count: 0, until }, { onlyIfMatch: reserved.etag });
    return null;
  }
  return { error: 'Couldn’t check the PIN. Please try again.', status: 503 };
}
