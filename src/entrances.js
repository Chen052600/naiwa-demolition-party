import * as T from 'three';
import {bridges,buildings,BAY,MODEL,STOREY} from './places.js';
import {rng} from './world.js';
const W=BAY/MODEL,H=STOREY/MODEL;
const steel=0x5c6060,cream=0xe1dcd1,stone=0xb2a797;

// Replace a facade bay with a lintel. All supported parts still have an
// owner so damage and reset also work at the ends of an elevated link.
export function openBay(a,x,z,side,l,door,below){
  const y=(l+1)*H-.296;
  const beam=a.block(x,y,z,side?.4:W,.255,side?W:.4,'slab',0xbebbb5);
  if(below)beam.rests(below);
  beam.portal=true;beam.joint=true;beam.edges=[];
  a.box(beam,cream,x,y,z,side?.4:W,.255,side?W:.4);
  if(door){
    a.box(beam,steel,x,y-.273,z,W,.36,.54);
    a.box(beam,0xc5d0d3,x,y-.545,z,W,.085,2.58);
    a.box(beam,cream,x,y-.489,z+1.28,W,.15,.11);
    for(const s of [-1,1])a.box(beam,steel,x+s*(W/2-.048),l*H+1.25,z,.084,2.5,.114);
  }
  return beam;
}

export function skywalks(a,sections){
  const frame=a.world.groups.find(g=>g.name==='教学楼 M');
  for(const link of bridges){
    const {x,z,w,d,levels}=link,top=levels.at(-1)+1;
    a.frame(x,z);
    const ends=[link.a,link.b].map(b=>sections.get(b).bases.filter(p=>
      Math.abs(p.z-z)<d/2&&Math.abs(p.x-x)<w/2+1));
    const bases=ends.flat();
    const n=Math.ceil(w/BAY),dx=w/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*dx-w/2;
      let lower=[];
      for(const level of [...levels,top]){
        const y=level*STOREY;
        const floor=[];
        for(let j=-1;j<=1;j++){
          const p=a.block(u,y-.108,j*BAY,dx,.216,BAY,level===top?'roof':'slab',stone);
          p.rests(...(lower.length?lower:bases));p.deck=level!==3;p.bridge=true;
          a.box(p,level===top?0x79736e:0xc4beba,u,y-.108,j*BAY,dx,.216,BAY,'stone');
          a.box(p,0xafa89c,u,y-.277,j*BAY,.29,.18,BAY);
          if(level<top)a.box(p,0xeeebd3,u,y-.237,j*BAY,1.25,.035,.22,'shine');
          floor.push(p);frame.parts.push(p);
        }
        if(level===top)continue;
        lower=[];
        for(const s of [-1,1]){
          const v=s*(d/2-.18),yc=y+STOREY/2;
          const p=a.block(u,yc,v,dx,STOREY,.36,'glass',0x92a3ac).rests(floor[s+1]);
          p.angle=s>0?0:Math.PI;p.facade=true;p.bridge=true;p.edges=[];
          a.box(p,0x9ab3bd,u,yc,v,dx,STOREY,.34,'window');
          for(const k of [-1,1])a.box(p,cream,u,yc+k*1.655,v,dx,.891,.56,'stone');
          a.box(p,0xa14e47,u,yc-1.048,v,dx,.414,.493,'render');
          for(let k=0;k<4;k++)a.box(p,0x50545a,u+(k/4-.5)*dx,yc,v,.059,2.21,.406);
          a.box(p,0x4d5455,u,yc+.466,v,dx,.068,.394);
          lower.push(p);frame.parts.push(p);
        }
      }
    }
  }
  // The outdoor climbing lanes occupy the east face of the D/E/F court.
  const e=buildings.find(b=>b[5]==='E');
  a.frame(e[0]+(e[3]-1)*BAY/2,e[1],Math.PI/2);
  const width=6*BAY;
  for(let i=-3;i<=3;i++){
    const u=i*BAY;
    a.box(null,i%2?0x456b8d:0xd4a448,u,.035,7,BAY,.067,14);
    for(const du of [-.45,.45])a.box(null,0xf0eee1,u+du,.076,7,.079,.01,13.86);
  }
}

