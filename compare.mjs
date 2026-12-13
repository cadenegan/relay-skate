import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const hashes = {
  'arena-sim.mjs': 'e1bb4b8845628237f9a420ae9f248d3b99ba227094936a4769385b6d78c8184a',
  'starter.js': '3751398937e00b8d5c7124b9e7aa5c7ed83abcf51c050c010fcda65597237082'
};
function code(file) {
  const bytes=read(file);
  if (hashes[file] && createHash('sha256').update(bytes).digest('hex')!==hashes[file])
    throw new Error('Different benchmark file: '+file);
  return bytes.toString('utf8');
}
const engine = code('arena-sim.mjs').split('\nexport {')[0];
const bot = code('controller.js');
const starter = code('starter.js');
const count = +process.argv[2] || 2;
const offset = +process.argv[3] || 0;
const src = '(()=>{'+engine + '\n;return (' + simulate.toString() + ')('+count+','+offset+')})()';
function simulate(count,offset) {
  const rules=RULES_S3, stats={};
  function wrap(c) {
    return {draft:c.draft && (h=>c.draft(h)),hello:h=>c.hello(h),tick:o=>({...c.tick(o),tick:o.tick})};
  }
  for (let family of ['nature','bridge','city']) {
    let row=stats[family]={win:0,loss:0,draw:0,sets:[0,0,0],blocked:0,refused:0,ticks:0};
    for(let n=offset+1,k=0;k<count && n<offset+5000;n++) {
      const seed=Math.imul(n,2654435761)>>>0;
      if(urbanFamilyFor(seed,rules.urban.families)!==family)continue;
      k++;
      let points=0;
      for(let side of [0,1]){
        const ours=wrap(makeOurs()),other=wrap(makeOther());
        const game=runMatch(seed,side?other:ours,side?ours:other,{rules,onTick(st,ev){
          row.ticks++;
          for(const e of ev){
            if(e.kind==='refused'&&e.side===side)row.refused++;
            if(e.kind==='blocked'&&['building','corner'].includes(e.reason)&&st.units.find(u=>u.id===e.unit)?.side===side)row.blocked++;
          }
        }});
        const w=game.final.winner;
        if(w===side){row.win++;points+=1}else if(w===1-side)row.loss++;else{row.draw++;points+=0.5}
      }
      row.sets[Math.sign(points-1)+1]++;
    }
  }
  return JSON.stringify(stats);
}
function factory(name,body){return 'function '+name+'(){const globalThis={};\n'+body+'\nreturn globalThis.controller;}\n'}
console.log(vm.runInNewContext(factory('makeOurs',bot)+factory('makeOther',starter)+src,{}, {timeout:240000,contextCodeGeneration:{strings:false,wasm:false}}));
