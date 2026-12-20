import * as T from 'three';
import {plazas} from './plazas.js';
import {pond} from './pond.js';
import {canvasTexture} from './art.js';
import {grandstand} from './stand.js';
import {X,Z,UNIT,BAY,sites,buildings,gatePins,stairs,bridges,passages,parking} from './places.js';
import {lake,roads,fields,courts} from './layout.js';
import {rng,clamp} from './world.js';

const PI=Math.PI,navy=0x374660;
export function roadBase(a){
  const ground=a.floor(-182,-200,1580,1330,-.045,0xb1ce7d,'grass');
  for(const [i,[x,z,w,d]] of roads.entries()){
    const big=i<10;
    // Separate polygon offsets keep coplanar curbs and the court paving stable at long distances.
    const step=i*.000055;
    a.floor(x,z,w+(big?4:2),d+(big?4:2),-.029+step,0xe0d4bc,'tile');
    a.floor(x,z,w,d,(big?.018:.003)+step,i===7?0xd7bfa7:big?0x788292:0xbdb7aa,big?'asphalt':'tile');
    if(big&&i!==7){
      const north=d>w;
      for(const s of [-1,1]){
        const xx=north?x+s*(w*.5-.38):x,zz=north?z:z+s*(d*.5-.38);
        a.box(null,0xf5ecd5,xx,.023,zz,north?.075:w,.008,north?d:.075);
        if(i<5)for(let j=6;j<(north?d:w);j+=6.8){
          const u=north?x+s*3.55:x-w/2+j,v=north?z-d/2+j:z+s*3.55;
          if(i===4&&u<X(950))continue;
          a.box(null,0xffefd0,u,.032,v,north?.11:2.6,.006,north?2.6:.11);
        }
      }
    }
  }
  for(const [i,[u,v]] of gatePins.entries()){
    const x=X(u),z=Z(v),yaw=i===1?PI/2:0;
    a.frame(x,z,yaw);
    for(const s of [-1,1]){
      a.box(null,0xe4d8c9,10.42*s,-.055,.5,10.38,.2,16.7);
      for(const z0 of [-19,9])for(let j=0;j<5;j++)a.box(null,0xfff9dc,s*(.57+j*.881),.036,z0,.49,.011,2.36,'shine');
    }
    if(i===1)a.box(null,0xffc756,0,.036,1,.13,.011,59,'shine');
    a.frame();
  }
  for(const [x,z,n,d,l,name,yaw] of buildings){
    const side=Math.abs(Math.sin(yaw))>.5;
    a.floor(x,z,(side?d-1:n)*BAY+3,(side?n:d-1)*BAY+3,-.018,0xd0bdad,'tile');
    if(name){
      const dining=name.endsWith('餐厅'),broad=['综合区','国际学院'].includes(name);
      const depth=dining?14:broad?18:11.4,width=dining?n*BAY+1.6:broad?26:14;
      const len=(d-1)*BAY*.5+depth/2-.08;
      a.floor(x+len*Math.sin(yaw),z+len*Math.cos(yaw),side?depth:width,side?width:depth,-.015,0xe0d4bc,'tile');
    }
  }
  // Tile the entries continuously, including the recessed mouths at B.
  for(const p of passages){
    const west=p.x-p.w/2-(p.levels===2?16:12);
    const east=p.x+p.w/2+(p.levels===2?8:25);
    a.floor((west+east)/2,p.z,east-west,p.d+.42,.021,0xe1d9c7,'tile');
  }
  a.floor(X(1145),Z(694),69*UNIT,66*UNIT,.022,0xe7dacf,'tile');
  a.floor(0,Z(699),286*UNIT,70*UNIT,.028,0xf1d2c7,'tile');
  for(const [u,v] of [[1179,695],[1398,695]]){
    a.put(null,'disc','solid',0xeee0c8,X(u),.039,Z(v),6,6,1,-PI/2);
    a.put(null,'disc','solid',0x72af55,X(u),.041,Z(v),5.6,5.6,1,-PI/2);
  }
}
export function landscape(a){
  plazas(a);
  // A curved waterline, wind-driven highlights and fresnel color on Puyu Garden's pond.
  const path=new T.CatmullRomCurve3(lake.map(([u,v])=>new T.Vector3(X(u),0,Z(v))),true);
  const ring=path.getPoints(150);
  const geom=new T.ShapeGeometry(new T.Shape(ring.map(q=>new T.Vector2(q.x,-q.z))));
  const water=pond(geom);a.scene.add(water);
  const fr=rng(137);
  a.mats.shore=new T.MeshLambertMaterial({map:a.mats.stone.map,normalMap:a.mats.stone.normalMap,color:new T.Color(6.29,6.29,6.25)});
  for(let i=0;i<150;i++){
    const p=ring[i],q=ring[i+1],big=i%6===0;
    const nearDeck=p.x<X(1182)&&p.z<Z(866);
    a.bar(null,0x776e5b,[p.x,.048,p.z],[q.x,.048,q.z],.116);
    if(nearDeck)continue;
    const radius=fr()*.39+.26;
    a.put(null,'leaf','shore',[0x776958,0x938571,0x565b49][i%3],p.x,.072,p.z,
      radius*(1.1+fr()),radius*(.46+fr()*.31),radius*1.12,fr()*.34,fr()*6.2,.06);
    if(i%23<14)for(let j=0;j<5;j++){
      const x=p.x+fr()-.5,z=p.z+fr()-.5,k=fr()*4.29+3.85;
      a.put(null,'blades','blades',j%2?0xb1c465:0x99ab53,x,.045,z,k*2.58,k,k*2.58,0,fr()*6.283);
      if(big&&j===0)a.put(null,'sprig','sprig',0xeafab2,x,0,z,2,1.86,2,0,fr()*6.28);
    }
  }
  for(const z of [Z(855)-3.69,Z(855)+3.69]){
    const p=a.block(X(1168)+4.56,.9,z,9.5,1.23,.135,'wood',0xa43d21);
    for(let i=0;i<8;i++)a.post(p,0x744a31,p.x+(i-3.5)*1.31,.81,z,.105,1.41);
    a.box(p,0x6e422c,p.x,1.45,z,9.51,.14,.16);
  }
  for(const [u,v,w,h] of fields){
    const x=X(u),z=Z(v);
    const field=a.floor(x,z,w*UNIT,h*UNIT,.032,0xffffff);
    field.material.map=canvasTexture(1024,1456,(c,w,h)=>{
      c.fillStyle='#67ab60';c.fillRect(0,0,w,h);
      c.strokeStyle='#ffddd0';
      for(let i=0;i<=8;i++){
        c.beginPath();c.roundRect(18+16*i,14+16*i,w-36-32*i,h-28-32*i,482-16*i);
        c.fillStyle=i===8?'#438e53':'#c65842';c.fill();c.lineWidth=2.4;c.stroke();
      }
      for(let i=0;i<13;i++){c.fillStyle=i%2?'#449956':'#55a95a';c.fillRect(214,237+i*75,596,75);}
      c.strokeStyle='#fffeec';c.lineWidth=4;c.strokeRect(214,237,596,975);
      for(const t of [237,1052])c.strokeRect(341,t,342,160);
      for(const t of [237,1156])c.strokeRect(410,t,204,56);
      c.fillStyle='white';c.fillRect(214,722,596,4);c.beginPath();c.arc(512,724,114,0,PI*2);c.stroke();
      c.font='bold 19px Arial';for(let i=0;i<8;i++)c.fillText(String(8-i),22+i*16,687);
    });
    for(const z0 of [z-h*UNIT*.334,z+h*UNIT*.334]){
      const p=a.block(x,1.33,z0,7.32,2.66,.18,'metal',0xdddddd,false);
      for(const x0 of [x-3.6,x+3.6])a.post(p,0xffffff,x0,1.28,z0,.077,2.61);
      a.bar(p,0xffffff,[x-3.6,2.61,z0],[x+3.6,2.61,z0],.073);
      for(let k=-8;k<=8;k++)a.bar(p,0xfff7e8,[x+k*.42,.06,z0-1.3],[x+k*.42,2.59,z0],.014);
    }
    for(const s of [-1,1])for(const t of [-1,1]){
      const light=a.block(x+s*(w*UNIT*.5+.4),8,z+t*h*UNIT*.38,.64,16,.64,'metal',navy);
      a.post(light,0x536783,light.x,7.78,light.z,.226,15.56);
      a.box(light,navy,light.x,15.26,light.z,4.54,2.16,.57);
      for(let j=-2;j<=2;j++)for(let l=-1;l<=1;l++)a.box(light,0xfff6cb,light.x+j*.85,15.25+l*.64,light.z,.72,.51,.62,'shine');
    }
  }
  grandstand(a);
  const courtMap=canvasTexture(256,512,(c,w,h)=>{
    c.fillStyle='#b65442';c.fillRect(0,0,w,h);
    c.fillStyle='#3f9864';c.fillRect(9,12,238,488);
    c.lineWidth=3;c.strokeStyle='#ffffed';c.strokeRect(12,14,232,484);
    for(const y of [21,491]){c.beginPath();c.arc(128,y,91,0,PI*2);c.stroke();}
    c.fillStyle='#fffae8';c.fillRect(12,254,232,3);c.beginPath();c.arc(128,256,38,0,PI*2);c.stroke();
  });
  for(const [u,v,n,m,w,h] of courts)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=X(u+w*(i+.5)),z=Z(v+h*(j+.5));
    a.floor(x,z,w*UNIT,h*UNIT,.047,0xffffff).material.map=courtMap;
    if(h<40||h>55)continue;
    for(const s of [-1,1]){
      const z0=z+s*(h*UNIT*.482),p=a.block(x,1.84,z0,.25,3.68,.25,'metal',navy);
      a.post(p,0x358384,x,1.72,z0,.109,3.44);
      a.box(p,0xfcf6db,x,3.58,z0,1.79,1.08,.16);
      a.box(p,0xfa5436,x,3.16,z0-s*.32,.61,.07,.66);
    }
  }
  // The newer plaza sculpture isn't present in the 2024 flight. Keep its
  // red double sail silhouette, set on the central axis of M.
  const x=X(1284),z=Z(709);
  const base=a.block(x,.906,z,8.6,1.812,8.6,'pier',0xb5a799);
  for(let j=0;j<3;j++)a.post(base,j===2?0xb8b5aa:0xc7bca8,x,.31+j*.61,z,4.63-.55*j,.62);
  const sail=a.block(x,7.24,z,5.42,10.85,3.27,'metal',0xc4422b).rests(base);
  for(const sign of [-1,1]){
    const h=sign>0?11.48:9.26;
    a.put(sail,'cone','solid',sign>0?0xcd2521:0xe74d24,x+sign*1.44,1.82+h*.5,z,.99,h,2.32,0,0,sign*.414);
    a.bar(sail,0xc62a20,[x,1.84,z],[x+sign*3.4,5.31,z],.394);
  }
  a.post(sail,0x992620,x,7.47,z,.135,11.34);
  a.put(sail,'dot','solid',0xf5ae5e,x,13.22,z,.34,.34,.34);
}
export function clearOfPaths(x,z,r){
  if(Math.abs(x-parking.x)<parking.w/2+r&&Math.abs(z-parking.z)<parking.d/2+r)return false;
  if(passages.some(p=>Math.abs(x-p.x)<p.w/2+r+19&&Math.abs(z-p.z)<p.d/2+r+1))return false;
  if(x>X(1384)-r&&x<X(1466)+r&&z>Z(831)-r&&z<Z(897)+r)return false;
  if(x>X(1100)-r&&x<X(1172)+r&&z>Z(659)-r&&z<Z(728)+r)return false;
  if(x>X(1302)-r&&x<X(1358)+r&&z>Z(829)-r&&z<Z(888)+r)return false;
  if(x>X(1000)-r&&x<X(1048)+r&&Math.abs(z-Z(831))<12+r)return false;
  if(x>X(581)-r&&x<X(604)+r&&Math.abs(z-Z(968))<61+r)return false;
  if(x>X(1496)-r&&x<X(1525)+r&&Math.abs(z-Z(697))<20+r)return false;
  if(stairs.some(s=>Math.abs(x-s.x)<(s.fan?34:31)+r&&z>s.z-r&&z<s.z+s.length+18+r))return false;
  if(bridges.some(b=>Math.abs(x-b.x)<b.w/2+2+r&&Math.abs(z-b.z)<b.d/2+20+r))return false;
  if(sites.some(s=>{
    if(s.category!=='餐厅')return false;
    const a=x-s.x,b=z-s.z;
    return Math.abs(a*Math.cos(s.yaw)-b*Math.sin(s.yaw))<34+r&&Math.abs(a*Math.sin(s.yaw)+b*Math.cos(s.yaw))<11+r;
  }))return false;
  if(sites.some(s=>{
    const dx=x-s.x,dz=z-s.z,c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    const projected=clamp(dx*sn+dz*c,-11.6,6.9);
    return Math.hypot(dx-projected*sn,dz-projected*c)<r+3.25;
  }))return false;
  return !buildings.some(([u,v,w,h,,,rot])=>{
    const flip=Math.abs(Math.sin(rot))>.1;
    return Math.abs(x-u)<(flip?h:w)*BAY*.5+r+.6&&Math.abs(z-v)<(flip?w:h)*BAY*.5+r+.6;
  });
}
