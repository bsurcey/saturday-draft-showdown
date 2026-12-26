import { isLegacyPinAccount } from './pin.mjs';

const noticeKey = player => 'notices/line-lock-2026-12-27/' + player;

// Only accounts created before this notice was introduced are eligible.
// Existing PIN accounts have no createdAt; every new registration records it.
export async function lineLockNoticePending(store, player) {
  return await isLegacyPinAccount(store, player) && !await store.get(noticeKey(player));
}

export async function acknowledgeLineLockNotice(store, player, now = Date.now()) {
  if (!await isLegacyPinAccount(store, player)) return;
  // One immutable acknowledgment per player, independent of devices and sessions.
  await store.setJSON(noticeKey(player), { seenAt: new Date(now).toISOString() }, { onlyIfNew: true });
}
