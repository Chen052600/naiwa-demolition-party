import * as T from 'three';
import {parking} from './places.js';
import {surfaces} from './art.js';
import {rng} from './world.js';

const paint=[0xf0eeeb,0xd3d7db,0x232933,0x36383b,0xe2e2dc,0xadb4ba,0x8e302a,0x344a63,0x454c50,0xf3f4f4];
const ink=0x202328,alloy=0xbcc3c4,white=0xf6f5ed;

// Profile from the rear bumper to the nose. Chamfered corners keep the
// silhouettes of the two car bodies distinct at pedestrian eye level.
function shell(rows){
  const pos=[],idx=[];
  for(const [i,[z,w,base,top,rake]] of rows.entries()){
    const corners=[[-w+.06,base],[-w,base+.09],[-w,base+.17],[-w+rake,top-.048],
      [-w+rake+.105,top],[w-rake-.105,top],[w-rake,top-.048],[w,base+.17],[w,base+.09],[w-.06,base]];
    for(const [j,[x,y]] of corners.entries()){
      pos.push(x,y,z);
      const a=i*10+j,b=i*10+(j+1)%10;
      if(i)idx.push(a-10,a,b,b,b-10,a-10);
    }
  }
  const end=pos.length/3-10;
  for(let j=1;j<9;j++)idx.push(0,j,j+1,end,end+j+1,end+j);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}
function vehicle(a,x,z,reverse,van,color){
  const yaw=reverse?Math.PI:0;
  a.frame(x,z,yaw);
  const roof=van?1.87:1.558,end=van?-1.64:-.974;
  const p=a.block(0,roof*.5,0,1.98,roof,4.98,'metal',color);
  p.vehicle=true;
  const body=(shape,mat,c)=>a.put(p,shape,mat,c,0,0,0,1,1,1);
  body('carBody','carPaint',color);body(van?'suvCab':'sedanCab','carGlass',0x43505b);
  const box=(c,u,y,v,w,h,d,m='carPaint')=>a.box(p,c,u,y,v,w,h,d,m);
  box(color,0,roof-.032,(end+.52)/2,1.58,.085,.584-end);
  box(ink,0,.26,0,1.91,.156,4.77);
  a.shadow(p,0,0,1.44,2.95);
  for(const s of [-1,1]){
    const front=s>0;
    box(front?ink:color,0,.63,s*2.477,1.49,.31,.082);
    box(ink,0,.39,s*2.472,1.68,.126,.073);
    box(0x426394,0,.65,s*2.524,.498,.164,.03);
    for(const y of [.524,.753])box(0x75797a,0,y,2.525,1.46,.023,.027);
    for(const side of [-1,1]){
      box(front?0xe3eef3:0xab2423,side*.747,.828,s*2.474,.47,.144,.053,'solid');
      box(front?0xd9b373:0xe53526,side*.929,.81,s*2.45,.085,.114,.064,'solid');
    }
    // Pillars, sill, door seams and a body-coloured mirror.
    for(const [u,v] of [[van?-1.96:-1.794,end],[-.186,-.186],[1.38,.52]])
      a.bar(p,u===v?ink:color,[s*.959,1.012,u],[s*.795,roof-.056,v],u===v?.061:.055);
    box(alloy,s*.967,1.016,-.224,.036,.035,van?3.67:3.26);
    box(ink,s*1.006,.69,-.187,.022,.643,.017);
    for(const v of [-1.2,.05])box(alloy,s*1.012,.92,v,.038,.044,.239);
    a.leaf(p,color,s*1.048,1.121,1.01,.154,.094,.117);
    if(van)box(0x616973,s*.643,roof+.05,-.49,.06,.072,1.95);
    for(const v of [-1.56,1.57]){
      const wheel=(c,u,r,d)=>a.put(p,'tire','solid',c,s*u,.401,v,r,d,r,0,0,Math.PI/2);
      wheel(0x17181a,.989,.374,.19);
      wheel(0x80858c,1.091,.252,.025);
      wheel(0x333a3d,1.11,.211,.025);
      wheel(alloy,1.128,.085,.027);
      for(let k=0;k<5;k++){
        const t=k*Math.PI/2.5;
        a.box(p,alloy,s*1.129,.401+.126*Math.cos(t),v+.126*Math.sin(t),.028,.196,.044,'zinc',t);
      }
    }
  }
  a.frame();
}

