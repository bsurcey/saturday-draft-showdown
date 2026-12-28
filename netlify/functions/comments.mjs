import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { devicePlayer, openDevices } from '../lib/device.mjs';

const maxCommentLength = 200;
const threadKey = 'thread/main';
const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

export function makeCommentsHandler(
  openStore = () => getStore({ name: 'fripp-comments', consistency: 'strong' }),
  openDeviceStore = openDevices,
) {
  return async request => {
    const { method, headers } = request;
    if (!['GET', 'POST'].includes(method)) return json({ error: 'Method not allowed.' }, 405);
    if (method === 'POST' && headers.get('origin') !== new URL(request.url).origin) {
      return json({ error: 'Open comments in Fripp.' }, 403);
    }

    try {
      const player = await devicePlayer(openDeviceStore(), request);
      if (!player) return json({ error: 'Sign in to read and post comments.' }, 401);
      const store = openStore();

      if (method === 'GET') {
        const snapshot = await store.getWithMetadata(threadKey, { type: 'json' });
        const comments = Array.isArray(snapshot?.data?.comments) ? snapshot.data.comments : [];
        return json({ comments });
      }

      if (headers.get('content-type')?.split(';')[0] !== 'application/json') {
        return json({ error: 'Send the comment as JSON.' }, 415);
      }
      const body = await request.json().catch(() => null);
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > maxCommentLength) {
        return json({ error: 'Comments must be between 1 and 200 characters.' }, 400);
      }

      const comment = {
        id: randomUUID(),
        name: player,
        createdAt: new Date().toISOString(),
        text,
      };
      for (let attempt = 0; attempt < 7; attempt++) {
        const previous = await store.getWithMetadata(threadKey, { type: 'json' });
        const comments = Array.isArray(previous?.data?.comments) ? previous.data.comments : [];
        const condition = previous?.etag
          ? { onlyIfMatch: previous.etag } : { onlyIfNew: true };
        const saved = await store.setJSON(threadKey, { comments: [...comments, comment] }, condition);
        if (saved.modified) return json({ comment }, 201);
      }
      return json({ error: 'The thread changed. Please try posting again.' }, 409);
    } catch (error) {
      console.error('Comments thread unavailable:', error.name);
      return json({ error: 'Comments are temporarily unavailable. Please try again.' }, 503);
    }
  };
}

export default makeCommentsHandler();
