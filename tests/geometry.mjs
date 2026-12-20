import assert from 'node:assert/strict';
import {Vector3,Scene} from 'three';
import {World,Actor,incline,surface} from '../src/world.js';
import {advanceDebris} from '../src/fracture.js';
import {Art} from '../src/art.js';
import {school} from '../src/buildings.js';
import {BAY,STOREY,buildings,plans,sites,X,Z,UNIT,provisional} from '../src/places.js';
import {checkAccess,checkSheets} from './levels.mjs';
import {inspectJoins} from './joins.mjs';
import {roads} from '../src/layout.js';

const V=Vector3,down=new V(0,-1,0),up=new V(0,1,0);
const near=(a,b,s)=>assert.ok(Math.abs(a-b)<.0001,s+' '+a+' != '+b);
function checkCut(turn){
  const w=new World(),p=w.add(0,STOREY*.5,0,turn?.76:BAY,STOREY,turn?BAY:.76);
  p.facade=true;
  const pos=(x,y,z=0)=>new V(turn?z:x,y,turn?x:z);
  const through=(x,y)=>w.trace(pos(x,y,2),pos(0,0,-1),4).target;
  const first=pos(-.45,2,.42);
  assert.equal(w.blast(first,1.035),1);
  assert.ok(p.live&&p.cut&&p.cut.remaining>.5);
  assert.equal(through(-.45,2),null);
  assert.equal(through(.95,2),p);
  assert.equal(through(-.45,3.5),p);
  assert.equal(through(.39,2.91),p);
  const contour=new Set(p.cut.segments.map(([a])=>a[p.cut.axis].toFixed(2)));
  assert.ok(contour.size>15,'broken outline cannot be a single square');
  const before=p.cut.remaining;
  assert.equal(w.blast(first,1.035),0,'identical hit cannot farm debris');
  w.blast(pos(.89,2.22,.405),1.16);
  assert.equal(through(.95,2),null);
  assert.equal(through(-.45,2),null);
  assert.ok(p.cut.remaining<before);
  assert.equal(through(0,.19),p);
  w.reset();assert.equal(through(-.45,2),p);
  const player=new Actor();
  player.position.copy(pos(0,0,3));player.yaw=turn?Math.PI/2:0;
  w.blast(pos(0,1.07,.41),.62);
  for(let j=0;j<40;j++)player.walkStep(w,1/90,0,1,false);
  assert.ok(player.position[turn?'x':'z']>.7,'a small chip should block a player');
  w.blast(pos(.1,1.17,.41),2.085);
  assert.ok(p.live&&p.cut,'traversal should not require deleting the entire bay');
  for(let j=0;j<55;j++)player.walkStep(w,1/90,0,1,false);
  assert.ok(player.position[turn?'x':'z']<-1.3,'traversal failed');
}
checkCut(false);checkCut(true);
console.log('Non-square, cumulative, reversible wall cuts on both axes, small / large player apertures OK');

for(const dt of [1/144,1/60,1/24,1/10])for(const angle of [0,.36,-.38]){
  for(const kind of ['rock','bars'])for(const size of [.12,.68,1.13]){
    const w=new World(),p=w.add(0,4,0,10,.18,11,angle?'roof':'slab');
    if(angle)incline(p,angle,0);
    const b={p:new V(1.6,19,0),v:new V(-1.4,-4,.33),t:0,kind,size,spin:1.64};
    const bump=[];
    let last=-1;
    for(let j=0;j<Math.ceil(4/dt);j++){
      advanceDebris(w,b,dt);
      if(last<0&&b.v.y>0)bump.push(b.v.y);
      last=b.v.y;
    }
    assert.ok(b.asleep&&b.support===p,'did not sleep on deck '+[angle,dt,kind,size,b.p.y]);
    assert.ok(bump.length<=2);
    for(let i=1;i<bump.length;i++)assert.ok(bump[i]<bump[i-1]);
    const pos=b.p.clone();
    for(let j=0;j<500;j++)advanceDebris(w,b,dt);
    assert.deepEqual(b.p,pos);assert.equal(b.v.lengthSq(),0);
    w.break(p,()=>{},false);advanceDebris(w,b,dt);
    assert.equal(b.asleep,false);assert.ok(b.p.y<pos.y);
    for(let j=0;j<Math.ceil(3/dt);j++)advanceDebris(w,b,dt);
    assert.ok(b.asleep&&b.p.y<.5&&!b.support);
  }
}
console.log('72 debris cases on floors / inclined roofs at 10, 24, 60, 144 Hz; stable for 500 frames then support loss OK');

