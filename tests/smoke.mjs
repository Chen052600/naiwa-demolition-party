import assert from 'node:assert/strict';
import * as T from 'three';
import {FX} from '../src/fx.js';
import {World,Actor} from '../src/world.js';
import {sites,buildings,stairs,STOREY,parking,passages,X,Z} from '../src/places.js';
import {campus} from '../src/campus.js';
import {makeFrog} from '../src/frog.js';
const context=new Proxy({},{get:(target,key)=>target[key]??(()=>context)});
globalThis.document={createElement:()=>({getContext:()=>context})};
const world=new World(),scene=new T.Scene();
campus(scene,world); const hero=new Actor(), frog=makeFrog(scene);
console.log(buildings.length,'buildings',world.parts.length,'breakable sections',scene.children.length,'batches');
const bad=[];
// With the entire campus installed, decorations must still leave the passages clear.
for(const gate of passages){
  const {x,z,w,levels}=gate;
  for(const dz of levels===2?[-5.966,0,5.966]:[0]){
    const from=new T.Vector3(x-w/2-6,1.26,z+dz);
    assert.equal(world.trace(from,new T.Vector3(1,0,0),w+12,.37,true).target,null,'landscape in passage');
  }
}
assert.ok(!buildings.some(b=>b[0]>X(1151)&&b[0]<X(1238)&&b[1]>Z(529)&&b[1]<Z(584)),'annex in front of third dining hall');
const lot=world.parts.filter(p=>Math.abs(p.x-parking.x)<parking.w/2&&Math.abs(p.z-parking.z)<parking.d/2);
const stops=lot.filter(p=>p.wheelStop),cars=lot.filter(p=>p.vehicle);
assert.equal(lot.filter(p=>p.type==='wood').length,0,'bench inside parking court');
assert.equal(stops.length,200);
assert.ok(cars.length>=20&&cars.length<stops.length);
const occupied=new Set();
for(const p of cars){
  const stop=stops.find(q=>Math.abs(p.x-q.x)<.12&&Math.abs(Math.abs(p.z-q.z)-2.063)<.01);
  assert.ok(stop&&!occupied.has(stop),'car outside a marked stall or double parked');
  occupied.add(stop);
  assert.ok(!lot.some(q=>p!==q&&q.solid&&q.bounds.intersectsBox(p.bounds)),'vehicle overlaps another object');
}
for(let i=-2;i<=2;i++){
  const from=new T.Vector3(parking.x-42,1,parking.z+parking.spacing*i);
  assert.equal(world.trace(from,new T.Vector3(1,0,0),84,.8,true).target,null,'obstructed parking aisle');
}
const sign=scene.children.find(m=>m.geometry?.type==='TubeGeometry'&&m.isInstancedMesh&&m.count===5);
assert.ok(sign,'five climbing wall rings');
const rings=world.parts.find(p=>p.type==='metal'&&p.visuals.length>=5&&p.deps.length===4&&p.y>16);
assert.ok(rings);
world.blast(new T.Vector3(rings.x,rings.y,rings.z),.6);
assert.equal(rings.live,false);
world.reset();assert.ok(rings.live);
console.log('Open passages, dining forecourt, five rings and',cars.length,'parked vehicles in',stops.length,'marked spaces OK');
for(let i=0;i<sites.length;i++){
  hero.spawn(i);
  const p=hero.position;
  const b=new T.Box3(new T.Vector3(p.x-.395,.02,p.z-.395),new T.Vector3(p.x+.395,2.36,p.z+.395));
  const collisions=world.parts.filter(q=>q.solid&&q.bounds.intersectsBox(b));
  if(collisions.length)bad.push([sites[i].name,collisions.map(q=>[q.type,q.x,q.z])]);
}
console.log('Blocked spawn points',JSON.stringify(bad));
for(let i=0;i<4;i++){
  hero.spawn(i);frog.pose(4,hero,false);
  assert.ok(frog.muzzle.distanceTo(hero.position)<3);
  for(let j=0;j<265;j++)hero.walkStep(world,1/60,0,1,false);
  assert.ok((i===1?hero.position.x-sites[i].pin[0]:hero.position.z-sites[i].pin[1])<-5,'gate '+i+' obstructed');
}
for(const [i,site] of sites.entries()){
  if(['校门','风景'].includes(site.category))continue;
  hero.spawn(i);
  const stair=stairs.find(s=>s.b[5]===site.name);
  if(stair){
    for(let j=0;j<Math.ceil((stair.length+7)/8.6*90);j++)hero.walkStep(world,1/90,0,1,false);
    assert.ok(hero.position.z<stair.z-1&&Math.abs(hero.position.y-STOREY)<.02,site.name+' upstairs '+hero.position.toArray());
    for(let j=0;j<Math.ceil((stair.length+8)/8.6*90);j++)hero.walkStep(world,1/90,0,-1,false);
    assert.ok(hero.position.z>stair.z+stair.length&&hero.position.y<.03,site.name+' downstairs '+hero.position.toArray());
    continue;
  }
  const o=hero.position.clone().add(new T.Vector3(0,1.8,0)),dir=new T.Vector3(-Math.sin(site.yaw),0,-Math.cos(site.yaw));
  const {target,point}=world.trace(o,dir,12);
  // Check the offset shoulder camera as well as the centre of the approach.
  const right=new T.Vector3(Math.cos(site.yaw),0,-Math.sin(site.yaw));
  const origin=hero.position.clone().setY(2.37);
  const view=dir.clone().multiplyScalar(Math.cos(hero.pitch)).setY(Math.sin(hero.pitch));
  const boom=view.clone().multiplyScalar(-6.7).addScaledVector(right,1.37);
  const cameraHit=world.trace(origin,boom.clone().normalize(),boom.length(),.164,true);
  const lens=origin.clone().addScaledVector(boom,Math.max(4.42,cameraHit.length)/boom.length());
  const reticle=world.trace(lens,view,20).target;
  if(!reticle?.facade)bad.push([site.name,'initial reticle',reticle?.type]);
  if(target?.type!=='glass')bad.push([site.name,'facade',target?.type]);
  const n=world.blast(point,4.03);
  for(let j=0;j<90;j++)world.step(1/60);
  assert.ok(n>0&&world.broken+world.skin.slots.size>=n,site.name+' damage');
  assert.ok(world.skin.slots.size,site.name+' should have a partial opening');
  for(const [part,{mesh}] of world.skin.slots){
    assert.ok(part.live&&part.cut&&mesh.visible&&mesh.geometry.getAttribute('position').count>0);
    assert.ok(mesh.castShadow&&part.cut.strips.length);
  }
  for(let j=0;j<85;j++)hero.walkStep(world,1/60,0,1,false);
  if(hero.position.distanceTo(o)<=11.5)bad.push([site.name,'entry']);
  world.reset();assert.ok(!world.parts.some(p=>!p.live||p.cut));assert.equal(world.skin.slots.size,0);
}
console.log('intersections',JSON.stringify(bad));assert.equal(bad.length,0);
console.log('Verified',sites.length,'spawns, 4 gates, wall openings & resets');

