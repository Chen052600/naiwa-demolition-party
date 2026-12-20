import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {Actor} from '../src/world.js';
import {BAY,STOREY,plans,placeName,passages} from '../src/places.js';

// Test the resulting colliders as well as the plan. A painted rectangle or a
// link on selected floors would satisfy an outline check but fail traversal.
export function inspectJoins(world,roofs){
  const get=name=>plans.find(p=>p.name===name);
  const connected=plans.filter(p=>p.wings.length>1);
  for(const name of ['教学楼 K1','教学楼 K2','H17 公寓','H3 公寓','H4 公寓','H5 公寓',
    'H7 公寓','H12 公寓','H13 公寓','H14 公寓','A1 公寓','A3 公寓','A5 公寓','A8 公寓']){
    const p=get(name);
    assert.deepEqual(p.outlines.map(loop=>loop.length),[6],name+' must be L-shaped');
    assert.ok(p.seams.every(e=>e.levels===p.wings[0][4]),name+' return not full height');
  }
  for(const name of ['橘苑公寓','玉苑公寓','H1 公寓','H2 公寓']){
    const p=get(name);
    assert.deepEqual(p.outlines.map(loop=>loop.length),[12],name+' must be H-shaped');
    const [mid,left,right]=p.wings.map(w=>w.rect).sort((a,b)=>a.h-b.h);
    assert.ok([left,right].every(r=>r.v<mid.v&&r.v+r.h>mid.v+mid.h),name+' missing recess');
  }
  assert.equal(get('综合区').outlines.length,2,'open court');
  assert.equal(get('第五餐厅').wings.length,1,'the fifth dining hall is detached');
  assert.equal(get('教学楼 K3').wings.length,1);
  const dorm=get('H17 公寓'),hall=get('礼堂');
  assert.ok(dorm.wings.length===2&&dorm.wings.every(w=>w[4]===8&&w[8]==='公寓'));
  assert.ok(hall.wings.length===1&&hall.wings[0][7]===14&&hall.wings[0][1]<dorm.wings[0][1]);
  assert.equal(get('综合区').wings.length,4);
  const down=new V(0,-1,0),actor=new Actor();
  assert.equal(passages.length,3);
  let portals=0;
  for(const {x,z,w,d,levels} of passages){
    const lanes=levels===1?[0]:[-4.66*BAY/3.3,0,4.66*BAY/3.3];
    for(const offset of lanes)for(const s of [-1,1]){
      const from=new V(x-s*(w/2+3),1.66,z+offset);
      assert.ok(!world.trace(from,new V(s,0,0),w+6).target,'blocked passage');
      const overhead=world.trace(new V(x,.1,z+offset),new V(0,1,0),12);
      assert.ok(overhead.target?.deck&&Math.abs(overhead.point.y-levels*STOREY)<.36);
      actor.position.copy(from).setY(0);actor.v.set(0,0,0);actor.yaw=-s*Math.PI/2;actor.onGround=true;
      for(let tick=0;tick<(w+7)*90/8.6;tick++)actor.walkStep(world,1/90,0,1,false);
      assert.ok(s*(actor.position.x-x)>w/2+2&&actor.onGround,'passage walk failed');
    }
  }
  let seamCount=0,walks=0,rays=0,faces=0;
  for(const {name,wings,seams,outlines} of connected){
    const frame=world.groups.find(g=>g.name===name);
    assert.equal(frame.parts.filter(p=>p.joint&&!p.portal).length,seams.reduce((sum,e)=>sum+e.levels,0),name+' missing header');
    for(const b of wings)assert.equal(placeName(b[0],b[1]),b[5]||b.sectionName||name,name+' incorrect location on return');
    const seen=new Set([wings[0]]);
    for(const b of seen)for(const e of seams){
      if(e.a===b)seen.add(e.b);
      if(e.b===b)seen.add(e.a);
    }
    assert.equal(seen.size,wings.length,name+' detached wing');
    // Check the complete ground-floor shell, including the old bridge mouths.
    for(const loop of outlines)for(let i=0;i<loop.length;i++){
      const [x,z]=loop[i],[u,v]=loop[(i+1)%loop.length];
      const dx=Math.sign(u-x),dz=Math.sign(v-z),distance=Math.hypot(u-x,v-z);
      for(let k=.5*BAY;k<distance;k+=BAY){
        const o=new V(x+k*dx+dz*1.8,1.4,z+k*dz-dx*1.8);
        const hit=world.trace(o,new V(-dz,0,dx),2.1);
        if(passages.some(p=>p.b.plan.name===name&&Math.abs(o.z-p.z)<p.d/2&&Math.abs(Math.abs(x-p.x)-p.w/2)<.01)){
          assert.ok(!hit.target,'sealed through passage');portals++;continue;
        }
        assert.ok(hit.target?.facade,name+' missing exterior at '+[o.x,o.z]);faces++;
      }
    }
    for(const e of seams){
      const {x,z,a,b,dx,dz,levels}=e;
      const end=new V(dx,0,dz),label=name+' '+[x,z].map(v=>v.toFixed(2));
      const court=a[7]===9||b[7]===9;
      seamCount++;
      for(const r of [-.33,0,.33]){
        const mid=new V(x+dz*r*BAY,0,z-dx*r*BAY);
        const skin=[];
        for(const side of [-1,1]){
          const probe=mid.clone().addScaledVector(end,side*.012);
          const top=roofs.trace(probe.clone().setY(80),down,81);
          assert.ok(top.target?.type==='roof',label+' uncovered roof');
          skin.push(top.point.y);
          for(let l=1;l<levels&&!court;l++){
            const y=l*STOREY;
            const hit=world.landing(probe.x,probe.z,y+.05,y-.05);
            assert.ok(hit?.deck,label+' missing floor '+l);
          }
        }
        if(a[4]===b[4])assert.ok(Math.abs(skin[0]-skin[1])<.015,label+' roof step');
        for(let l=0;l<levels;l++){
          const ray=mid.clone().setY(l*STOREY+1.56).addScaledVector(end,-1.38);
          const hit=world.trace(ray,end,2.76);
          assert.ok(!hit.target,label+' floor '+l+' blocked by '+hit.target?.type);
          rays++;
        }
      }
      // The arena is intentionally double height beside its upper gallery.
      for(let l=0;l<(court?1:levels);l++)for(const dir of [-1,1]){
        actor.position.set(x,l*STOREY+(l?.002:0),z).addScaledVector(end,-dir*1.25);
        actor.v.set(0,0,0);actor.onGround=true;actor.yaw=Math.atan2(-dx*dir,-dz*dir);
        for(let tick=0;tick<34;tick++)actor.walkStep(world,1/90,0,1,false);
        const moved=dir*((actor.position.x-x)*dx+(actor.position.z-z)*dz);
        assert.ok(moved>1&&actor.onGround&&Math.abs(actor.position.y-l*STOREY)<.01,label+' walk failed '+[l,dir,moved,actor.position.y]);
        walks++;
      }
    }
  }
  assert.equal(portals,12,'both ends of six open bays');
  // A direct hit at an internal floor junction must remove the real panels
  // on both sides. Rebuilding must restore both wings and their shared beam.
  for(const name of ['教学楼 K2','玉苑公寓','H1 公寓']){
    const e=get(name).seams[2];
    const start=new V(e.x,STOREY+1.8,e.z);
    const dir=new V(e.dx,0,e.dz);
    const panels=[-1,1].map(s=>world.trace(start.clone().addScaledVector(dir,s*.4),down,3).target);
    assert.ok(panels.every(p=>p?.deck)&&panels[0]!==panels[1]);
    const joint=world.groups.find(g=>g.name===name).parts.find(p=>p.joint&&p.y<STOREY&&Math.abs(p.x-e.x)+Math.abs(p.z-e.z)<.01);
    assert.ok(joint&&joint.deps.length===2&&joint.deps.every(p=>p.facade));
    world.blast(new V(e.x,STOREY,e.z),1.45);
    assert.ok(!joint.live&&panels.every(p=>p.live&&p.cut?.deck));
    for(const side of [-1,1])assert.equal(world.trace(start.clone().addScaledVector(dir,side*.4),down,3).target,null);
    world.reset();
    assert.ok(joint.live&&panels.every(p=>p.live&&!p.cut));
  }
  console.log(connected.length,'continuous plans,',seamCount,'joined bays,',rays,'interior rays,',walks,'crossings,',faces,'exterior probes');
}