// Aerial 352 / 384 / 392. Four long planting strips with a double row
// of perpendicular parking, paired stalls and an aisle between the rows.
export function parkingCourt(a){
  const {x,z,w,d,spacing}=parking,random=rng(381);
  // Light, weathered concrete in the photographs. Use a larger repeat
  // than the stone trim, with fine expansion joints separate from paint.
  const paving=a.floor(x,z,w,d,.019,0xb4b2ac,surfaces.plaster?'plaster':null);
  if(surfaces.plaster){
    const m=paving.material;
    m.map.repeat.set(w/7.2,d/7.2);m.normalMap.repeat.copy(m.map.repeat);
    m.normalScale.setScalar(.54);m.color.set(0xbcbab6).multiplyScalar(2.27);
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 tex=texture2D(map,vMapUv).rgb;
        float fine=texture2D(map,vMapUv*4.91).r;
        vec2 seam=abs(fract(vMapUv*vec2(2.025,1.565))-.5);
        float joint=1.-smoothstep(.0015,.003+fwidth(seam.x)*.35,min(seam.x,seam.y));
        diffuseColor.rgb*=clamp(.259+tex*.893+fine*.252,.26,.81)*(1.-.165*joint);
      `);
    };
    m.customProgramCacheKey=()=>'parking-concrete';
  }
  a.mats.carPaint=new T.MeshPhongMaterial({shininess:63,specular:0x4c535b});
  a.mats.carGlass=new T.MeshPhongMaterial({shininess:82,specular:0x91a8bb});
  a.geos.tire=new T.CylinderGeometry(1,1,1,20);
  a.geos.carBody=shell([[-2.49,.941,.312,.91,.04],[-2.28,1,.282,1.034,.034],
    [-1.48,1.012,.28,1.069,.06],[1.356,1.017,.28,1.048,.055],[2.29,.997,.307,.938,.06],[2.49,.95,.329,.908,.051]]);
  a.geos.sedanCab=shell([[-1.797,.955,.862,1.09,.01],[-.974,.964,.868,1.548,.167],
    [.53,.967,.873,1.548,.166],[1.382,.969,.834,1.059,.038]]);
  a.geos.suvCab=shell([[-1.96,.95,.85,1.097,.03],[-1.64,.962,.87,1.85,.158],
    [.53,.967,.878,1.85,.166],[1.382,.962,.838,1.054,.038]]);
  const planters=[],pitch=7.12,space=3.055,depth=5.5;
  const stripe=(u,v,dx,dz)=>a.box(null,white,x+u,.043,z+v,dx,.014,dz);
  function bed(u,v,dx,dz){
    const p=a.block(x+u,.137,z+v,dx,.274,dz,'hedge',0x665232,false);
    a.box(p,0xb7b3a9,p.x,.099,p.z,dx,.175,dz);
    a.box(p,0x625641,p.x,.189,p.z,dx-.132,.068,dz-.132);
    const n=Math.ceil(Math.max(dx,dz)/.92);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n-.5;
      a.put(p,'bush','bush',i%3?0x8b945c:0x9d954c,p.x+(dx>dz?t*dx:0),.135,
        p.z+(dz>dx?t*dz:0),1.36,.83+.164*random(),1.43,0,random()*6.28);
    }
  }
  function stop(u,v){
    const p=a.block(x+u,.091,z+v,2.05,.182,.145,'metal',ink,false);
    p.wheelStop=true;
    a.box(p,ink,p.x,.105,p.z,2.05,.147,.145);
    for(const s of [-1,1])a.box(p,0xe6bb42,p.x+.663*s,.109,p.z,.409,.15,.15);
  }
  function bay(u,v,s){
    const middle=v+s*(depth/2+.564);
    for(const dx of [-space,0,space])stripe(u+dx,middle,.091,depth);
    stripe(u,middle-s*depth*.49,space*2,.109);
    for(const sign of [-1,1]){
      const cx=u+sign*space/2;
      stop(cx,middle-s*1.883);
      if(random()<.184){
        vehicle(a,x+cx+(random()-.5)*.205,z+middle+s*.18,(s<0)!==(random()<.21),
          random()<.34,paint[Math.floor(random()*paint.length)]);
      }
    }
  }
  for(let i=-2;i<=2;i++){
    const v=(i+.5)*spacing,sides=i===2?[-1]:[-1,1];
    for(let k=-5;k<=5;k++){
      const u=k*pitch;
      if(i<2&&k<5)bed(u+pitch/2,v,pitch,1.07);
      for(const s of sides){
        bed(u,v+s*3.36,.943,5.66);
        if(k<5)bay(u+pitch/2,v,s);
        if((k+i)%3===0)planters.push([x+u,z+v+s*4.932]);
      }
    }
  }
  // The northern perimeter faces into the lot, without a second row.
  for(let k=-5;k<=5;k++){
    const u=k*pitch;
    bed(u,-spacing*2.5+3.36,.943,5.66);
    if(k<5)bay(u+pitch/2,-spacing*2.5,1);
  }
  for(let i=-2;i<=2;i++){
    const v=i*spacing;
    for(let j=-8;j<=8;j++)stripe(j*4.1,v,2.12,.108);
    for(const s of [-1,1]){
      const u=s*30.2,v0=v+s*1.393;
      stripe(u,v0,2.25,.168);
      for(const q of [-1,1])a.box(null,white,x+u+s*.786,.044,z+v0+q*.207,.878,.016,.144,'solid',0,s*q*.513);
    }
  }
  // Short longitudinal dashes leave the aisle mouths free at both ends.
  for(const s of [-1,1])for(let i=-2;i<2;i++)for(const j of [-1,0,1])
    stripe(s*39.88,(i+.5)*spacing+j*4, .108,1.97);
  return planters;
}
