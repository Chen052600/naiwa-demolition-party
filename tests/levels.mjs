import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {Actor,World,surface,incline} from '../src/world.js';
import {advanceDebris} from '../src/fracture.js';
import {bridges,buildings,STOREY} from '../src/places.js';

const down=new V(0,-1,0),up=new V(0,1,0);
export function checkAccess(world){
  const b=name=>buildings.find(w=>w[5]===name);
  assert.equal(bridges.length,2);
  for(const {a,b:other,x,start,end,z,w,levels} of bridges){
    assert.deepEqual(levels,[1,2,3]);
    assert.equal(a[1],other[1]);
    for(const y of [1.5,STOREY*4+1.5])
      assert.equal(world.trace(new V(x,y,z),new V(1,0,0),w*.45).target,null);
    for(let level=1;level<=3;level++)for(const dir of [1,-1]){
      const actor=new Actor(),y=STOREY*level;
      actor.position.set((dir>0?start:end)-dir*1.9,y,z);actor.yaw=-Math.PI/2*dir;
      for(let j=0;j<Math.ceil((w+4.8)/8.6*90);j++)actor.walkStep(world,1/90,0,1,false);
      assert.ok(Math.abs(actor.position.y-y)<.01&&(actor.position.x-(dir>0?end:start))*dir>1,
        a[5]+' bridge crossing floor '+(level+1)+' '+actor.position.toArray());
    }
  }
  for(const i of [1,2,3])assert.ok(b('教学楼 K'+i).plan.wings.every(w=>w[4]===8));
  for(const i of [12,13,14,15,16])assert.ok(b('H'+i+' 公寓').plan.wings.every(w=>w[4]===10));
  assert.equal(b('第五餐厅')[4],1);
  const escalators=world.parts.filter(p=>p.transport);
  assert.equal(escalators.length,4);
  for(const p of escalators){
    const actor=new Actor(),dir=Math.sign(p.transport),start=p.x-dir*(p.w*.5-.08);
    actor.position.set(start,surface(p,start,p.z),p.z);
    for(let j=0;j<Math.ceil((p.w+1)/Math.abs(p.transport)*90);j++)actor.walkStep(world,1/90,0,0,false);
    const target=STOREY*(p.flight+(dir<0?1:0));
    assert.ok((actor.position.x-p.x)*dir>=p.w*.5&&Math.abs(actor.position.y-target)<.03,
      'Moving stair '+p.flight+' '+dir+' '+actor.position.toArray()+' vs '+target);
    const dx=actor.position.x;
    for(let j=0;j<90;j++)actor.walkStep(world,1/90,0,0,false);
    assert.ok(Math.abs(actor.position.x-dx)<.001,'must stop on landing');
  }
  console.log('12 bridge traversals over 3 floors and both directions on both escalator flights OK');
}
export function checkSheets(){
  for(const kind of ['slab','roof','slope']){
    const w=new World(),p=w.add(0,6,0,8,.217,8,kind==='slab'?'slab':'roof');
    if(kind==='slope')incline(p,.33,-.18);
    p.deck=kind==='slab';
    const center=new V(0,surface(p,0,0),0),hit=(x,z,dir)=>w.trace(new V(x,6-dir.y*3,z),dir,5).target;
    const rock={p:new V(0,10,0),v:new V(),t:0,size:.38,spin:.08,kind:'rock'};
    for(let j=0;j<180;j++)advanceDebris(w,rock,1/60);
    assert.ok(rock.asleep&&rock.support===p);
    assert.equal(w.blast(center,1.58),1);
    assert.ok(p.live&&p.cut?.deck&&p.cut.segments.length>30);
    assert.equal(w.blast(center,1.58),0);
    for(const dir of [up,down]){
      assert.equal(hit(0,0,dir),null);assert.equal(hit(2.5,0,dir),p);
    }
    const side=new V(1,p.grade?.x||0,0).normalize();
    const edge=w.trace(new V(0,6,0),side,3);
    assert.ok(edge.target===p&&edge.length>1&&edge.length<2.3);
    assert.equal(w.landing(0,0,9,4),null);
    assert.ok(w.landing(-3,1,9,4)===p);
    for(let j=0;j<150;j++)advanceDebris(w,rock,1/60);
    assert.ok(rock.asleep&&!rock.support&&rock.p.y<.5);
    for(const x of [0,2.5]){
      const actor=new Actor();actor.position.set(x,9,0);
      for(let j=0;j<150;j++)actor.walkStep(w,1/90,0,0,false);
      assert.ok(Math.abs(actor.position.y-(x?surface(p,x,0):0))<.01);
    }
    assert.equal(w.blast(new V(1.9,surface(p,1.9,0),0),1.35),1);
    assert.equal(hit(2.5,0,down),null);assert.equal(hit(0,0,down),null);
    assert.ok(hit(-2.5,0,down)===p);
    w.reset();assert.ok(hit(0,0,down)===p&&!p.cut);
  }
  console.log('Deck aperture, rim, traversability, repeated hits, sleeping rubble and restore OK');
}