const ctx=new Proxy({},{get:(target,key)=>target[key]??(()=>ctx)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const world=new World(),art=new Art(new Scene(),world);
const sections=school(art);
assert.equal(new Set(sites.map(s=>s.name)).size,sites.length);
assert.equal(sections.length,buildings.length);
assert.equal(world.groups.length,plans.length);
assert.equal(world.groups.flatMap(g=>g.parts).length,world.parts.length);
assert.equal(new Set(world.groups.flatMap(g=>g.parts)).size,world.parts.length);
assert.ok(UNIT>.5&&roads[3][2]>=14);
const byName=name=>sites.find(s=>s.name===name);
for(const [name,u,v,category] of [
  ['教学楼 A',1146.5,640.5,'教学楼'],['教学楼 B',1104.5,697,'教学楼'],
  ['H12 公寓',1602,869.5,'公寓'],['第五餐厅',1635.5,922.5,'餐厅'],
  ['F',1431.5,739,'教学楼'],['综合区',1369.5,850,'教学楼']
]){
  const site=byName(name);
  assert.equal(site.category,category);
  near(site.pin[0],X(u),name+' x');near(site.pin[1],Z(v),name+' z');
  assert.equal(provisional(name),false);
}
assert.equal(sites.filter(s=>s.name.startsWith('H12 ')).length,1);
const ne=[1,2,3,4,5,7,8].map(i=>byName('H'+i+' 公寓'));
assert.ok(ne.every(p=>p&&!provisional(p.name)));
const [[x1,z1],[x2,z2],[x3,z3],[x4,z4],[x5,z5],[x7,z7],[x8,z8]]=ne.map(p=>p.pin);
assert.ok(x1<x3&&x2<x4&&x4<x7&&x5<x8);
assert.ok(z1<z2&&z3<z4&&z4<z5&&z7<z8);
assert.equal(byName('H6 公寓'),undefined);
assert.ok(provisional(byName('东北角公寓').name));
assert.equal(sites.filter(s=>s.name.startsWith('H7 ')).length,1);
assert.ok(byName('D').pin[1]<byName('E').pin[1]);
const oldCourt=new V(X(1596.5),2,Z(572.5));
assert.ok(!world.parts.some(p=>p.bounds.containsPoint(oldCourt)),'old H12 collision beneath H6');
assert.ok(world.groups.find(g=>g.name==='H12 公寓').parts.length>world.groups.find(g=>g.name==='第五餐厅').parts.length);
console.log('A / B, H12, fifth dining hall and updated site names OK');
// Inspect every roof under equipment cabinets as well. The final hall test
// below uses the complete scene, including its walls and fittings.
const roofs=new World();
for(const [key,parts] of world.cells)roofs.cells.set(key,parts.filter(p=>p.type==='roof'));
roofs.tick=1e7;
inspectJoins(world,roofs);
checkAccess(world);checkSheets();
const footprints=buildings.map(([x,z,n,d,,,yaw])=>{
  const turn=Math.abs(Math.sin(yaw))>.5;
  return [x,z,(turn?d-1:n)*BAY,(turn?n:d-1)*BAY];
});
let samples=0;
for(const [i,[x,z,w,h]] of footprints.entries()){
  const g=sections[i],id=g.name||'annex '+i;
  for(const [k,[u,v,b,d]] of [...roads,...footprints.slice(0,i)].entries()){
    const penetration=Math.min((w+b)/2-Math.abs(u-x),(h+d)/2-Math.abs(v-z));
    assert.ok(penetration<.001,id+' overlaps '+(k<roads.length?'road '+k:'building '+(k-roads.length))+' by '+penetration);
  }
  const roof=g.parts.filter(p=>p.type==='roof');
  assert.ok(roof.length>0,id+' has no physical roof');
  for(const p of roof){
    assert.ok(p.deps.length>0);
    if(p.grade?.tris)for(const [a,b,c] of p.grade.tris){
      const u=(a.x+b.x+c.x)/3,v=(a.z+b.z+c.z)/3;
      const high=surface(p,u,v),y=(a.y+b.y+c.y)/3;
      if((a.x-b.x)*(a.z-c.z)===(a.z-b.z)*(a.x-c.x))continue;
      assert.ok(Math.min(Math.abs(high-y),Math.abs(high-p.h-y))<.0001,id+' sloped roof mesh differs from collision');
    }
    for(const [u,v] of [[0,0],[.431,.376],[-.426,.281],[.469,-.422],[-.463,-.475]]){
      const a=p.x+u*p.w,b=p.z+v*p.d,y=surface(p,a,b);
      const q=roofs.trace(new V(a,y+.075,b),down,.3);
      assert.equal(q.target?.type,'roof',id+' roof top missing');
      near(q.point.y,y,id+' roof');
      const below=roofs.trace(new V(a,y-p.h-.035,b),up,.16);
      assert.ok(below.target===p,id+' roof underside missing');
      near(below.point.y,y-p.h,id+' underside');
      assert.equal(world.landing(a,b,y+.1,y-.05),p,id+' debris contact');
      samples++;
    }
  }
  for(let j=0;j<9;j++)for(let k=0;k<9;k++){
    const a=x+((j+.5)/9-.5)*w,b=z+((k+.5)/9-.5)*h;
    if(buildings[i][7]===8&&Math.hypot((a-x)/w,(b-z)/h)>.491)continue;
    assert.ok(roof.some(p=>p.bounds.min.x<=a+.001&&p.bounds.max.x>=a-.001&&p.bounds.min.z<=b+.001&&p.bounds.max.z>=b-.001),id+' roof gap');
  }
}
console.log(buildings.length,'footprints clear of roads and each other;',samples,'roof surface probes');
const gym=world.groups.find(g=>g.name==='体育馆');
const [x,z]=sites.find(s=>s.name===gym.name).pin;
const peak=world.trace(new V(x+.84,65,z+.85),down,68);
assert.ok(peak.target?.grade&&peak.target.type==='roof');
assert.ok(peak.point.y>world.trace(new V(x+.84,65,z+UNIT*28.6),down,68).point.y+2.5);
const below=world.trace(new V(x+.84,2,z+.85),up,45);
assert.ok(below.target===peak.target,'ceiling must match roof without hidden storeys');
near(below.point.y,peak.point.y-peak.target.h,'vault thickness');
const player=new Actor();player.position.copy(peak.point);player.position.y+=1.9;player.onGround=false;
for(let i=0;i<65;i++)player.walkStep(world,1/90,0,0,false);
assert.ok(player.onGround);near(player.position.y,peak.point.y,'standing on vault');
for(let i=0;i<145;i++)player.walkStep(world,1/90,0,1,false);
assert.ok(player.position.z<z-11&&player.position.y>12.6);
world.blast(peak.point,2.3);
assert.ok(peak.target.live&&peak.target.cut?.deck,'partial breach must preserve the arch');
assert.ok(world.trace(peak.point.clone().addScaledVector(up,2),down,6).target===null);
world.reset();assert.equal(peak.target.live,true);
assert.equal(world.trace(new V(x+.84,65,z+.85),down,68).target,peak.target);
console.log('Sports hall interior, roof traversal, fracture and rebuild OK');
