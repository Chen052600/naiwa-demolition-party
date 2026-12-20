import * as T from 'three';
import {Flames} from './fire.js';
import {Fracture} from './fracture.js';
import {rng} from './world.js';
const V=T.Vector3,PI=Math.PI,random=Math.random;

function mesh(g,c,parent,basic=false){
  const o=new T.Mesh(g,basic?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
  parent.add(o);return o;
}
export function sounds(){
  let ctx,master,noise;
  const api={
    on:true,
    activate(){
      if(!api.on)return;
      try{
        if(!ctx){
          ctx=new AudioContext();master=ctx.createGain();master.gain.value=.36;master.connect(ctx.destination);
          noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
          const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=random()*2-1;
        }else if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      }catch{ctx=null;}
    },
    mute(value){api.on=!value;if(master)master.gain.value=value?0:.36;if(!value)api.activate();},
    play(type){
      if(!ctx||!api.on)return;
      const t=ctx.currentTime;
      function tone(f,end,len,level,wave='sine',delay=0){
        const o=ctx.createOscillator(),g=ctx.createGain();
        o.type=wave;const start=t+delay;o.frequency.setValueAtTime(f,start);o.frequency.exponentialRampToValueAtTime(end,start+len);
        g.gain.setValueAtTime(.001,start);g.gain.exponentialRampToValueAtTime(level,start+.008);
        g.gain.exponentialRampToValueAtTime(.0001,start+len);
        o.connect(g);g.connect(master);o.start(start);o.stop(start+len+.02);
      }
      function hiss(seconds,level,f){
        const o=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter();
        o.buffer=noise;filter.type='lowpass';filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(70,t+seconds);
        g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+seconds);
        o.connect(filter);filter.connect(g);g.connect(master);o.start(t);o.stop(t+seconds);
      }
      if(type==='shot'){tone(310,53,.22,.53,'triangle');hiss(.31,.74,4300);}
      else if(type==='blast'){tone(120,28,.49,.91);hiss(.72,1.22,2350);tone(79,31,.56,.54,'triangle',.062);}
      else if(type==='fall'){hiss(.65,.59,780);tone(91,32,.53,.27,'triangle');}
      else if(type==='glass'){hiss(.23,.31,7000);for(let i=0;i<7;i++)tone(1380+random()*2400,965+random()*550,.145,.06,'sine',i*.033);}
      else if(type==='jump')tone(210,595,.265,.27,'triangle');
      else if(type==='restore')for(let i=0;i<4;i++)tone(440*1.25**i,500*1.25**i,.31,.21,'sine',.1*i);
      else tone(512,782,.155,.22,'sine');
    }
  };return api;
}
function pool(scene,geometry,material,capacity){
  const items=new T.InstancedMesh(geometry,material,capacity);
  items.instanceMatrix.setUsage(T.DynamicDrawUsage);items.count=0;items.frustumCulled=false;scene.add(items);
  return items;
}
const unit=new T.Object3D(),color=new T.Color();
export class FX{
  constructor(scene,world,audio){
    this.world=world;this.scene=scene;this.audio=audio;
    this.bits=[];this.rockets=[];this.marks=[];
    const lit=new T.MeshLambertMaterial();
    this.chips=pool(scene,new T.BoxGeometry(),lit,620);
    const rng1=rng(4512);
    this.petals=pool(scene,new T.IcosahedronGeometry(1,0),lit,165);
    this.petals.count=165;this.petalsData=[];
    for(let i=0;i<165;i++){
      this.petalsData.push([rng1()*34,rng1()*12,rng1()*34,rng1()*5]);
      this.petals.setColorAt(i,color.set(i%3===0?0xc6a967:0x95a065));
    }
    this.rocketModel=new T.Group();
    const body=mesh(new T.CylinderGeometry(.127,.139,.612,14),0xffdf68,this.rocketModel);
    body.rotation.x=PI/2;
    const tip=mesh(new T.ConeGeometry(.143,.298,14),0xff4933,this.rocketModel);
    tip.position.z=.45;tip.rotation.x=PI/2;
    const tail=mesh(new T.ConeGeometry(.14,.59,14),0xff9c21,this.rocketModel,true);
    tail.rotation.x=-PI/2;tail.position.z=-.603;
    mesh(new T.SphereGeometry(.122,8,6),0xfff7c7,this.rocketModel,true).position.z=-.4;
    this.markGeo=new T.PlaneGeometry(2,2);
    this.markMat=new T.MeshBasicMaterial({color:0x342432,transparent:true,opacity:.8,depthWrite:false});
    this.fire=new Flames(scene);this.shake=0;this.rumble=0;this.fracture=new Fracture(scene,world,audio);
  }
  weather(pos,time){
    const p=this.petals;
    for(let i=0;i<p.count;i++){
      const [x,y,z,s]=this.petalsData[i];
      const wrap=(val,size)=>((val+size*.5)%size+size)%size-size*.5;
      unit.position.set(pos.x+wrap(x+time*.89+Math.sin(s+time*1.5)*.57-pos.x,34),
        6+wrap(y-time*(.59+.14*s),12),
        pos.z+wrap(z+time*.32+Math.sin(s+time*.69)-pos.z,34));
      unit.rotation.set(time*1.5+s,s+time*1.05,i+time);
      unit.scale.set(.029+s*.006,.007,.015+s*.004);
      unit.updateMatrix();p.setMatrixAt(i,unit.matrix);
    }
    p.instanceMatrix.needsUpdate=true;
  }
  addChip(p,v,size,c,life,gravity){
    this.bits.push({p:p.clone(),v,size,life,t:0,c,gravity,spin:random()*6,rate:random()*14-7});
  }
  chip(part,collapsing){
    const {x,y,z,w,h,d,type}=part;
    if(!['wood','leaves','tree','hedge'].includes(type)){
      this.fracture.break(part,collapsing,this.lastImpact);return;
    }
    const n=type==='leaves'?15:collapsing?5:9;
    const size=type==='glass'?.257:type==='leaves'?.33:type==='metal'?.19:.41;
    const c=part.color;
    for(let i=0;i<n;i++){
      const p=new V(x+(random()-.5)*w,y+(random()-.48)*h,z+(random()-.5)*d);
      const v=new V((random()-.5)*11,random()*(collapsing?4:11),(random()-.5)*11);
      const col=i%3?c:type==='wall'?0xffbf82:type==='glass'?0xf0ffff:0xf9dfab;
      this.addChip(p,v,size*(.47+random()),col,1.15+random()*.72,21);
    }
    if(collapsing&&this.rumble<0){this.audio.play('fall');this.rumble=.24;}
  }
  shoot(start,aim){
    const dir=aim.clone().sub(start).normalize(), obj=this.rocketModel.clone();
    obj.position.copy(start);obj.lookAt(aim);this.scene.add(obj);this.rockets.push({obj,dir,time:0});
    this.audio.play('shot');this.shake=Math.max(this.shake,.049);
    this.fire.add(start,1.47,.165,dir.clone().multiplyScalar(2));
    this.fracture.trail(start,.63);
  }
  explode(p){
    // A partial bite also counts as a hit.
    this.audio.play('blast');
    const r=4.03;this.lastImpact=p;
    this.fracture.pulse(p,r);
    const changed=this.world.blast(p,r,(part)=>this.chip(part,false));
    const center=p.clone();center.y+=.22;
    this.fire.burst(center);
    if(p.y<3.35){
      this.markMat.map=this.fracture.ash;const mark=new T.Mesh(this.markGeo,this.markMat);mark.rotation.x=-Math.PI/2;mark.rotation.z=random()*PI;
      mark.scale.set(2.4+random(),2.2+random(),1);mark.position.set(p.x,.063,p.z);this.scene.add(mark);
      this.marks.push(mark);if(this.marks.length>42)this.marks.shift().removeFromParent();
    }
    this.shake=Math.max(.064,.24-p.distanceTo(this.player)*.008);
    this.onImpact?.(changed,p);
  }
  update(dt,player,camera){
    this.player=player;
    this.shake=Math.max(0,this.shake-dt*.68);this.rumble-=dt;
    this.world.step(dt,(p)=>this.chip(p,true));
    for(let i=this.rockets.length-1;i>=0;i--){
      const r=this.rockets[i],p=r.obj.position,len=dt*47;
      const ray=this.world.trace(p,r.dir,len,.115);
      r.time+=dt;
      if(ray.target||ray.ground||r.time>2.65){
        this.explode(p.clone().addScaledVector(r.dir,ray.length));
        r.obj.removeFromParent();this.rockets.splice(i,1);continue;
      }
      for(let j=0,n=Math.ceil(len/.47);j<n;j++){
        p.addScaledVector(r.dir,len/n);
        this.fracture.trail(p,.34+random()*.19);
      }
    }
    if(this.bits.length>1150)this.bits.splice(0,this.bits.length-1150);
    this.fracture.update(dt,camera);this.fire.update(dt,camera);
    const pool=this.chips;pool.count=0;
    let live=0;
    for(const b of this.bits){
      b.t+=dt;const k=b.t/b.life;
      if(k>=1)continue;
      const {p,v}=b;
      v.y-=b.gravity*dt;p.addScaledVector(v,dt);
      if(p.y<.08&&v.y<0){p.y=.08;v.y*=-.34;v.x*=.72;v.z*=.72;}
      this.bits[live++]=b;
      if(pool.count>=pool.instanceMatrix.count)continue;
      unit.position.copy(p);
      unit.scale.setScalar(b.size*Math.min(1,(1-k)*2.5));
      unit.rotation.set(b.t*7,b.spin+b.rate*b.t,b.spin);unit.scale.y*=.57;
      unit.updateMatrix();pool.setMatrixAt(pool.count,unit.matrix);pool.setColorAt(pool.count++,color.set(b.c));
    }
    this.bits.length=live;
    if(pool.count){
      pool.instanceMatrix.needsUpdate=pool.instanceColor.needsUpdate=true;
    }
  }
  reset(){
    for(const r of this.rockets)r.obj.removeFromParent();
    for(const mark of this.marks)mark.removeFromParent();
    this.chips.count=0;
    this.bits.length=this.marks.length=this.rockets.length=0;
    this.fracture.clear();this.fire.clear();this.shake=0;
  }
}
