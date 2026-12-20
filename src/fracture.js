import {intact} from './breach.js';
import * as T from 'three';
import {canvasTexture} from './art.js';
import {Edges,soot,rubbleFinish} from './edges.js';
import {rng,clamp,surface} from './world.js';

const V=T.Vector3,R=Math.random,PI=Math.PI,at=new T.Object3D(),color=new T.Color();
const mat=new T.Matrix4(),pivot=new T.Matrix4();
function batch(scene,geo,material,n){
  const m=new T.InstancedMesh(geo,material,n);
  m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(m);return m;
}
function stamp(m,c){
  if(m.count>=m.instanceMatrix.count)return;
  at.updateMatrix();m.setMatrixAt(m.count,at.matrix);m.setColorAt(m.count++,color.set(c));
}
function texture(){
  const random=rng(108);
  return canvasTexture(256,256,c=>{
    const g=c.createRadialGradient(128,128,12,128,128,123);
    g.addColorStop(0,'#fffee7e0');g.addColorStop(.42,'#d5d1c188');g.addColorStop(1,'#908c8500');
    c.fillStyle=g;c.fillRect(0,0,256,256);
    for(let i=0;i<240;i++){
      const a=random()*2*PI,d=random()*91,r=5+random()*27;
      const x=128+d*Math.sin(a),y=128+d*Math.cos(a);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(248,240,216,'+(random()*.49)+')');g.addColorStop(1,'#a3a9aa00');
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
}
function crack(){
  const random=rng(458);
  return canvasTexture(384,384,c=>{
    const g=c.createRadialGradient(192,192,3,192,192,190);
    g.addColorStop(0,'#301f14b3');g.addColorStop(.7,'#44272347');g.addColorStop(1,'#43291c00');
    c.fillStyle=g;c.fillRect(0,0,384,384);
    for(let i=0;i<14;i++){
      const a=i*2*PI/14;
      let x=192,y=192;
      for(let k=0;k<11;k++){
        const dir=a+random()*.96-.48,dx=Math.sin(dir)*16,dy=Math.cos(dir)*16;
        c.strokeStyle='#27191db9';c.lineWidth=3.7-k*.3;c.beginPath();
        c.moveTo(x,y);x+=dx;y+=dy;c.lineTo(x,y);
        if(random()<.3){c.lineTo(x-dy*.62,y+dx);c.lineTo(x-dy*.74+dx,y+dx*1.51+dy);}
        c.stroke();
      }
    }
  });
}
// Sweep the foot of a piece over short steps. Contact never adds energy,
// and support loss is checked even for sleeping pieces.
export function advanceDebris(world,b,dt){
  if(b.asleep){
    if(!b.support||(b.support.live&&intact(b.support,b.p.x,b.p.z)))return true;
    b.asleep=false;b.contacts=0;b.support=null;
  }
  const foot=b.size*(b.kind==='rock'?.216:.07)+.042;
  const steps=Math.max(1,Math.ceil(dt*90)),step=dt/steps;
  for(let i=0;i<steps;i++){
    const from=b.p.y-foot,oldX=b.p.x,oldZ=b.p.z;
    b.t+=step;b.v.y-=22.7*step;
    b.p.addScaledVector(b.v,step);
    const to=b.p.y-foot;
    if(b.v.y>0)continue;
    const support=b.kind==='shards'?null:world.landing(b.p.x,b.p.z,from,to,oldX,oldZ);
    if(!support&&to>0)continue;
    if(b.kind==='shards'||b.kind==='glass')return false;
    b.p.y=foot+(support?surface(support,b.p.x,b.p.z):0);
    const rebound=-b.v.y*(support?.165:.225);
    b.contacts=(b.contacts||0)+1;
    if(rebound<.86||b.contacts>=3){
      b.support=support;b.asleep=true;b.v.set(0,0,0);break;
    }
    b.v.y=rebound;b.v.x*=.46;b.v.z*=.46;
  }
  return true;
}
// A game-only breakage model. Intact meshes are reused briefly as falling pieces,
// then exchanged for smaller, pooled fragments. There is no real structural simulation.
export class Fracture{
  constructor(scene,world,audio){
    this.scene=scene;this.world=world;this.audio=audio;
    this.pieces=[];this.loose=[];this.clouds=[];this.scars=new Map();this.rumble=0;
    const rock=new T.DodecahedronGeometry(.66,0);
    const pos=rock.getAttribute('position');
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const m=.81+.25*Math.sin(x*12+y*9.3+z);
      pos.setXYZ(i,x*m+y*.18,y*m,z*m);
    }
    rock.computeVertexNormals();
    this.edges=new Edges(scene,rock);this.ash=soot();
    this.rock=batch(scene,rock,rubbleFinish(),1800);
    this.rock.castShadow=this.rock.receiveShadow=true;
    this.glass=batch(scene,new T.TetrahedronGeometry(.82),new T.MeshPhongMaterial({specular:0xf8ffff,shininess:38}),490);
    this.bars=batch(scene,new T.BoxGeometry(),new T.MeshLambertMaterial(),345);
    this.dust=batch(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture(),depthWrite:false,transparent:true,opacity:.58}),146);
    this.dust.renderOrder=5;
    this.shards=batch(scene,new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffde79}),205);
    this.burnMap=crack();
    this.scorch=batch(scene,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:this.burnMap,transparent:true,depthWrite:false,side:T.DoubleSide}),180);
    this.flash=new T.PointLight(0xff8933,0,14,1.5);scene.add(this.flash);
  }
  puff(origin,amount,scale=1){
    for(let i=0;i<amount;i++){
      const p=origin.clone().add(new V(R()-.5,R()*.59,R()-.5).multiplyScalar(scale));
      const v=new V(5*R()-2.5,1+R()*2,5*R()-2.5);
      this.clouds.push({p,v,t:0,life:.95+R()*1.72,size:(2+R()*3)*scale,angle:R()*6,c:R()>.52?0xbeb4a5:0xa69d8c});
    }
  }
  trail(point,size){
    this.clouds.push({p:point.clone(),v:new V(R()-.5,.58,R()-.5),size,angle:R()*6,t:0,life:.41+R()*.39,c:0xf7f8f1});
  }
  pulse(point,r){
    this.flash.position.copy(point).addScaledVector(new V(0,1,0),.4);this.flash.intensity=118;
    this.puff(point,11,1.3);
    for(let i=0;i<11;i++){
      const p=point.clone().add(new V(R()-.5,R()*.86,R()-.5));
      this.clouds.push({p,v:new V(4*R()-1.8,2.3+R()*5.6,4*R()-2),size:3.5+R()*2.8,angle:R()*6,t:0,life:1.45+R()*1.57,c:i%2?0x726e68:0x484446});
    }
    this.world.visit(point.x-9,point.z-9,point.x+9,point.z+9,p=>{
      if(!p.facade||p.cut||p.bounds.distanceToPoint(point)>r+2.75)return;
      const front=new V(Math.sin(p.angle),0,Math.cos(p.angle));
      const mark=new V(p.x,p.y,p.z).addScaledVector(front,p.type==='glass'?.475:.179);
      const shift=point.clone().sub(mark);
      const side=new V(front.z,0,-front.x);
      mark.addScaledVector(side,clamp(shift.dot(side),-.54,.54)*(R()+.4));
      mark.y+=clamp(shift.y,-.61,.61)*R();
      this.scars.set(p,{mark,angle:p.angle,twist:R()*PI,scale:1.4+R()*1.49});
    });
    for(const b of this.pieces){
      if(!b.asleep||b.p.distanceToSquared(point)>32)continue;
      b.asleep=false;b.v.copy(b.p).sub(point).normalize().multiplyScalar(5+R()*8);b.v.y=R()*7+3;
      b.t=0;b.support=null;b.contacts=0;
    }
    for(let i=0;i<50;i++){
      const v=new V(R()-.5,R()-.27,R()-.5).normalize().multiplyScalar(5+R()*15);
      this.pieces.push({kind:'shards',p:point.clone(),v,t:0,life:.17+R()*.48,spin:R()*15,size:.1+R()*.4,c:0xfff6b3,floor:0});
    }
  }
  break(p,fall,origin){
    this.scars.delete(p);
    if(p.live&&p.cut){
      this.edges.chip(p);
      const seg=p.cut.segments[Math.floor(p.cut.segments.length*.5)];
      const center=seg?seg[0].clone():new V(p.x,p.y,p.z);
      this.scatter(p,center,origin,false,Math.ceil(p.cut.loss*10)+1);
      return;
    }
    this.edges.remove(p);
    const center=new V(p.x,p.y,p.z);
    if(fall&&!p.wasCut&&this.loose.length<125&&p.y>1.5){
      // Hold a corner for a fraction of a second, roll the slab, then let it drop.
      const s=R()<.5?-1:1;
      const drift=new V(s*(.3+R()),0,(R()-.5)*3);
      this.loose.push({p,center,t:0,drift,rot:s*(.77+R())});
      return;
    }
    this.scatter(p,center,origin,fall);
  }
  scatter(part,center,origin,fall,amount=0){
    const glass=part.type==='glass',slab=part.type==='slab'||part.type==='roof';
    const count=amount||(glass?16:fall?6:11);
    const push=center.clone().sub(origin||center).normalize().multiplyScalar(fall?0:3.5);
    if(fall&&this.rumble<=0){this.audio.play('fall');this.rumble=.2;}
    if(!fall&&glass&&!this.glassTime){this.audio.play('glass');this.glassTime=.18;}
    if(!amount||amount>5)this.puff(center,amount?1:fall?4:2,fall?1.29:.86);
    if(fall&&slab){
      this.flash.intensity=Math.max(this.flash.intensity,7);
      for(let j=0;j<3;j++){
        const theta=j*2.094+R();
        this.clouds.push({p:center.clone(),v:new V(Math.sin(theta)*6,.91+R(),Math.cos(theta)*6),
          size:2.63+R()*2.78,t:0,life:2.75+R()*1.32,angle:R()*6.28,c:0x958273});
      }
    }
    for(let i=0;i<count;i++){
      const start=center.clone().add(new V((R()-.5)*Math.min(4,part.w),fall?.28:(R()-.5)*part.h,(R()-.5)*Math.min(4,part.d)));
      if(amount&&part.cut.segments.length)start.copy(part.cut.segments[Math.floor(R()*part.cut.segments.length)][0]);
      start.y=Math.max(.21,start.y);
      const v=new V((R()-.5)*13,R()*8.5+1,(R()-.5)*13).add(push);
      if(fall)v.multiplyScalar(.64);
      const kind=glass&&i>3?'glass':i===1||part.type==='metal'?'bars':'rock';
      const size=kind==='glass'?.09+R()*.26:kind==='bars'?.42+R()*1.08:(slab?.4:.23)+R()*(slab?.81:.63);
      const c=kind==='glass'?(i%2?0x97cce7:0xecfdff):kind==='bars'?0x50545f:
        i%3===0?0x8c7c70:i%4===0?0x62534c:slab||glass?0xb8afa4:part.color;
      this.pieces.push({p:start,v,kind,c,size,t:0,spin:12*R()-6,life:kind==='glass'?3.3:Infinity,asleep:false,floor:0});
    }
  }
  update(dt,camera){
    this.edges.sync();
    const groups=['glass','rock','bars','dust','scorch','shards'];
    for(const id of groups)this[id].count=0;
    this.flash.intensity*=Math.exp(-dt*18);
    this.rumble-=dt;this.glassTime=Math.max(0,(this.glassTime||0)-dt);
    for(let i=this.loose.length-1;i>=0;i--){
      const o=this.loose[i],p=o.p;
      const prev=o.t;
      const t=o.t+=dt, fall=Math.max(0,t-.09),y=p.y-9.6*fall*fall;
      const pos=at.position.copy(o.center).addScaledVector(o.drift,t*t);pos.y=y;
      // A slab that supported another one at the start of the fall may
      // already have disappeared. Sweep again at the actual landing position.
      const lastY=p.y-9.6*Math.max(0,prev-.09)**2;
      const support=this.world.landing(pos.x,pos.z,lastY-.21,y-.21,
        o.center.x+o.drift.x*prev*prev,o.center.z+o.drift.z*prev*prev);
      if(support||y<=.21||t>2.6){
        for(const v of p.visuals)v(false);
        pos.y=(support?surface(support,pos.x,pos.z):0)+.16;this.scatter(p,pos.clone(),pos,true);
        this.loose.splice(i,1);continue;
      }
      at.rotation.set(o.rot*t*.48,.18*t*o.rot,-o.rot*t*.37);
      at.scale.setScalar(Math.max(.74,1-t*.115));at.updateMatrix();
      mat.multiplyMatrices(at.matrix,pivot.makeTranslation(-p.x,-p.y,-p.z));
      for(const v of p.visuals)v(true,mat);
    }
    if(this.pieces.length>1700)this.pieces.splice(0,this.pieces.length-1700);
    let count=0;
    for(const b of this.pieces){
      if(b.t>b.life)continue;
      if(!advanceDebris(this.world,b,dt))continue;
      this.pieces[count++]=b;
      at.position.copy(b.p);const s=b.size;
      at.rotation.set(b.t*b.spin,b.spin+b.t,b.t*3.2);
      if(b.kind==='bars'){at.scale.set(s,.11,.087);if(b.asleep)at.rotation.z=.012;}
      if(b.kind==='rock'){
        const wide=1+Math.abs(Math.sin(b.spin*8))*.6;
        at.scale.set(s*wide,(.24+.22*Math.abs(b.spin/6))*s,.9*s);
        if(b.asleep){at.rotation.x=.065*b.spin;at.rotation.z=.04*b.spin;}
      }
      if(b.kind==='glass')at.scale.set(s,s*.21,s*.74);
      if(b.kind==='shards'){at.scale.set(.034,.034,2.6*s*(1-b.t/b.life));at.lookAt(b.p.clone().add(b.v));}
      stamp(this[b.kind],b.c);
    }
    this.pieces.length=count;
    if(this.clouds.length>140)this.clouds.splice(0,this.clouds.length-140);
    count=0;
    for(const b of this.clouds){
      if((b.t+=dt)>=b.life)continue;
      this.clouds[count++]=b;
      const f=b.t/b.life;
      b.p.addScaledVector(b.v,dt);b.v.multiplyScalar(1-dt*.87);
      at.position.copy(b.p);at.quaternion.copy(camera.quaternion);at.rotateZ(b.angle+b.t*.29);
      at.scale.setScalar(b.size*(.3+f*1.57)*clamp(2.34*(1-f),0,1));stamp(this.dust,b.c);
    }
    this.clouds.length=count;
    while(this.scars.size>180)this.scars.delete(this.scars.keys().next().value);
    for(const [p,b] of this.scars){
      if(!p.live)continue;
      at.position.copy(b.mark);at.rotation.set(0,b.angle,b.twist,'YXZ');at.scale.setScalar(b.scale);
      stamp(this.scorch,0xffffff);
    }
    for(const id of groups){
      const b=this[id];if(b.count)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
    }
  }
  clear(){
    this.pieces.length=this.clouds.length=this.loose.length=0;this.edges.clear();this.scars.clear();this.flash.intensity=0;
    for(const id of ['glass','rock','bars','dust','scorch','shards'])this[id].count=0;
  }
}
