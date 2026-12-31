import test from 'node:test';
import assert from 'node:assert/strict';
import { revealMatchupReport } from '../public/matchup-motion.js';
function fixture(){
  let html='Loading';const calls=[];const animations=[];
  const animate=(name)=>(keyframes,options)=>{
    const animation={cancelled:false,cancel(){this.cancelled=true;}};
    calls.push({name,keyframes,options});animations.push(animation);return animation;
  };
  const dialog={open:true,get offsetHeight(){return html==='Loading'?130:620;},animate:animate('dialog')};
  const content={get innerHTML(){return html;},set innerHTML(value){html=value;},scrollTop:100,animate:animate('content')};
  return {dialog,content,calls,animations};
}
test('Report reveal uses real height, normal dropdown timing/easing and content-only fade',()=>{
  const {dialog,content,calls,animations}=fixture();
  const cancel=revealMatchupReport(dialog,content,'Report');
  assert.equal(content.innerHTML,'Report');
  assert.equal(content.scrollTop,0);
  assert.deepEqual(calls,[{name:'dialog',keyframes:[{height:'130px'},{height:'620px'}],options:{duration:320,easing:'cubic-bezier(.22, .75, .25, 1)',fill:'backwards'}},{name:'content',keyframes:[{opacity:.45},{opacity:1}],options:{duration:320,easing:'cubic-bezier(.22, .75, .25, 1)',fill:'backwards'}}]);
  cancel();assert.ok(animations.every(x=>x.cancelled));
});
test('Reduced motion and unsupported animation still render the report immediately',()=>{
  for(const reduced of [true,false]){
    const {dialog,content,calls}=fixture();
    if(!reduced)dialog.animate=undefined;
    revealMatchupReport(dialog,content,'Report',reduced);
    assert.equal(content.innerHTML,'Report');assert.equal(content.scrollTop,0);assert.equal(calls.length,0);
  }
});
test('Same-height reports fade without unnecessary resizing',()=>{
  const {dialog,content,calls}=fixture();
  Object.defineProperty(dialog,'offsetHeight',{value:150});
  revealMatchupReport(dialog,content,'Report');
  assert.deepEqual(calls.map(x=>x.name),['content']);
});
