import { getStore } from '@netlify/blobs';
import { devicePlayer, openDevices } from '../lib/device.mjs';
import { archiveKey, originalKey, phase, pendingCount, snapshot } from '../lib/season.mjs';

const json = (body, status = 200) => Response.json(body, {status, headers:{'Cache-Control':'no-store'}});
const error = (message, status = 409) => json({error:message},status);

export function makeSeasonHandler(openStore = () => getStore({ name:'fripp-points', consistency:'strong' }),
  devices = openDevices, clock = Date.now) {
  return async request => {
    const url = new URL(request.url);
    const method = request.method;
    if (!['GET','PUT'].includes(method)) return error('Method not allowed.',405);
    if (method === 'PUT' && (request.headers.get('origin') !== url.origin ||
      !request.headers.get('content-type')?.startsWith('application/json'))) return error('Open Fripp to continue.',403);
    try {
      const player = await devicePlayer(devices(),request);
      if (!player) return error('Sign in to view the season.',401);
      // Existing clients should stop requiring a vote. Leave the poll records intact.
      if (!url.searchParams.has('season')) return method === 'GET' ? json({active:false}) : error('Voting has closed.');
      const now = clock();
      const stage = phase(now);
      const store = openStore();
      const ack = 'notices/2026-27/' + player + '/' + stage;
      if (method === 'GET') {
        if (url.searchParams.has('archive')) {
          const archive = await store.get(archiveKey,{type:'json'});
          return archive ? json(archive) : error('No archived season yet.',404);
        }
        if (stage !== 'settlement') return json({player,stage,seen:!stage || Boolean(await store.get(ack))});
        if (await store.getMetadata(archiveKey)) return json({player,stage:'archived'});
        const current = await store.getWithMetadata(originalKey,{type:'json'});
        const pending = pendingCount(Object.values(current?.data ?? {}));
        return json({player,stage,pending,...(player === 'Brad' && !pending && current && {version:current.etag})});
      }
      const body = await request.json().catch(()=>null);
      if (body?.player !== player) return error('Sign in again to continue.',403);
      if (body.action === 'ack' && stage && stage !== 'settlement' && body.stage === stage) {
        await store.setJSON(ack,{seenAt:new Date(now).toISOString()},{onlyIfNew:true});
        return json({saved:true});
      }
      if (body.action !== 'reset' || player !== 'Brad') return error('Only Brad can reset the season.',403);
      if (stage !== 'settlement' || body.paid !== true || body.confirmation !== 'RESET') return error('Confirm settlement first.');
      const current = await store.getWithMetadata(originalKey,{type:'json'});
      if (!current?.etag || current.etag !== body.version) return error('Balances changed. Refresh and check them again.');
      if (pendingCount(Object.values(current.data))) return error('Wait for all matched bets to settle.');
      const archive = snapshot(current.data,now);
      if (archive.standings.reduce((sum,row)=>sum+Math.round(row.settled*100),0)!==0) return error('Balances need review.');
      const saved = await store.setJSON(archiveKey,archive,{onlyIfNew:true});
      return saved.modified ? json({saved:true}) : error('This season is already archived. Refresh Fripp.');
    } catch {
      return error('Could not update the season. Please try again.',503);
    }
  };
}
export default makeSeasonHandler();
