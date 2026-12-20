import * as T from 'three';
import {MODEL,STOREY} from './places.js';
import {incline} from './world.js';

const H=STOREY/MODEL,run=9.9,span=1.58,velocity=2.16;
const steel=0x747a7a,ink=0x262a2c;

// One continuous collision slope under moving treads. It never changes
// height at rest, so a foot or an inert fragment doesn't chatter on the seams.
function treads(a,p,x,low,z){
  const count=23,pitch=run/count,step=H/count;
  const body=new T.InstancedMesh(a.geos.box,a.mats.zinc,count*2);
  const frame=a.offset.clone(),matrix=new T.Matrix4();
  body.matrixAutoUpdate=false;body.matrix.copy(frame);
  body.receiveShadow=true;
  body.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let j=0;j<count;j++){
    body.setColorAt(2*j,new T.Color(0x434748));
    body.setColorAt(2*j+1,new T.Color(0xf3c449));
  }
  function animate(){
    const offset=((p.transport*a.world.time/(pitch*MODEL))%1+1)%1;
    for(let j=0;j<count;j++){
      const u=j+offset,cx=x-run*.5+pitch*u,y=low+H-step*u;
      body.setMatrixAt(2*j,matrix.makeScale(pitch+.004,step+.04,span-.178).setPosition(cx,y-step*.5-.02,z));
      body.setMatrixAt(2*j+1,matrix.makeScale(.043,.018,span-.19).setPosition(cx+pitch*.43,y+.008,z));
    }
    body.instanceMatrix.needsUpdate=true;
  }
  animate();body.computeBoundingSphere();body.boundingSphere.radius+=1;
  body.onBeforeRender=animate;
  a.scene.add(body);
  p.visuals.push((on,delta)=>{
    body.visible=on;body.matrix.copy(frame);
    if(delta)body.matrix.premultiply(delta);
    body.matrixWorldNeedsUpdate=true;
  });
}

export function escalators(a,all,grid,far){
  for(let f=0;f<=1;f++){
    const x=f?-11.55:11.55,low=f*H,y=low+H/2;
    const len=Math.hypot(run,H),slope=-Math.atan(H/run);
    for(const dir of [-1,1]){
      const z=far+2.85+dir*.843;
      const pieces=f?[grid[1][6],grid[1][10]]:[grid[0][20],grid[0][24]];
      const p=a.block(x,y-.19,z,run,.38,span,'step',steel).rests(...pieces);
      incline(p,-H/run,0);
      p.stair=true;p.transport=dir*velocity;p.flight=f;
      all.push(p);
      a.box(p,steel,x,y-.271,z,len,.185,span,'zinc',0,0,slope);
      treads(a,p,x,low,z);
      for(const side of [-1,1]){
        const v=z+side*span*.485;
        a.box(p,0x92acaf,x,y+.427,v,len,.907,.053,'window',0,0,slope);
        a.box(p,ink,x,y+.941,v,len+.203,.087,.142,'zinc',0,0,slope);
        a.box(p,steel,x,y-.067,v,len+.028,.24,.124,'zinc',0,0,slope);
        for(const s of [-1,1]){
          const u=x+s*run*.5,h=low+(s>0?0:H);
          a.box(p,ink,u+s*.35,h+.945,v,.79,.087,.142);
          a.box(p,steel,u+s*.62,h+.48,v,.174,.926,.163);
          a.box(p,s===-dir?0x55db86:0xe15641,u+s*.62,h+.65,v,.2,.14,.176,'shine');
        }
      }
    }
  }
}
