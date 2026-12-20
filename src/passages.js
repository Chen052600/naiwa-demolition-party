import * as T from 'three';
import {BAY,STOREY,MODEL} from './places.js';
import {openBay} from './entrances.js';

const W=BAY/MODEL,H=STOREY/MODEL;
const stone=0xe1d9ca,trim=0xbab3a6,metal=0x515459,red=0x9a5146;

// index is always measured from the front, including on the reversed rear row.
export function inPassage(wing,index,level){
  const p=wing.passage;
  return p&&level<p.levels&&index>=p.start&&index<p.start+p.count;
}

// Take the slab out of the double-height gate and carry its upper floors
// on real jambs. All dimensions here are local to the east or west face.
export function arcade(a,wing,all,bases,far){
  if(!wing.passage)return;
  const {start,count,levels}=wing.passage;
  const width=count*W,mid=(start+count/2-wing[2]/2)*W,height=H*levels;
  const tall=levels===2;
  const beams=new Map();
  for(const side of [-1,1]){
    const edge=mid+side*(width/2-.05);
    // Line the passage all the way through. No desks or glass across the route.
    const slices=wing[3]-1;
    let lower;
    for(let j=0;j<slices;j++)for(let l=0;l<levels;l++){
      const z=(j+.5)*W-far,y=(l+.5)*H;
      const p=a.block(edge,y,z,.27,H,W,'wall',trim);
      p.facade=true;p.edges=[];p.angle=wing[6]-side*Math.PI/2;
      a.box(p,tall?stone:0xb49d8b,edge,y,z,.27,H,W,'stone');
      a.box(p,metal,edge-side*.142,l*H+.22,z,.038,.43,W);
      all.push(p);
      if(l===0)bases.push(p);else p.rests(lower);
      lower=p;
    }
  }
  for(const s of [-1,1]){
    const z=far*s,columns=tall?[-6.3,-3.02,3.02,6.3]:[-1.43,1.43];
    const stems=columns.map(dx=>{
      const x=mid+dx,w=tall?.68:.32;
      const p=a.block(x,height/2,z,w,height,.63,'pier',stone);
      all.push(p);bases.push(p);
      a.box(p,stone,x,height*.5,z,w,height,.68,'stone');
      a.box(p,trim,x,.244,z,w+.15,.49,.79,'stone');
      a.box(p,stone,x,tall?3.44:2.71,z,w+.15,.27,.79,'stone');
      return p;
    });
    const lintels=[];
    for(let j=0;j<count;j++){
      const i=start+j,x=mid+(j+.5-count/2)*W;
      const p=openBay(a,x,z,0,levels-1,false);
      const k=tall?[0,1,1,2][j]:0;
      p.rests(stems[k],stems[k+1]);all.push(p);
      beams.set((i+1)*s,p);lintels.push(p);
      if(!tall)a.box(p,trim,x,height-.346,z,W,.347,.71,'stone');
    }
    if(tall){
      // Three spans, the centre arch wider and higher than the flanking pair.
      for(const [j,dx] of [-4.66,0,4.66].entries()){
        const center=j===1,r=center?2.68:1.3,rise=center?2.14:1.19;
        const key=center?'courtArchWide':'courtArchSide',x=mid+dx,base=3.44;
        if(!a.geos[key]){
          const sh=new T.Shape();
          sh.moveTo(-r,height-base-.14);sh.lineTo(-r,0);
          sh.absellipse(0,0,r,rise,Math.PI,0,true);
          sh.lineTo(r,height-base-.14);sh.closePath();
          a.geos[key]=new T.ExtrudeGeometry(sh,{depth:.55,bevelEnabled:false,curveSegments:22});
        }
        const p=a.block(x,(height+base+rise)/2,z,2*r,height-base-rise,.55,'pier',stone);
        p.rests(stems[j],stems[j+1]);all.push(p);
        a.put(p,key,'stone',stone,x,base,z-.275,1,1,1);
        for(let k=0;k<24;k++){
          const t=k*Math.PI/24,u=(k+1)*Math.PI/24;
          const point=t=>[x+r*Math.cos(t),base+rise*Math.sin(t),z+s*.322];
          a.bar(p,0xf1ebdc,point(t),point(u),.095);
        }
      }
    }else{
      for(const side of [-1,1]){
        const x=mid+side*1.36,v=z+s*1.32;
        const rail=a.block(x,.47,v,.109,.94,2.54,'pier',metal).rests(stems[side<0?0:1]);
        all.push(rail);
        for(const h of [.34,.57,.94])a.box(rail,metal,x,h,v,.052,.057,2.54);
        for(let k=-1;k<=1;k++)a.post(rail,metal,x,.48,v+k*1.23,.052,.96);
      }
    }
    for(let j=0;j<count;j++){
      const x=mid+(j+.5-count/2)*W;
      for(let k=1;k<=2;k++)a.box(lintels[j],0xf6eed0,x,height-.314,s*far*k/3,1.4,.055,.244,'shine');
    }
  }
  return beams;
}

