import * as T from 'three';
import {backdrop} from './backdrop.js';
import {Art} from './art.js';
import {canopy,livingMaterials} from './foliage.js';
import {gates} from './gates.js';
import {school} from './buildings.js';
import {X,Z,gatePins,sites} from './places.js';
import {parkingCourt} from './parking.js';
import {roads} from './layout.js';
import {roadBase,landscape,clearOfPaths} from './grounds.js';
import {rng} from './world.js';
const PI=Math.PI, navy=0x374660;
function grove(a){
  const rand=rng(3127);
  livingMaterials(a);const foliageRandom=rng(833);
  function tree(x,z,blossom=false,k=1){
    const trunk=a.block(x,1.48*k,z,.5*k,2.96*k,.5*k,'tree',0x845334);
    a.shadow(trunk,x,z,k*2.32,k*1.88);
    const crown=a.block(x,4.37*k,z,3.72*k,3.38*k,3.73*k,'leaves',blossom?0xff85ac:0x77bd48,false).rests(trunk);
    canopy(a,trunk,crown,x,z,k,blossom,foliageRandom);
  }
  function bed(x,z,w,d){
    const p=a.block(x,.54,z,w,1.08,d,'hedge',0x439555);
    a.box(p,0xad9c86,x,.158,z,w,.316,d);
    a.box(p,0x4c3723,x,.32,z,w-.137,.068,d-.137);
    a.box(p,0xddcdb6,x,.29,z,w+.056,.076,d+.056);
    const wide=w>d, n=Math.ceil(Math.max(w,d)/.73);
    const petals=rng(832+Math.round(x*812+z*53));
    for(let i=0;i<n;i++){
      const off=(i+.5)/n-.5;
      const u=x+(wide?off*w:0),v=z+(wide?0:off*d);
      const size=.45+rand()*.175;
      const variety=petals();
      const color=variety<.46?0xdc432c:variety<.75?0xffc868:0xffeee7;
      for(let m=0;m<9;m++){
        const t=petals()*Math.PI*2,r=.41*petals(),k=.65+petals()*.73;
        a.put(p,'bud','bud',color,u+r*Math.cos(t),.937+petals()*.213,v+r*Math.sin(t),k,k,k,
          (petals()-.5)*1.7,t,petals()-.44);
      }
      a.put(p,'bush','bush',0xe6f5bf,u,.31,v,size*1.88,size*.87,size*1.78,0,rand()*6);
      for(let j=0;j<18;j++){
        const px=u+foliageRandom()*.91-.45,pz=v+foliageRandom()*.99-.49;
        const r=foliageRandom();
        a.put(p,'blades','blades',j%2?0xb7ba65:0xb9d684,px,.32,pz,7.4,3.76+r*2.1,7.48,0,r*6);
        if(j%2===0)a.put(p,'crown','crown',j%4===0?0xd2eaa8:0xc2dd84,px,.184,pz,.22+r*.093,.123+r*.071,.25,0,r*6);
      }
      for(const side of [-1,1]){
        const h=rand()*.42+.84;
        const x0=u+(wide?0:side*.48),z0=v+(wide?side*.48:0);
        a.put(p,'sprig','sprig',0xfff9e3,x0,.31,z0,h*1.9,h*1.3,h*2.03,0,rand()*6);
        if(rand()>.24)a.put(p,'flowers','flowers',0xffedcb,x0+rand()*.2,.48,z0,h*2.33,h*3.27,h*2.18,0,rand()*6);
      }
    }
  }
  for(const [i,[u,v]] of gatePins.entries()){
    const x=X(u),z=Z(v);
    for(const s of [-1,1]){
      if(i===1){
        tree(x+10,z+s*12.1,false,1.21);
        tree(x+19,z+s*10.6,false,1.24);
        bed(x+6,z+s*9,5.2,1.21);
        bed(x+15,z+s*8.4,7,1.4);continue;
      }
      tree(x+s*14.3,z+6.3,false,1.37);tree(x+s*11.26,z+15.4,false,1.41);
      tree(x+s*17,z+24,false,1.63);bed(x+s*12,z+4.86,5.3,1.64);bed(x+s*8.87,z+14.72,1.52,8.4);
      for(let l=0;l<6;l++){
        const dx=x+s*10.91,dz=z-10-l*8.5;
        if(clearOfPaths(dx,dz,1.32)){tree(dx,dz,i===0&&l===3,.96+rand()*.42);bed(dx,dz-3.51,1.46,4.81);}
      }
    }
  }
  const used=new Set();
  function natural(x,z,pink,scale){
    const key=Math.round(x/5)+':'+Math.round(z/5);
    if(used.has(key)||!clearOfPaths(x,z,1.16))return;
    if(roads.some(([cx,cz,w,d])=>Math.abs(cx-x)<w/2+.25&&Math.abs(cz-z)<d/2+.25))return;
    used.add(key);tree(x,z,pink,scale);
    const r=foliageRandom;
    for(let j=0;j<18;j++){
      const s=r()*2.6+1.39,angle=r()*6.28,t=.3+r()*1.63;
      const x0=x+t*Math.sin(angle),z0=z+t*Math.cos(angle);
      a.put(null,'blades','blades',j%2?0xdbe4a3:0x9fc476,x0,-.047,z0,s,s*.81,s,0,angle);
      if(j===0&&r()>.46)a.put(null,'flowers','flowers',0xfef7da,x0,-.044,z0,1.8,2,1.8,0,angle);
    }
  }
  for(const [i,[x,z,w,h]] of roads.entries()){
    if(i===1||i===3||i===5||i===2||i===43||i===47)continue;
    const wide=w>h;
    const n=Math.floor(Math.max(w,h)/(i===7?7:i>=28?10.7:11.35));
    for(const s of [-1,1])for(let j=0;j<n;j++){
      const xx=x+(wide?(j/n-.5)*w:s*(w/2+2.23));
      const zz=z+(wide?s*(h/2+2.29):(j/n-.5)*h);
      if(Math.hypot(xx-X(1680),zz-Z(596))<23)continue;
      natural(xx,zz,i===7||i===6&&j%5===0,.98+rand()*.79);
    }
  }
  for(const [x,z] of parkingCourt(a))tree(x,z,false,.58+rand()*.117);
  // Paired rows of trees in the forecourt of the third dining hall.
  for(const v of [552,571])for(const u of [1161,1171,1182,1207,1218,1229])
    natural(X(u),Z(v),false,1.12+rand()*.25);
  // Northeast courtyard space on the newer plan is green space, not extra dormitories.
  for(const [u,v,w,h] of [[1437,390,95,32],[1554,390,58,35],[1553,496,85,20],[1468,529,61,10]]){
    for(let j=0;j<22;j++)natural(X(u+w*rand()),Z(v+h*rand()),false,.96+rand()*.71);
  }
  for(let i=0;i<155;i++){
    const u=1026+rand()*228,v=798+rand()*279;
    if(u<1149&&v<943||v>959&&u<1129)natural(X(u),Z(v),i%5===0,.66+rand()*.74);
  }
  for(const [u,v,w,h] of [[1586,688,29,32],[1343,630,151,37],[1384,942,221,53],[782,942,240,117],[1360,814,131,108]]){
    for(let i=0;i<68;i++){
      const x=X(u+rand()*w),z=Z(v+rand()*h);
      if(Math.hypot(x-X(1432),z-Z(862))<15)continue;
      natural(x,z,false,.92+rand()*.76);
    }
  }
  // Clumps along grass verges, with the centre of walkways left clear.
  for(let i=0;i<7000;i++){
    const r=foliageRandom,road=roads[i%11],[u,v,w,h]=road;
    const wide=w>h,side=i%2?1:-1,p=r()-.5;
    const x=u+(wide?p*w:side*(w/2+2.3+r()*4.6));
    const z=v+(wide?side*(h/2+2.3+r()*4.6):p*h);
    if(roads.some(([a,b,w,d])=>Math.abs(x-a)<w/2+1.35&&Math.abs(z-b)<d/2+1.35))continue;
    if(!clearOfPaths(x,z,.34))continue;
    const k=r()*2+1.79;
    a.put(null,'blades','blades',i%2?0xe4edc5:0xd7cba5,x,-.045,z,k,k*.79,k,0,r()*6.28);
    if(i%55===1)a.put(null,'sprig','sprig',0xf6ffdc,x,-.04,z,1,1.27,1,0,r()*6.28);
  }
  backdrop(a);
}
function details(a){
  const rand=rng(786);
  a.banner('campusBanner',128,320,(c,w,h)=>{
    c.fillStyle='#ac352f';c.fillRect(0,0,w,h);
    c.fillStyle='#fff2df';c.fillRect(32,82,64,3);c.fillRect(32,298,64,2);
    c.fillStyle='white';c.font='bold 47px KaiTi, serif';c.textAlign='center';
    c.fillText('燕',64,166);c.fillText('理',64,223);
    c.font='bold 25px Arial';c.fillText('YIT',64,275);
  });
  function light(x,z,s=1,banner=false){
    const p=a.block(x,2.66,z,.22,5.32,.22,'metal',navy);
    a.post(p,navy,x,2.54,z,.071,5.06);a.post(p,0x505575,x,.416,z,.175,.81);
    a.bar(p,navy,[x,4.81,z],[x+s*.92,5.29,z],.069);
    a.box(p,navy,x+.95*s,5.26,z,.98,.17,.42);
    a.box(p,0xfff4cf,x+.95*s,5.17,z,.84,.061,.35,'shine');
    if(banner){
      a.box(p,0xf64939,x+.52*s,3.51,z,.89,2.21,.06);
      a.label(p,'campusBanner',x+.52*s,3.51,z+.037,.89,2.21);
      a.label(p,'campusBanner',x+.52*s,3.51,z-.037,.89,2.21,PI);
    }
  }
  function bench(x,z,turn=1){
    const p=a.block(x,.56,z,2.91,1.12,.94,'wood',0xb26031);
    for(const s of [-1,1])a.box(p,navy,x+s*1.06,.345,z,.11,.69,.69);
    for(let i=-1;i<=1;i++)a.box(p,0xca7746,x,.698,z+.241*i,2.91,.11,.215);
    for(let i=0;i<2;i++)a.box(p,0xea9453,x,.859+i*.238,z-.42*turn,2.91,.224,.112);
    a.shadow(p,x,z,1.89,.617);
  }
  for(const s of [-1,1]){
    for(let i=0;i<21;i++)light(8.67*s,55-i*11.2,-s,true);
    for(let j=0;j<38;j++)light(X(1680)-9-j*16,Z(596)+8.46*s,1,false);
    for(let j=0;j<11;j++){
      const x=X(800)+j*14;
      if(clearOfPaths(x,Z(785)+s*6.9,1))bench(x,Z(785)+s*6.9,-s);
    }
    for(let i=0;i<26;i++)light(X(778)+6.78*s,54-i*12,-s);
    for(let j=0;j<10;j++){
      const x=X(473)+j*12;
      if(clearOfPaths(x,Z(659)+s*3.69,1))bench(x,Z(659)+s*3.69,-s);
    }
  }
  // Litter of petals and small flowers across the paving and the lawns.
  for(let j=0;j<710;j++){
    const near=j<126;
    const x=near?(rand()-.5)*24:(rand()-.5)*200-39;
    const z=near?55+rand()*43:rand()*195-124;
    const c=[0xc5a177,0x9d8b4c,0x7e682c,0xa09b68,0x956e32][j%5];
    a.put(null,'dot','solid',c,x,near?.048:.012,z,.032+rand()*.059,.018,.032,0,j,0);
  }
}
export function campus(scene,world){
  const a=new Art(scene,world);roadBase(a);gates(a);school(a);landscape(a);grove(a);details(a);a.finish();
}