// Exercise the full simulation including moving instances and visual reset.
const camera=new T.PerspectiveCamera(),fx=new FX(scene,world,{play(){}});
fx.player=hero.position;
const group=world.groups.find(g=>g.parts.length>240&&g.bases[0].facade);
const base=group.bases[0],front=group.bases.find(p=>p.type==='glass')||base;
const center=p=>new T.Vector3(p.x,p.y,p.z);
fx.explode(center(front));
assert.ok(fx.fracture.pieces.length>0&&fx.fracture.edges.fragments.size);
for(let j=0;j<25;j++)fx.update(1/60,hero.position,camera);
assert.ok(fx.fracture.loose.length>0,'a floor should be visibly falling');
assert.ok(fx.fracture.edges.bar.count>0);
world.reset();fx.reset();
assert.equal(fx.fracture.loose.length,0);assert.equal(world.pending.length,0);
const verifyMatrices=()=>{
  for(const b of scene.children)if(b.isInstancedMesh&&b.userData.range){
    const m=new T.Matrix4();
    for(let i=0;i<b.count;i++){
      b.getMatrixAt(i,m);assert.ok(Number.isFinite(m.elements[12])&&m.determinant()!==0,'broken or hidden after restore');
    }
  }
};
verifyMatrices();
// North/south and rotated gate lettering and their masonry use the same cut.
// Shoot each type at game radius, check the remaining edge and reset it.
for(const [gate,kind] of [['正南门','pier'],['正南门','roof'],['正南门','wall'],
    ['东门','wall'],['东门','pier'],['东门','glass'],['东门','roof'],
    ['西南门','wall'],['西南门','pier'],['西门','pier'],['西门','roof']]){
  const parts=world.parts.filter(p=>p.gate===gate&&p.type===kind);
  const p=parts.sort((a,b)=>b.w*b.d-a.w*a.d)[0];
  const point=center(p),normal=p.faceAxis==='z'?'x':p.faceAxis==='x'?'z':'y';
  point[normal]=p.bounds.max[normal];
  const ray=new T.Vector3();ray[normal]=-1;
  const start=point.clone().addScaledVector(ray,-.064);
  const trace=()=>world.trace(start,ray,.23).target;
  assert.ok(trace()===p,gate+' '+kind+' before');
  fx.explode(point);
  assert.ok(p.live&&p.cut?.mesh&&p.cut.segments.length>8,gate+' '+kind+' partial');
  assert.ok(p.cut.remaining>0&&p.cut.remaining<1&&trace()!==p,gate+' '+kind+' blocked');
  const old=p.cut.remaining;
  const q=point.clone();
  q[p.h>Math.max(p.w,p.d)?'y':p.cut.axis]+=1.21;
  fx.explode(q);
  assert.ok(!p.live||p.cut.remaining<old,gate+' '+kind+' second');
  world.reset();fx.reset();
  assert.ok(!p.cut&&p.live&&trace()===p&&world.skin.slots.size===0,gate+' '+kind+' reset');
}
const hip=world.parts.find(p=>p.grade?.mesh);
for(let i=0;i<2;i++){
  world.blast(center(hip),1.19);
  const g=hip.grade.mesh.geometry;
  assert.ok(hip.live&&hip.cut?.deck&&g.attributes.cutSlot.getZ(0)===hip.cut.slot);
  world.reset();
  assert.ok(g.attributes.cutSlot.getZ(0)===0&&!hip.cut);
}
verifyMatrices();
console.log('All 4 gates, 11 component types / orientations, repeated hip mesh cuts and reset OK');
for(const p of group.bases){
  if(!p.live)continue;
  fx.explode(center(p));fx.update(.04,hero.position,camera);
}
assert.equal(group.falling,true);
for(let j=0;j<360;j++)fx.update(1/60,hero.position,camera);
const rubble=fx.fracture.pieces.filter(p=>p.asleep);
assert.equal(group.parts.filter(p=>p.live).length,0,'floating pieces remain');
assert.equal(fx.fracture.loose.length,0);
assert.ok(fx.fracture.pieces.length<=1700&&rubble.length>0,'rubble should settle');
const old=rubble[0];fx.fracture.pulse(old.p.clone(),4.03);assert.equal(old.asleep,false);
world.reset();fx.reset();verifyMatrices();
for(const p of [fx.fracture.rock,fx.fracture.edges.rock,fx.fracture.edges.bar,fx.fire.mesh])assert.equal(p.count,0);
assert.equal(world.broken,0);assert.equal(fx.marks.length,0);
console.log('Mid-collapse restore, full collapse, sustained rubble, second impact & clean restoration OK');
const original=scene.children.length;
const panels=world.parts.filter(p=>p.facade&&p.type==='wall'&&p.y>4);
for(let i=0;i<panels.length&&world.skin.slots.size<160;i+=29)world.blast(center(panels[i]),.93);
assert.ok(world.skin.slots.size>=160,'insufficient partial wall damage');
assert.equal(new Set([...world.skin.slots.values()].map(it=>it.index)).size,world.skin.slots.size);
for(const {mesh} of world.skin.slots.values())assert.ok(mesh.parent===scene);
assert.ok(world.skin.tex.image.height>=256);
world.reset();
assert.equal(scene.children.length,original);
assert.equal(world.skin.slots.size,0);
for(const b of scene.children){
  const slots=b.geometry?.getAttribute('cutSlot');
  if(slots)for(let i=0;i<slots.count;i++)assert.equal(slots.getZ(i),0,'mask survived restoration');
}
verifyMatrices();
console.log('Damage atlas expansion, unique slots, geometry cleanup and intact matrices OK');