// B has two tall side lights and a round-headed glazed stairwell above a
// curved portico. The lower wings are recessed behind the columns.
export function bEntrance(a,all,bases,grid,far){
  const pi=Math.PI,top=5*H;
  // Four low granite risers project further in the middle of the portico.
  // Segment both the tread and its collider to follow the rounded nose.
  for(let i=-6;i<=6;i++){
    const width=Math.abs(i)===6?5.79:.608;
    const x=Math.abs(i)===6?Math.sign(i)*(5.5*.608+width*.5):i*.608;
    const edge=3.19+.98*Math.max(0,1-(x/3.36)**2);
    for(let k=0;k<4;k++){
      const h=.149*(4-k),length=k?.367:edge-.25;
      const z=far+edge+k*.367-length/2;
      const step=a.block(x,h/2,z,width,h,length,'step',trim);
      step.stair=true;all.push(step);
      a.box(step,0xa29990,x,h/2,z,width,h,length,'stone');
      a.box(step,0xd9d1c6,x,h-.032,z+length/2-.062,width,.064,.144);
    }
  }
  for(const s of [-1,1])for(const i of [-1,0,1]){
    const x=s*(5.32+1.248*i),z=far+5.068;
    const box=a.block(x,.388,z,1.193,.776,.847,'hedge',0x753f35);
    all.push(box);
    a.box(box,0x773c31,x,.243,z,1.193,.486,.847,'brick');
    a.box(box,0x8f5447,x,.49,z,1.25,.087,.913);
    if(i===0)a.put(box,'bush','bush',0x7d9c51,x,.47,z,1.736,1.34,1.672);
    else for(let j=-2;j<=2;j++){
      a.leaf(box,0x61733a,x+j*.215,.573,z,.177,.124,.314);
      a.leaf(box,j%2?0xbe4345:0xa93a4c,x+j*.219,.708,z,.14,.093,.19,true);
    }
  }
  a.banner('bEntryText',512,142,(c,w,h)=>{
    c.fillStyle='#e6ddd0';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 85px Microsoft YaHei,sans-serif';c.fillText('教 学 楼',w/2,55);
    c.font='23px Georgia,serif';c.fillText('Teaching Building',w/2,116);
  });
  a.box(grid[1][6],0x424a4b,0,3.698,far+.511,3.27,1.02,.122);
  a.label(grid[1][6],'bEntryText',0,3.713,far+.583,2.889,.843);
  for(let l=0;l<5;l++){
    const row=grid[l],y=(l+.5)*H;
    for(const s of [-1,1]){
      const edge=row[2*(s<0?0:6)];
      a.box(edge,red,s*11.18,y,far+.533,.68,H,1.041,'brick');
      a.box(edge,red,s*8.59,y,far+.488,.77,H,.95,'brick');
    }
    const center=row[6];
    if(l>=2&&l<4){
      for(let j=-5;j<=5;j++){
        const t=j*.101;
        const x=Math.sin(t)*4.88,z=far-3.18+Math.cos(t)*4.88;
        a.box(center,red,x,l*H+.23,z,.505,.89,.29,'brick',0,t);
        a.box(center,stone,x,l*H+.719,z,.52,.116,.38,'solid',0,t);
        a.box(center,trim,x,l*H-.13,z-.61,.54,.18,1.36,'solid',0,t);
      }
    }
    if(l===4){
      a.geos.fanlight=new T.CircleGeometry(1,32,0,Math.PI);
      a.put(center,'fanlight','window',0x8d9ca1,0,top-.076,far+.539,1.747,1.746,1);
      for(let j=0;j<24;j++){
        const t=(j+.5)*pi/24;
        a.box(center,red,1.934*Math.cos(t),top-.08+1.934*Math.sin(t),far-.67,.272,.435,2.91,'brick',0,0,t-pi/2);
        a.box(center,stone,1.731*Math.cos(t),top-.08+1.731*Math.sin(t),far+.59,.244,.094,.131,'solid',0,0,t-pi/2);
      }
      for(const dx of [-.59,.59])a.box(center,trim,dx,top-.735,far+.584,.056,4.609,.061);
      for(const dy of [-1.7,-.82,0,.82])a.box(center,trim,0,top-.076+dy,far+.589,dy<0?3.22:2*Math.sqrt(2.94-dy*dy),.062,.065);
    }
  }
  for(const dx of [-8.08,-5.14,-2.19,2.19,5.14,8.08]){
    const p=a.block(dx,3.05,far+2.51,.46,6.1,.46,'pier',stone);
    bases.push(p);all.push(p);
    a.post(p,stone,dx,3.02,far+2.51,.239,6.04);
    for(const y of [.686,5.86])a.post(p,trim,dx,y,far+2.51,.337,.37);
  }
  for(let k=-2;k<=2;k++){
    const x=k*W;
    const slab=a.block(x,6.153,far+1.61,W,.306,2.78,'slab',trim);
    slab.rests(grid[1][(3+k)*2]);all.push(slab);
    a.box(slab,stone,x,6.153,far+1.61,W,.306,2.78,'stone');
    if(k){
      a.box(slab,red,x,6.611,far+2.94,W,.86,.24,'brick');
      a.box(slab,stone,x,7.073,far+2.94,W,.118,.39);
    }else for(let j=-5;j<=5;j++){
      const t=j*.103,x2=Math.sin(t)*3.33,z=far+.13+Math.cos(t)*3.33;
      a.box(slab,red,x2,6.611,z,.359,.86,.24,'brick',0,t);
      a.box(slab,stone,x2,7.073,z,.379,.118,.39,'solid',0,t);
      a.box(slab,trim,x2,6.14,z-.28,.371,.306,.75,'solid',0,t);
    }
  }
}
