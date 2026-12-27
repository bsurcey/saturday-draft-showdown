import test from 'node:test';
import assert from 'node:assert/strict';
import { reachedMilestones, milestoneJobs } from '../netlify/lib/milestones.mjs';
const now = Date.parse('2026-12-27T20:00:00Z');
const entries = Array.from({length: 500}, (_, i) => ({ game: {id:'nfl:'+i, league:'nfl', day:'2026-12-27'}, picks:{Brad:'home',Jeff:'away'} }));
test('count matched pairs once, not both stakes; include unsettled', () => {
 const ids = reachedMilestones(entries,entries,now).map(x=>x.id);
 for (const id of ['dollars-10000','games-100','whole-crew','house-divided','day-2000','rematch-Brad/Jeff']) assert.ok(ids.includes(id),id);
 assert.ok(!ids.includes('dollars-25000')); assert.ok(!ids.includes('pairs-1000'));
 assert.ok(!reachedMilestones(entries.slice(0,499),entries,now).some(x=>x.id==='dollars-10000'));
});
test('same-side picks do not count',()=>assert.equal(reachedMilestones([{game:{id:'nfl:1',league:'nfl'},picks:{Brad:'home',Jeff:'home'}}],entries,now).length,0));
test('baseline, new crossing, retry and new device exclusion',async()=>{
 let state, etag=0;
 const store={getWithMetadata:async()=>state?{data:structuredClone(state),etag}:null,setJSON:async(k,v,c)=>{if(c.onlyIfNew&&state||c.onlyIfMatch!==undefined&&c.onlyIfMatch!==etag)return {modified:false};state=structuredClone(v);etag++;return {modified:true}}};
 const a={id:'a'},b={id:'b'};
 const old={id:'old'},fresh={id:'fresh'};
 assert.deepEqual(await milestoneJobs(store,[old],[a],now),[]);
 assert.deepEqual(await milestoneJobs(store,[old,fresh],[a],now+1),[{device:a,alert:fresh}]);
 assert.deepEqual(await milestoneJobs(store,[old,fresh],[a,b],now+2),[{device:a,alert:fresh}]);
 assert.deepEqual(await milestoneJobs(store,[old,fresh],[a,b],now+86400001),[]);
});
