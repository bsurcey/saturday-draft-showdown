const json = (body, status = 410) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' },
});

export function makeCommentsHandler() {
  return async () => json({ error: 'The Sandbar is temporarily unavailable.' });
}

export default makeCommentsHandler();