// Seen from the K side, local +x is screen left. Use a free-standing
// frame in front of the parapet and weave the rings at their crossings.
export function climbingSign(a,all,grid,n,far){
  const top=grid.at(-1),y=grid.length*H,z=-far-1.19;
  const bracket=a.block(0,y+1.14,z,7.84,2.44,.23,'metal',steel,false);
  bracket.rests(...[-2,-1,0,1].map(k=>top[(n/2+k)*2+1]));
  all.push(bracket);
  for(const u of [-4.29,-1.48,1.48,4.29]){
    a.bar(bracket,steel,[u,y+.13,z+1.6],[u*.91,y+1.72,z+.24],.055);
    a.bar(bracket,steel,[u*.91,y+.12,z+.24],[u*.91,y+1.72,z+.24],.049);
  }
  for(const h of [.29,1.69])a.box(bracket,steel,0,y+h,z+.24,7.91,.073,.069);
  const path=new T.CatmullRomCurve3(Array.from({length:48},(_,i)=>{
    const t=i*Math.PI/24;
    return new T.Vector3(1.096*Math.cos(t),1.096*Math.sin(t),.139*Math.cos(2*t));
  }),true);
  a.geos.interlock=new T.TubeGeometry(path,72,.105,10,true);
  for(const [i,tint] of [0x1275cc,0xf1b216,0x171b22,0x008652,0xd91335].entries())
    a.put(bracket,'interlock','zinc',tint,(2-i)*1.251,y+(i%2?1.266:2.247),z,1,1,1);
}

export function climbingWall(a,p,x,y,z,i,l,n){
  const ix=i-n/2+3;
  if(ix===2||ix===3){
    a.box(p,0x333537,x,y,z-.52,W,H,.46);
    a.box(p,0x242629,x,y-1.21,z-1.063,W,.207,1.48);
    for(let j=0;j<12;j++)a.box(p,steel,x-W/2+j*W/12,y-.75,z-1.73,.035,.916,.04);
    a.box(p,0x949999,x,y-.3,z-1.73,W,.06,.055);
    return;
  }
  const tint=[0x245caa,0xe9a21b,0,0,0x348350,0xb43040][ix];
  const random=rng(i*179+l*61),offset=l>=2?1.04:.689;
  a.box(p,tint,x,y,z-offset,W-.018,H-.019,.654);
  if(l===1)a.box(p,tint,x,y+.96,z-.899,W,1.42,.713,'solid',-.238);
  for(let k=0;k<16;k++){
    const a0=random(),u=x+(random()-.5)*2.99,v=y+(random()-.5)*3.01;
    const hold=[0xe9c965,0x593537,0xa6ae8c,0xa85328,0x344452][Math.floor(random()*5)];
    a.put(p,'dot','solid',hold,u,v,z-offset-.374-(l===1&&v>y+.5?.26:0),.068+a0*.086,.08+.055*random(),.1,0,0,random()*3);
  }
  if(ix===0||ix===5){
    const u=x+(ix===0?1:-1)*W*.57;
    a.box(p,cream,u,y,z-1.05,.5,H,1.33,'stone');
  }
  if(l===3){
    for(const t of [-1,1])a.box(p,cream,x+1.43*t,y+1.912,z-1.18,.09,.848,.115);
    a.box(p,cream,x,y+2.3,z-1.18,W,.098,.11);
  }
}

