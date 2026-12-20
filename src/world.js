import {Vector3,Box3,Ray} from 'three';

export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const damp=(v,end,rate,dt)=>end+(v-end)*Math.exp(-rate*dt);
export function rng(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
import {carve,intact,sheet,surface} from './breach.js';
export {surface} from './breach.js';
import {sites,bounds} from './places.js';
const key=(x,z)=>x*1000+z, cell=x=>Math.floor(x/10);
const ray=new Ray(),tilted=new Ray(),hit=new Vector3(),enlarged=new Box3(),flat=new Box3();
export function incline(p,sx,sz){
  p.grade={x:sx,z:sz};
  const margin=(Math.abs(sx)*p.w+Math.abs(sz)*p.d)*.5;
  p.bounds.max.y+=margin;p.bounds.min.y-=margin;
  return p;
}
function contact(box,o,padding,test=ray){
  const b=padding?enlarged.copy(box).expandByScalar(padding):box;
  return b.containsPoint(o)?0:test.intersectBox(b,hit)?o.distanceTo(hit):Infinity;
}
const rimA=new Vector3(),rimB=new Vector3(),rimC=new Vector3(),rimD=new Vector3();
function distanceToPanel(p,o,dir,padding){
  if(p.cut?.deck){
    if(contact(p.bounds,o,padding)===Infinity)return Infinity;
    // The first intersection can be inside an existing aperture. Test the
    // surviving top and underside, then the side of the exposed concrete.
    if(!p.grade?.tris){
      let best=Infinity;
      const sx=p.grade?.x||0,sz=p.grade?.z||0;
      tilted.origin.copy(o);tilted.origin.y-=sx*(o.x-p.x)+sz*(o.z-p.z);
      tilted.direction.copy(dir);tilted.direction.y-=sx*dir.x+sz*dir.z;
      const scale=tilted.direction.length();tilted.direction.normalize();
      for(const box of p.cut.strips){
        flat.copy(box);flat.min.y=p.y-p.h/2;flat.max.y=p.y+p.h/2;
        best=Math.min(best,contact(flat,tilted.origin,padding,tilted)/scale);
      }
      return best;
    }
    let best=Infinity;
    const test=(a,b,c,rim)=>{
      if(ray.intersectTriangle(a,b,c,false,hit)&&(rim||intact(p,hit.x,hit.z)))
        best=Math.min(best,o.distanceTo(hit));
    };
    if(p.bounds.containsPoint(o)&&intact(p,o.x,o.z)){
      const y=surface(p,o.x,o.z);
      if(o.y>=y-p.h&&o.y<=y)return 0;
    }
    for(const [a,b,c] of p.grade.tris)test(a,b,c,false);
    for(const [a,b] of p.cut.segments){
      rimA.copy(a).y+=p.h*.5;rimB.copy(b).y+=p.h*.5;
      rimC.copy(b).y-=p.h*.5;rimD.copy(a).y-=p.h*.5;
      test(rimA,rimB,rimC,true);test(rimC,rimD,rimA,true);
    }
    return Math.max(0,best-padding);
  }
  if(p.grade?.tris){
    if(contact(p.bounds,o,padding)===Infinity)return Infinity;
    if(Math.abs(dir.x)+Math.abs(dir.z)<1e-9){
      const top=surface(p,o.x,o.z)+padding,bottom=top-p.h-2*padding;
      if(o.y>=bottom&&o.y<=top)return 0;
      if(dir.y<0&&o.y>top)return o.y-top;
      if(dir.y>0&&o.y<bottom)return bottom-o.y;
      return Infinity;
    }
    let closest=Infinity;
    for(const [a,b,c] of p.grade.tris){
      if(ray.intersectTriangle(a,b,c,false,hit))closest=Math.min(closest,o.distanceTo(hit));
    }
    return Math.max(0,closest-padding);
  }
  if(p.grade){
    // Shearing the query into roof space keeps the hit test aligned with
    // the rendered sloping surface, including the underside of the arch.
    flat.copy(p.bounds);
    flat.max.y=p.y+p.h*.5;flat.min.y=p.y-p.h*.5;
    const g=p.grade;
    tilted.origin.copy(o);tilted.origin.y-=g.x*(o.x-p.x)+g.z*(o.z-p.z);
    tilted.direction.copy(dir);tilted.direction.y-=g.x*dir.x+g.z*dir.z;
    return contact(flat,tilted.origin,padding,tilted)/tilted.direction.length();
  }
  if(!p.cut)return contact(p.bounds,o,padding);
  if(contact(p.bounds,o,padding)===Infinity)return Infinity;
  let t=Infinity;
  for(const box of p.cut.strips)t=Math.min(t,contact(box,o,padding));
  return t;
}
function footHeight(b,p){
  // A scratch can slice one incline into many collision runs. Sample the
  // original surface at the foot, not the highest neighbouring strip.
  const {min,max}=b.bounds;
  return surface(b,clamp(p.x,min.x,max.x),clamp(p.z,min.z,max.z));
}
function eachBox(p,fn){
  if(p.cut){for(const box of p.cut.strips)fn(box);}
  else fn(p.bounds);
}
export class World{
  constructor(){
    this.parts=[]; this.cells=new Map(); this.tick=0; this.pending=[];
    this.groups=[]; this.time=0; this.broken=0;
  }
  add(x,y,z,w,h,d,type='wall',color=0xdd795c,solid=true){
    const part={
      type,color,solid,live:true,x,y,z,w,h,d,links:[],visuals:[],deps:[],stamp:0,
      bounds:new Box3(new Vector3(x-w/2,y-h/2,z-d/2),new Vector3(x+w/2,y+h/2,z+d/2)),
      rests(...sources){
        this.deps=sources;
        for(const v of sources)v.links.push(this);
        return this;
      }
    };
    this.parts.push(part);
    for(let i=cell(x-w/2);i<=cell(x+w/2);i++)
      for(let j=cell(z-d/2);j<=cell(z+d/2);j++){
        const k=key(i,j);
        if(!this.cells.has(k))this.cells.set(k,[]);
        this.cells.get(k).push(part);
      }
    return part;
  }
  structure(bases,parts,name=''){
    const group={bases,parts,name,falling:false};
    for(const p of bases)p.frame=group;
    this.groups.push(group);
  }
  visit(x1,z1,x2,z2,fn){
    const tag=++this.tick;
    for(let i=cell(x1);i<=cell(x2);i++)for(let j=cell(z1);j<=cell(z2);j++){
      const arr=this.cells.get(key(i,j)); if(!arr)continue;
      for(const p of arr)if(p.live&&p.stamp!==tag){p.stamp=tag;fn(p);}
    }
  }
  // Swept point against intact structures. The same query handles cameras and projectiles.
  trace(o,dir,max,padding=0,camera=false){
    ray.set(o,dir);
    let length=max, target=null, ground=false;
    if(dir.y<0 && o.y>=padding && (o.y-padding)/-dir.y<max){
      length=(o.y-padding)/-dir.y;ground=true;
    }
    const x=o.x+dir.x*length,z=o.z+dir.z*length;
    this.visit(Math.min(x,o.x)-padding,Math.min(z,o.z)-padding,
      Math.max(x,o.x)+padding,Math.max(z,o.z)+padding,p=>{
        if(camera&&!p.solid&&p.type!=='leaves')return;
        const dist=distanceToPanel(p,o,dir,padding);
        if(dist<length){ length=dist;target=p;ground=false; }
      });
    return {length,target,ground,point:o.clone().addScaledVector(dir,length)};
  }
  // Highest remaining deck crossed by the bottom of a falling piece.
  landing(x,z,from,to,oldX=x,oldZ=z){
    let highest=-Infinity,support=null;
    const items=this.cells.get(key(cell(x),cell(z)));
    if(items)for(const p of items){
      if(!p.live||!p.solid||p.type!=='slab'&&p.type!=='roof'&&p.type!=='step')continue;
      const {min,max}=p.bounds;
      if(x<min.x||x>max.x||z<min.z||z>max.z||min.y>from+.002||max.y<to)continue;
      if(!intact(p,x,z))continue;
      const y=surface(p,x,z);
      const before=p.grade?surface(p,oldX,oldZ):y;
      if(y>highest&&before<=from+.002&&y>=to){highest=y;support=p;}
    }
    return support;
  }
  clearCut(p){
    this.skin?.remove(p);
    p.cut=null;
  }
  break(p,onBreak,collapse){
    if(!p.live)return;
    p.live=false;this.broken++;p.wasCut=!!p.cut;
    if(p.cut)this.clearCut(p);
    for(const v of p.visuals)v(false);
    onBreak(p,collapse);
    for(const next of p.links){
      if(next.live&&!next.deps.some(s=>s.live))
        this.pending.push({p:next,at:this.time+.166+Math.abs(Math.sin(next.x*11+next.z))*.125});
    }
    const f=p.frame;
    if(f&&!f.falling&&f.bases.filter(b=>b.live).length<=f.bases.length*.32){
      f.falling=true;
      for(const v of f.parts)if(v.live)
        this.pending.push({p:v,at:this.time+.12+v.y*.04+Math.abs(v.x-p.x)*.012});
    }
  }
  blast(point,r,onBreak=()=>{}){
    let n=0;
    const reach=r*1.12+.28;
    this.visit(point.x-reach,point.z-reach,point.x+reach,point.z+reach,p=>{
      const plane=sheet(p);
      if(p.bounds.distanceToPoint(point)>(p.facade||plane?reach:r))return;
      if(p.deck&&Math.abs(point.y-p.y)>1.12)return;
      if(p.facade||plane){
        const cut=carve(p,point,r*(p.damageScale||1));
        if(cut===null)return;
        if(cut){
          p.cut=cut;
          this.skin?.write(p);
          for(const v of p.visuals)v(true);
          onBreak(p,false);n++;return;
        }
      }
      this.break(p,onBreak,false);n++;
    });
    return n;
  }
  step(dt,onBreak=()=>{}){
    this.time+=dt;
    if(!this.pending.length)return;
    const list=this.pending;this.pending=[];
    for(const e of list){
      if(!e.p.live)continue;
      if(e.at<=this.time)this.break(e.p,onBreak,true);else this.pending.push(e);
    }
  }
  reset(){
    for(const p of this.parts)if(!p.live||p.cut){
      if(p.cut)this.clearCut(p);
      p.live=true;p.wasCut=false;
      for(const v of p.visuals)v(true);
    }
    this.pending.length=0;this.broken=0;
    for(const g of this.groups)g.falling=false;
  }
}
const radius=.39, height=2.27;
export class Actor{
  constructor(){this.position=new Vector3();this.v=new Vector3();this.spawn(0);}
  spawn(n){
    const s=sites[n];this.position.set(s.x,0,s.z);this.yaw=s.yaw;this.pitch=-.075;
    this.v.set(0,0,0);this.ride=null;this.onGround=true;this.hops=0;this.walk=0;this.stride=0;this.kick=0;
  }
  jump(boost=false){
    if(this.hops>=2)return false;
    this.v.y=this.hops?Math.max(this.v.y,9):boost?47.7:10.4;this.hops++;this.onGround=false;return true;
  }
  walkStep(world,dt,side,forward,fast){
    const p=this.position, v=this.v, c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    const scale=(fast?14.7:8.6)/Math.max(1,Math.hypot(side,forward));
    const accel=this.onGround?18:7;
    v.x=damp(v.x,(side*c-forward*s)*scale,accel,dt);
    v.z=damp(v.z,(-side*s-forward*c)*scale,accel,dt);
    v.y=Math.max(-32,v.y-23*dt);
    this.kick=Math.max(0,this.kick-dt*4.5);
    const belt=this.ride?.live&&this.onGround?this.ride.transport:0;
    this.ride=null;
    // Resolve each axis independently so a glancing hit slides along walls.
    for(const axis of ['x','z']){
      const other=axis==='x'?'z':'x', before=p[axis];
      p[axis]=clamp(before+(v[axis]+(axis==='x'?belt:0))*dt,axis==='x'?bounds.west:bounds.north,axis==='x'?bounds.east:bounds.south);
      world.visit(p.x-radius,p.z-radius,p.x+radius,p.z+radius,b=>{
        if(!b.solid)return;
        eachBox(b,({min,max})=>{
        const top=b.grade?footHeight(b,p):max.y;
        const bottom=b.grade?top-b.h:min.y;
        if(p.y>=top-(b.grade&&this.onGround?.24:.001)||p.y+height<=bottom+.001||p[other]<=min[other]-radius+.0001||
          p[other]>=max[other]+radius-.0001||p[axis]<=min[axis]-radius||p[axis]>=max[axis]+radius)return;
        if(b.stair&&this.onGround&&v.y<=0&&top-p.y<=.224){p.y=top;return;}
        if(before<=min[axis]-radius+.001)p[axis]=min[axis]-radius;
        else if(before>=max[axis]+radius-.001)p[axis]=max[axis]+radius;
        });
      });
    }
    const old=p.y,walking=this.onGround;p.y+=v.y*dt;this.onGround=false;
    world.visit(p.x-radius,p.z-radius,p.x+radius,p.z+radius,b=>{
      if(!b.solid)return;
      eachBox(b,({min,max})=>{
      if(p.x<=min.x-radius+.0001||p.x>=max.x+radius-.0001||
        p.z<=min.z-radius+.0001||p.z>=max.z+radius-.0001)return;
      const top=b.grade?footHeight(b,p):max.y;
      const bottom=b.grade?top-b.h:min.y;
      if(b.transport&&walking&&v.y<=0&&Math.abs(old-top)<.22&&p.z>min.z&&p.z<max.z)this.ride=b;
      const tolerance=walking&&(b.grade||b.stair)?.24:.001;
      if(old>=top-tolerance&&p.y<=top+(this.onGround?0:tolerance)&&v.y<=0){
        p.y=top;v.y=0;this.onGround=true;
      }else if(old+height<=bottom+.001&&p.y+height>=bottom){p.y=bottom-height;v.y=0;}
      });
    });
    if(p.y<=0){p.y=0;v.y=0;this.onGround=true;}
    if(this.onGround)this.hops=0;
    const speed=Math.hypot(v.x,v.z);
    this.walk=damp(this.walk,Math.min(1,speed/6),14,dt);
    this.stride+=Math.min(18,speed*1.93)*dt;
  }
}
