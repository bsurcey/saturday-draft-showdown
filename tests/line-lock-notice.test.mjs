import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makePlayerHandler } from '../netlify/functions/player.mjs';
import { players } from '../netlify/lib/ledger.mjs';
import { lineLockNoticePending, acknowledgeLineLockNotice } from '../netlify/lib/line-lock-notice.mjs';

const first = players[0], second = players[1];
const token1 = '00000000-0000-0000-0000-000000000001';
const proof1 = '00000000-0000-0000-0000-000000000002';
const token2 = '00000000-0000-0000-0000-000000000003';
const proof2 = '00000000-0000-0000-0000-000000000004';
const origin = 'https://fixture.invalid';
class MemoryStore {
  data = new Map();
  async get(key, option) {
    const value = this.data.get(key);
    return value === undefined ? null : typeof value === 'object' && option?.type !== 'json' ? JSON.stringify(value) : structuredClone(value);
  }
  async set(key, value, option) {
    if (option?.onlyIfNew && this.data.has(key)) return {modified:false};
    this.data.set(key, structuredClone(value));
    return {modified:true};
  }
  async setJSON(key, value, option) {return this.set(key,value,option);}
}
function request(token, proof, body, suppliedOrigin=origin) {
  const cookie = [token && '__Host-fripp-device='+token, proof && '__Host-fripp-pin='+proof].filter(Boolean).join('; ');
  return new Request(origin+'/api/player', {headers:{cookie,...(body && {'content-type':'application/json',origin:suppliedOrigin})},...(body && {method:'POST',body:JSON.stringify(body)})});
}
function legacy(store, name, token, proof) {
  store.data.set('pin/'+name,{salt:'fixture',hash:'fixture'});
  store.data.set(token,name);store.data.set('pin-session/'+proof,token);
}
test('existing accounts see the announcement on both devices until acknowledged', async () => {
  const store = new MemoryStore();legacy(store,first,token1,proof1);legacy(store,first,token2,proof2);
  const handle=makePlayerHandler(()=>store);
  assert.equal((await (await handle(request(token1,proof1))).json()).lineLockNoticePending,true);
  assert.equal((await (await handle(request(token2,proof2))).json()).lineLockNoticePending,true);
  assert.equal((await (await handle(request(token1,proof1,{player:first,action:'ack-line-lock-notice'}))).json()).saved,true);
  assert.equal((await (await handle(request(token1,proof1))).json()).lineLockNoticePending,false);
  assert.equal((await (await handle(request(token2,proof2))).json()).lineLockNoticePending,false);
});
test('acknowledgment is per player and repeat requests do not overwrite it', async () => {
  const store=new MemoryStore();legacy(store,first,token1,proof1);legacy(store,second,token2,proof2);
  await acknowledgeLineLockNotice(store,first,1000);
  await acknowledgeLineLockNotice(store,first,2000);
  assert.equal(await lineLockNoticePending(store,first),false);
  assert.equal(await lineLockNoticePending(store,second),true);
  assert.equal((await store.get('notices/line-lock-2026-12-27/'+first,{type:'json'})).seenAt,new Date(1000).toISOString());
});
test('a future newly registered account skips announcement permanently',async()=>{
  const store=new MemoryStore();
  const handle=makePlayerHandler(()=>store);
  const response=await handle(request(token1,null,{player:first,pin:'1234',pinMode:'create'}));
  assert.equal(response.status,200);
  assert.equal((await response.json()).lineLockNoticePending,false);
  assert.ok((await store.get('pin/'+first,{type:'json'})).createdAt);
  const proof=response.headers.get('set-cookie').match(/__Host-fripp-pin=([^;]+)/)[1];
  assert.equal((await (await handle(request(token1,proof))).json()).lineLockNoticePending,false);
  await acknowledgeLineLockNotice(store,first);
  assert.equal(await store.get('notices/line-lock-2026-12-27/'+first),null);
});
test('signed-out, other-player, and cross-origin acknowledgments cannot mark seen',async()=>{
  const store=new MemoryStore();legacy(store,first,token1,proof1);legacy(store,second,token2,proof2);
  const handle=makePlayerHandler(()=>store);
  assert.equal((await handle(request(token1,null,{player:first,action:'ack-line-lock-notice'}))).status,403);
  assert.equal((await handle(request(token1,proof1,{player:second,action:'ack-line-lock-notice'}))).status,403);
  assert.equal((await handle(request(token1,proof1,{player:first,action:'ack-line-lock-notice'},'https://other.invalid'))).status,403);
  assert.equal(await lineLockNoticePending(store,first),true);
  assert.equal(await lineLockNoticePending(store,second),true);
});
test('a roster name with no registered PIN is not eligible',async()=>{
  const store=new MemoryStore();
  assert.equal(await lineLockNoticePending(store,first),false);
});
test('announcement uses same SMS destination as footer and current rule',async()=>{
  const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
  const dialog=html.match(/<dialog[^>]*id="line-lock-notice"[\s\S]*?<\/dialog>/)?.[0];
  const footer=html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
  assert.ok(dialog&&footer);
  assert.equal(dialog.match(/href="(sms:[^"]+)"/)?.[1],footer.match(/href="(sms:[^"]+)"/)?.[1]);
  assert.match(dialog,/stays locked unless everyone clears their picks/);
  assert.match(dialog,/reverts to market value/);
  assert.match(dialog,/Got it/);
});