// Broad two-flight stairs and a level forecourt. Each tread is a walkable
// surface. The library flights fan out toward the east along a shallow curve.
export function stairsAt(a,s,all,grid){
  const {x,z,width,fan,step,landing,rest,b}=s;
  const rise=STOREY/24,palette=fan?[0xcec1aa,0xc2b59d]:[0xaaa59b,0xb4afa4];
  a.frame(x,z);
  const tile=(u,v,top,w,d,color,platform=false)=>{
    const h=platform?.264:top;
    const p=a.block(u,top-h*.5,v,w,h,d,platform?'slab':'step',color);
    p.stair=true;p.deck=platform;
    a.box(p,color,u,top-h*.5,v,w,h,d,'stone');
    a.box(p,0xe6ded0,u,top-.037,v+d/2,w,.062,.074);
    all.push(p);return p;
  };
  const railing=(p,u,y,v,len,slope,post=true)=>{
    const rail=0x858885;
    a.box(p,rail,u,y+1.02,v,.064,.062,len/Math.cos(slope)+.01,'solid',slope);
    if(post)a.box(p,rail,u,y+.524,v,.059,1.05,.06);
  };
  const cols=fan?12:8;
  // Longitudinal strips describe the curve. Adjacent strips overlap by a
  // few centimetres at the nosing, so the centre route has no diagonal gaps.
  for(let col=0;col<cols;col++){
    const at=col/cols,dx=width/cols;
    const edge=t=>fan?2.75*Math.sin(t*Math.PI*.96):0;
    let start=0;
    for(let j=0;j<=24;j++){
      const q=j/24;
      const left=width*(at-.5)+(fan?11.2*at*q:0);
      const w=dx+(fan?11.2/cols*q:0);
      const u=left+w/2,top=j?STOREY-(j-1)*rise:STOREY;
      const end=landing+j*step+(j>=13?rest:0)+edge(at+.5/cols)*q;
      const depth=end-start,v=(end+start)/2;
      const p=tile(u,v,top,w+.012,depth+.006,palette[j%2],!j);
      if(!j){
        const supports=grid[0].filter((p,k)=>k%2===0&&Math.abs(p.x-x-u)<BAY&&p.z>=z-.6);
        if(supports.length)p.rests(...supports);
        a.box(p,0x776f65,u,top*.5,landing-.22,w,top-.238,.36);
      }
      const slope=j&&j!==13?Math.atan(rise/depth):0;
      if(col%3===0&&col!==Math.floor(cols/2))railing(p,left+.03,top,v,depth,slope,j%3===1||j===0);
      if(col===cols-1)railing(p,left+w-.06,top,v,depth,slope,j%3===1||j===0);
      start=end;
    }
  }
  // A second-storey terrace on each side of M, or a long planted parapet
  // extending to the right of the library staircase.
  for(const dir of (fan?[1]:[-1,1])){
    const count=fan?10:5,d=fan?landing:9.72;
    for(let j=0;j<count;j++){
      const u=dir*(width/2+BAY*(j+.5)),v=d*.5;
      const p=tile(u,v,STOREY,BAY,d,fan?0xb7a892:0xc99360,true);
      const footing=a.block(u,STOREY*.5-.14,d-.55,.69,STOREY-.28,.64,'pier',0x88837b);
      a.box(footing,0x736e67,u,STOREY/2-.14,d-.55,.69,STOREY-.28,.64,'stone');
      p.rests(footing);all.push(footing);
      if(fan){
        a.box(p,0x80745f,u,STOREY+.28,d-.42,BAY,.56,.74);
        for(let k=0;k<12;k++){
          const tx=u+((k+.5)/12-.5)*BAY;
          a.leaf(p,0x486039,tx,STOREY+.57,d-.44,.22,.22,.252);
          a.leaf(p,k%3?0xcb7596:0xe0bcbe,tx,STOREY+.76,d-.41,.172,.158,.144);
        }
      }else{
        const c=STOREY+.74;
        a.post(p,0x625f58,u,STOREY+.36,v,.075,.72);
        a.post(p,0xe6d5bf,u,c,v,.681,.095);
        for(const k of [-1,1]){
          a.box(p,cream,u+k*1.02,c-.28,v,.54,.065,.615);
          a.box(p,cream,u+k*1.28,c-.12,v,.064,.54,.615);
          a.box(p,steel,u+k*1.02,STOREY+.22,v,.071,.44,.424);
        }
        a.box(p,steel,u,STOREY+1,d-.08,BAY,.06,.061);
        for(let m=0;m<5;m++)a.box(p,steel,u+(m-2)*BAY/5,STOREY+.5,d-.08,.041,1,.049);
      }
    }
  }
  a.frame(b[0],b[1],b[6],MODEL);
}
