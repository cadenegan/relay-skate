// Relay Skate — score by rotating runners through open control points.
(() => {
  const FP = 65536;
  const dist = (a,b) => Math.hypot(b.x-a.x,b.y-a.y) / FP;
  let rules, routes, map, fields;
  // Reverse breadth-first search: each cell points one step closer to the zone.
  function flow(p) {
    const w=map.width, size=w*map.height;
    const next=new Int32Array(size).fill(-1);
    const queue=new Int32Array(size);
    const start=(p.y>>16)*w+(p.x>>16);
    next[start]=start; queue[0]=start;
    let tail=1;
    for(let i=0;i<tail;i++){
      const at=queue[i];
      for(const step of [w,-w,1,-1]){
        const to=at+step;
        if(next[to]!==-1 || Math.abs(to%w-at%w)>1 || !(rules.terrainSpeed[map.terrain[to]]>0)) continue;
        next[to]=at; queue[tail++]=to;
      }
    }
    return next;
  }
  function guide(u,p,next) {
    const w=map.width, start=(u.y>>16)*w+(u.x>>16);
    let goal=start, point=p;
    for(let i=0;i<6;i++){
      goal=next[goal];
      if(goal<0 || next[goal]===goal) break;
      const x=(goal%w+0.5)*FP, y=(Math.floor(goal/w)+0.5)*FP;
      let clear=true;
      for(let j=1;j<=16;j++){
        const tile=((u.y+(y-u.y)*j/16)>>16)*w+((u.x+(x-u.x)*j/16)>>16);
        if(next[tile]<0){clear=false;break;}
      }
      if(!clear)break;
      point={x,y};
    }
    return point;
  }
  function assign(o) {
    const free = o.units.filter(u => u.alive);
    const zones = o.objectives.map((p,i)=>({p,i,slots:0}));
    while (free.length) {
      let best = -Infinity, selected, index;
      for (const z of zones) for (let j=0;j<free.length;j++) {
        const u=free[j], p=z.p;
        const d=dist(u,p);
        const stay = routes.get(u.id)===z.i ? 8 : 0;
        const value = p.weight*9 - d + stay - z.slots*140
          + (p.owner===1-o.side ? 6 : 0);
        if (value>best) {best=value;selected=z;index=j;}
      }
      const u=free.splice(index,1)[0];
      routes.set(u.id,selected.i);
      selected.slots++;
    }
  }
  globalThis.controller={
    draft: () => Array(4).fill("apc"),
    hello(h) {rules=h.rules; routes=new Map(); map=h.map; fields=h.objectives.map(flow);},
    tick(o) {
      if (!o.canMove) return {units:[]};
      if (!routes.size || o.tick%30===0) assign(o);
      const units=[];
      for (const u of o.units) {
        if (!u.alive) continue;
        const p=o.objectives[routes.get(u.id)];
        const d=dist(u,p);
        const waypoint=guide(u,p,fields[routes.get(u.id)]);
        const angle=Math.atan2(waypoint.y-u.y,waypoint.x-u.x)*2048/Math.PI;
        const delta=((angle-u.heading+10240)%4096)-2048;
        const steer=Math.round(FP*Math.max(-1,Math.min(1,delta/rules.units[u.kind].turnRate)));
        const throttle=o.canMove && d>p.radius/FP*0.72 && Math.abs(delta)<330 ? FP : 0;
        units.push({id:u.id,steer,throttle});
      }
      return {units};
    }
  };
})();
