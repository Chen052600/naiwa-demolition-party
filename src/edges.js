import * as T from 'three';
import {rng} from './world.js';
import {canvasTexture,surfaces} from './art.js';
const V=T.Vector3,PI=Math.PI;
export function soot(){
  const R=rng(682);
  return canvasTexture(384,384,c=>{
    const g=c.createRadialGradient(192,192,5,192,192,186);
    g.addColorStop(0,'#100e0dfd');g.addColorStop(.35,'#130a09e7');g.addColorStop(.62,'#30221980');g.addColorStop(1,'#4b352300');
    c.fillStyle=g;c.fillRect(0,0,384,384);
    for(let i=0;i<950;i++){
      const a=R()*2*PI,r=R()*164;
      c.save();c.translate(192+Math.cos(a)*r,192+Math.sin(a)*r);c.rotate(a+R()-.5);
      c.fillStyle=R()>.17?'#23161161':'#90725370';c.fillRect(0,0,1+R()*24,1+R()*3);
      c.restore();
    }
  });
}
// Each jagged edge belongs to a surviving neighbour, so widening a hole
// automatically takes the old edge away. Fragments here are decorative.
export function rubbleFinish(){
  const m=new T.MeshLambertMaterial({flatShading:true,map:surfaces.brick||null,normalMap:surfaces.brickN||null});
  if(surfaces.brick)m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 grit=texture2D(map,vMapUv*.48).rgb;
      float grey=dot(grit,vec3(.48,.39,.13));
      diffuseColor.rgb*=clamp(.53+grey*2.49,.53,1.34);
    `);
  };
  return m;
}
export class Edges{
  constructor(scene,geo){
    this.fragments=new Map();this.dirty=false;
    const batch=(g,n)=>{
      const m=new T.InstancedMesh(g,rubbleFinish(),n);
      m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;
      scene.add(m);return m;
    };
    this.rock=batch(geo,1550);
    this.bar=batch(new T.BoxGeometry(),520);
  }
  chip(p){
    const {segments,axis,normal,deck}=p.cut;
    if(deck){
      const ops=[],obj=new T.Object3D(),random=rng((p.x*111+p.z*72+p.y*661)|0);
      let span=0,total=0;
      for(const [a,b] of segments){
        const length=a.distanceTo(b);span+=length;total+=length;
        if(span<.16)continue;
        span=0;
        const bar=total>1.48;
        const yaw=Math.atan2(a.z-b.z,b.x-a.x);
        obj.position.copy(a).lerp(b,.5);
        obj.rotation.set((random()-.5)*.4,yaw+(bar?1.55:0)+random()*.38-.19,random()*.3-.15,'YXZ');
        if(bar){
          obj.scale.set(.31+random()*.44,.036,.036);total=0;
        }else{
          obj.position.y+=p.h*.31;
          obj.scale.set(.21+random()*.17,.11+random()*.1,.14+random()*.16);
        }
        obj.updateMatrix();
        ops.push([bar?'bar':'rock',obj.matrix.clone(),new T.Color(bar?0x554035:random()>.5?0x898073:p.color)]);
      }
      this.fragments.set(p,ops);this.dirty=true;return;
    }
    const dir=new V(Math.sin(p.angle),0,Math.cos(p.angle));
    const ops=[],obj=new T.Object3D(),R=rng((p.x*87+p.y*654+p.z*23)|0);
    const put=(kind,pt,w,h,d,c,rz)=>{
      obj.position.copy(pt);obj.rotation.set(R()*.36-.18,p.angle+R()*.3-.15,rz,'YXZ');
      obj.scale.set(w,h,d);obj.updateMatrix();ops.push([kind,obj.matrix.clone(),new T.Color(c)]);
    };
    const sign=Math.sign(dir[normal]),depth=(p[normal]-p.bounds.min[normal]);
    let dist=0,bar=.67;
    for(const [a,b] of segments){
      const len=a.distanceTo(b);
      dist+=len;bar+=len;
      if(dist<.129)continue;
      dist=0;
      const at=a.clone().lerp(b,.5);
      at[normal]+=sign*(depth-.068);
      const k=.095+R()*.155;
      const angle=Math.atan2(b.y-a.y,(b[axis]-a[axis])*(axis==='x'?dir.z:-dir.x));
      put('rock',at,k*1.76,k*.88,.22+R()*.22,R()>.46?p.color:0x887563,angle+R()-.5);
      if(bar>1.36){
        bar=0;
        at[normal]=p[normal];
        put('bar',at,.23+R()*.54,.038,.038,0x453f37,angle+1.23+R()*.86);
      }
    }
    this.fragments.set(p,ops);this.dirty=true;
  }
  remove(p){
    if(this.fragments.delete(p))this.dirty=true;
    if(!p.edges)return;
    this.dirty=true;
    for(const v of p.edges){
      if(!v.live||v.cut)continue;
      const ops=this.fragments.get(v)||[];
      const R=rng((p.x*4312+p.z*21234+v.x*67+v.y*3487)|0);
      const normal=new V(Math.sin(p.angle),0,Math.cos(p.angle));
      const side=new V(normal.z,0,-normal.x);
      const vertical=Math.abs(p.y-v.y)>.1;
      const step=vertical?side:new V(0,1,0);
      const out=new V(p.x-v.x,p.y-v.y,p.z-v.z).normalize();
      const origin=new V((p.x+v.x)/2,(p.y+v.y)/2,(p.z+v.z)/2);
      const pt=new T.Object3D();
      const put=(type,pos,w,h,d,c,angle)=>{
        pt.position.copy(pos);
        pt.rotation.set((R()-.5)*.45,p.angle+(R()-.5)*.31,angle,'YXZ');
        pt.scale.set(w,h,d);pt.updateMatrix();
        ops.push([type,pt.matrix.clone(),new T.Color(c)]);
      };
      const seed=R()*6.28;
      for(let k=0;k<15;k++){
        const offset=(vertical?Math.max(v.w,v.d):v.h)*(k/14-.5);
        const bump=.24+.21*Math.sin(offset*3.5+seed)+R()*.29+.53*Math.pow(Math.abs(offset/1.64),3);
        const size=.27+R()*.36;
        const pos=origin.clone().addScaledVector(step,offset).addScaledVector(out,bump*.35)
          .addScaledVector(normal,(R()-.5)*.26);
        const c=R()<.46?0x877767:R()<.5?0x5b5148:0xb0a699;
        put('rock',pos,vertical?size:bump,vertical?bump:size,.52+R()*.24,c,(R()-.5)*1.24);
        if(k%3===0){
          const tile=pos.clone().addScaledVector(normal,.27).addScaledVector(out,-.11);
          put('bar',tile,vertical?.49:.3,vertical?.25:.45,.17,v.type==='wall'?v.color:0x817d74,(R()-.5)*.86);
        }
      }
      for(let k=0;k<4;k++){
        const len=.44+R()*.89;
        const pos=origin.clone().addScaledVector(step,(k-1.5)*.72+R()*.25).addScaledVector(out,len*.4).addScaledVector(normal,.05);
        put('bar',pos,vertical?.045:len,vertical?len:.045,.045,0x443c39,(R()-.5)*.38);
      }
      this.fragments.set(v,ops);
    }
  }
  sync(){
    if(!this.dirty)return;
    this.dirty=false;
    let total=0;
    for(const ops of this.fragments.values())total+=ops.length;
    while(total>1960){
      const k=this.fragments.keys().next().value;
      total-=this.fragments.get(k).length;this.fragments.delete(k);
    }
    this.rock.count=this.bar.count=0;
    for(const ops of this.fragments.values())for(const [kind,matrix,color] of ops){
      const m=this[kind];if(m.count>=m.instanceMatrix.count)continue;
      m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,color);
    }
    for(const m of [this.rock,this.bar])if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
  }
  clear(){this.fragments.clear();this.bar.count=this.rock.count=0;this.dirty=false;}
}
