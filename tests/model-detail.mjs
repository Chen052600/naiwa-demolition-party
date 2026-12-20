import * as T from 'three';
import assert from 'node:assert/strict';
import {makeFrog} from '../src/frog.js';
import {skyline} from '../src/skyline.js';

const scene=new T.Scene(),hero=makeFrog(scene);
const arm=hero.root.getObjectByName('grip-arm'),palm=hero.root.getObjectByName('grip-palm');
const actor={position:new T.Vector3(),yaw:.7,onGround:true,walk:0,stride:0,kick:0};
const wrist=new T.Vector3(),point=new T.Vector3(),grip=new T.Vector3();
let count=0;
for(const onGround of [true,false])for(const walk of [0,1]){
  for(const pitch of [-1.49,-.8,0,.4,1.38])for(const kick of [0,.46,1]){
    for(let frame=0;frame<16;frame++){
      Object.assign(actor,{onGround,walk,kick,stride:frame*Math.PI/8});
      hero.pose(frame*.2,actor,false,pitch,true);
      hero.root.updateMatrixWorld(true);
      assert.ok(arm.visible);
      const {position,normal}=arm.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
      const ring=arm.geometry.index.getX(2);
      wrist.setScalar(0);
      for(let i=position.count-ring;i<position.count;i++)wrist.add(point.fromBufferAttribute(position,i));
      arm.localToWorld(wrist.divideScalar(ring));
      palm.children[0].getWorldPosition(grip);
      assert.ok(wrist.distanceTo(grip)<.032,'wrist lost its grip');
      assert.ok(Math.abs(hero.dir.length()-1)<1e-6);
      count++;
    }
  }
}
actor.walk=actor.kick=0;actor.onGround=true;
hero.pose(0,actor,false,0,false);
assert.ok(!arm.visible);
let lowest=Infinity;
hero.root.updateMatrixWorld(true);
hero.root.traverseVisible(o=>{
  assert.notEqual(o,palm);
  if(!o.isMesh)return;
  const pos=o.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    lowest=Math.min(lowest,point.y);
  }
});
assert.ok(Math.abs(lowest)<.008,'floating or buried toes');
console.log(count+' grip poses, finite animated mesh, gear visibility and sole contact OK');

const box=y=>({type:'roof',live:true,bounds:new T.Box3(new T.Vector3(-9,y-.25,-9),new T.Vector3(9,y,9))});
const deck=box(4),roof=box(25),world={broken:0,parts:[deck,roof]};
const field=skyline(scene,world);field.collect();
const tex=field.uniforms.siteHeights.value;
const maxHeight=()=>tex.image.data.reduce((m,v,i)=>i%2?m:Math.max(m,v),0)*64/255;
const update=(t,full)=>scene.userData.updateSkyline(actor.position,t,1,2,3,0,full);
assert.ok(Math.abs(maxHeight()-25)<.15);
roof.live=false;world.broken++;
const version=tex.version;
update(1,false);
assert.equal(field.uniforms.detailSky.value,0);
assert.equal(tex.version,version);
update(1.1,true);
assert.equal(field.uniforms.detailSky.value,1);
assert.ok(Math.abs(maxHeight()-4)<.15);
roof.live=true;world.broken=0;update(1.11,true);
assert.ok(Math.abs(maxHeight()-25)<.15);
console.log('Skyline after removal, quality changes and immediate restoration OK');
