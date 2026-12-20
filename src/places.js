import {linkPlan} from './links.js';
/* Coordinates are from the 2026 illustrated welcome guide supplied for the game.
   They describe proportions on the artwork, in arbitrary game units. No georeferencing. */
const PI=Math.PI;
// One artwork scale for roads, building footprints, scenery and both maps.
// Storeys and window bays have their own scale so long buildings gain bays.
export const UNIT=.80, MODEL=1.28, BAY=3.3*MODEL, STOREY=3.28*MODEL;
export const X=u=>(u-1280)*UNIT, Z=v=>(v-1100)*UNIT+64;
export const bounds={west:X(193),east:X(1749),north:Z(188),south:Z(1178)};
export const gatePins=[[1280,1100],[1680,596],[778,1100],[255,1100]];
export const sites=gatePins.map(([x,y],i)=>({
  name:['正南门','东门','西南门','西门'][i],category:'校门',
  x:X(x)+(i===1?22:0),z:Z(y)+(i===1?0:22),yaw:i===1?PI/2:0,pin:[X(x),Z(y)]
}));
const mark=(name,u,v,yaw=0,du=0,dv=0)=>sites.push({name,x:X(u+du),z:Z(v+dv),yaw,pin:[X(u),Z(v)],category:'风景'});
mark('英才大道',1280,878,0,0,36);mark('海棠大道',925,785,PI/2,49,0);
mark('璞玉园',1187,876,.52,46,70);mark('扬帆广场',1280,711,0,2,51);
mark('东田径场',678,968,0,0,103);mark('西田径场',407,971,0,0,106);
mark('球场群',928,481,0,14,79);mark('启航大道',1138,596,-PI/2,-70,0);
export const parking={x:X(1195),z:Z(1026),w:87.6,d:94.4,spacing:18.4};
mark('正南门停车场',1195,1026,PI/2,51,0);mark('扬帆路',778,930,0,0,70);
mark('东操场主席台',593,968,PI/2,29,0);
export const buildings=[],plans=[];
const N=PI,S=0,E=PI/2,W=-PI/2;
// A connected footprint is laid out in whole window bays, using the north-west
// corner of its first wing as (0,0). Each additional rectangle shares the
// grid exactly, even when its facade faces another direction.
function compound(name,u,v,width,depth,levels,style=0,yaw=S,category='教学楼'){
  const plan={name,x:X(u)-width*BAY/2,z:Z(v)-depth*BAY/2,wings:[]};
  plans.push(plan);
  function add(i,j,w,h,face=S,label='',floors=levels,paint=style,pin){
    const turn=face===E||face===W;
    const cx=plan.x+(i+w/2)*BAY,cz=plan.z+(j+h/2)*BAY;
    const n=turn?h:w,d=1+(turn?w:h);
    const b=[cx,cz,n,d,floors,label,face,paint,category];
    b.rect={u:i,v:j,w,h};b.plan=plan;
    plan.wings.push(b);buildings.push(b);
    if(!label)return b;
    const sep=BAY*.5*(d-1)+10.35;
    sites.push({name:label,category,pin:pin||[cx,cz],yaw:face,x:cx+Math.sin(face)*sep,z:cz+Math.cos(face)*sep});
    return b;
  }
  add(0,0,width,depth,yaw,name);
  return add;
}
function block(name,u1,v1,u2,v2,floors,style=0,yaw=S,category='教学楼'){
  const turn=yaw===E||yaw===W;
  const w=Math.max(turn?1:2,Math.round((u2-u1)*UNIT/BAY));
  const h=Math.max(turn?2:1,Math.round((v2-v1)*UNIT/BAY));
  return compound(name,(u1+u2)/2,(v1+v2)/2,w,h,floors,style,yaw,category);
}
const wing=(...args)=>block('',...args);
const dorm=(name,u,v,w,h,sty=3,levels=6,yaw=S)=>block(name,u,v,u+w,v+h,levels,sty,yaw,'公寓');
const hall=(name,u,v,w,h,levels=3,yaw=S)=>block(name,u,v,u+w,v+h,levels,7,yaw,'餐厅');
// The guide's red markers identify a particular entrance, not a whole cluster.
// The construction area visible in older photos keeps the newer guide's layout.
// The two open courts flank M. Their returns run into the long bars at
// full depth. Keep the guide pin for B independent of its snapped doorway.
const westCourt=compound('教学楼 A',1146.5,640.5,23,7,5);
// The B entrance projects into the square. The two lower returns are
// stepped back, with an open bay under each of them (aerial 203 / 246).
const bNorth=westCourt(1,7,5,3,E,'',4);
westCourt(1,10,7,7,E,'教学楼 B',5,0,[X(1104.5),Z(697)]);
const bSouth=westCourt(1,17,5,3,E,'',4);
for(const wing of [bNorth,bSouth])wing.sectionName='教学楼 B';
westCourt(0,20,22,5,N,'教学楼 C');
compound('教学楼 M',1284,640.5,23,7,5,1);
const eastCourt=compound('D',1431.5,640.5,26,7,5);
eastCourt(0,19,26,6,N,'F',5,0,[X(1431.5),Z(739)]);
eastCourt(21,7,5,12,W,'E',4);
// K1 and K2 form opposing Ls, with a real gap between them.
const k1=compound('教学楼 K1',1631,682,6,9,8,2,W);
k1(-12,-6,18,6,N);
const k2=compound('教学楼 K2',1568,717.5,6,13,8,2,W);
k2(6,8,12,5);
block('教学楼 K3',1554,796,1648,823,8,2);
const art=compound('综合区',1369.5,850,6,17,5,11,W);
art(6,0,21,5,N);
art(21,5,6,12,E,'',4);
art(0,17,27,6);
const southeast=compound('H17 公寓',1348.5,1051,5,13,8,14,W,'公寓');
southeast(5,8,12,5);
block('礼堂',1335,973,1426,1005,3,14,S,'场馆');
block('医学实训中心',862,681,925,706,4,1,S);
block('西区办公楼',605,687,736,724,4,6,S,'场馆');
wing(866,620,927,642,3,1);wing(940,619,998,642,3,1);
wing(801,684,847,710,3,1);wing(933,726,1000,766,2,7);
// The library wings enclose an open court beside the institute. The circular
// auditorium has a separate envelope and keeps its own collision model.
const library=compound('图书馆',870,903,20,6,5,6,S,'场馆');
library(0,-15,6,15,W,'',5);
library(6,-12,21,5,N,'',5);
library(27,-15,8,9,E,'国际学院');
block('报告厅',940,878,989,928,3,8,S,'场馆');
// Keep the western central entrance free between the two low foyers.
const gym=compound('体育馆',937.5,1018,23,14,3,9,W,'场馆');
gym(-6,8,6,11,W,'',2,12);
gym(0,14,23,5,S,'',2,12);
gym(0,-4,23,4,N,'',2,12);
gym(-10,-1,10,5,N,'',2,12);
hall('第一餐厅',715,460,91,66,2,E);hall('第二餐厅',475,677,85,65,3,E);
hall('第三餐厅',1156,456,78,69,3);hall('第四餐厅',1356,515,83,56,3);
// The small detached hall sits inside the southeast corner of the H12 court.
hall('第五餐厅',1619,907,33,31,1,W);
block('西区快递站',268,665,72+268,698,1,10,S,'场馆');
block('东区快递站',1110,380,1134,428,2,10,E,'场馆');
block('医务室',1031,312,1107,340,3,7,S,'场馆');
// Roof silhouettes visible beside the courts and in the older north neighbourhood.
wing(1031,518,1126,567,7,5);
wing(720,543,750,558,1,10);
wing(779,543,824,558,1,10);
wing(708,566,721,626,1,10,E);
wing(477,612,551,635,1,10);
wing(479,640,551,651,1,10);
wing(1115,305,1135,330,2,7,E);
// A-zone balconies, the comb and H-shaped western garden residences.
for(let i=0;i<8;i++){
  const x=i%2?365:273,y=333+Math.floor(i/2)*81;
  const name='A'+[1,2,3,4,5,6,8,7][i]+' 公寓';
  const bar=dorm(name,x,y,77,25,4,7);
  // On the west row the compact end returns face each other in pairs.
  if(i%2===0)bar(0,i%4===0?5:-2,4,2,i%4===0?S:N);
}
// The spine runs behind all three bars, including the middle T-junction.
const comb=compound('馨苑公寓',510.5,369.5,17,5,6,3,S,'公寓');
comb(0,5,5,22,W);
dorm('明苑公寓',486,290,193,29);dorm('竹苑公寓',582,359,103,24);
dorm('梅苑公寓',587,430,71,24);dorm('兰苑公寓',582,501,103,25);
comb(5,14,12,5,S,'西苑中段');comb(0,27,17,5,S,'西苑南段');
dorm('松苑公寓',699,309,123,24);
const orange=compound('橘苑公寓',770,395,14,5,6,3,S,'公寓');
orange(-4,-4,4,15,W);orange(14,-4,4,15,E);
const jade=compound('玉苑公寓',588.5,588.5,5,17,6,3,W,'公寓');
jade(5,6,11,5);jade(16,0,5,17,E);
dorm('星苑公寓',468,805,104,27,3,6,N);dorm('西区公寓北楼',354,680,97,23);
dorm('西区公寓南楼',352,746,94,24);wing(353,810,451,835,6,3);
for(const [i,[u,v]] of [[1032,384],[1032,453],[1161,308],[1161,385],[1257,314],[1257,384],[1257,457],[1257,524]].entries())
  dorm('北区公寓 '+(i+1),u,v,76,23,13,6);
// The newer northeast reference replaces the speculative row numbering.
// The detached block north of H7 had no readable number in that image.
// H1 and H2 have two deep end bars, projecting on BOTH sides of the
// central volume. Their north and south recesses are open to the sky.
for(const [name,u,v] of [['H1 公寓',1389,357],['H2 公寓',1391,460]]){
  const tower=compound(name,u,v,5,4,11,15,S,'公寓');
  tower(-4,-2,4,8,S);tower(5,-2,4,8,S);
}
const h3=compound('H3 公寓',1490.5,353.5,16,5,10,5,N,'公寓');
h3(0,5,4,3,S);
const h4=compound('H4 公寓',1497,466,13,5,10,5,S,'公寓');
h4(-4,-2,4,7,W);
const h5=dorm('H5 公寓',1457,549,76,27,5,10);
h5(0,-2,4,2,N);
dorm('东北角公寓',1562,340,80,25,5,10);
const h7=compound('H7 公寓',1598,466,16,5,10,5,N,'公寓');
h7(12,-12,4,12,E);
dorm('H8 公寓',1555,539,86,27,5,10,S);
const h12=compound('H12 公寓',1602,869.5,18,5,10,14,N,'公寓');
h12(0,5,5,10,E);
const h13=dorm('H13 公寓',1556,962,99,23,14,10);
h13(15,4,4,2,E);
const h14=compound('H14 公寓',1603,1073.5,19,5,10,14,N,'公寓');
dorm('H15 公寓',1446,972,87,25,14,10);
dorm('H16 公寓',1446,1061,87,24,14,10,N);
h14(15,-8,4,8,E);
for(const plan of plans)linkPlan(plan,BAY);
const byName=name=>buildings.find(b=>b[5]===name);
// Local front-face bay numbers, measured from left to right. These
// passages run east-west through the entire wing, including its back.
function passage(b,start,count,levels){
  const center=(start+count/2-b[2]/2)*BAY;
  return b.passage={b,start,count,levels,x:b[0],z:b[1]-center*Math.sin(b[6]),w:(b[3]-1)*BAY,d:count*BAY};
}
export const passages=[passage(bNorth,1,1,1),passage(bSouth,1,1,1),passage(byName('综合区'),11,4,2)];
// Upper links are separate from the continuous L and H footprints. The
// street level and the storey above the links stay open to daylight.
export const bridges=[['教学楼 A','教学楼 M'],['教学楼 M','D']].map(([left,right])=>{
  const a=byName(left),b=byName(right);
  const start=a[0]+a[2]*BAY/2,end=b[0]-b[2]*BAY/2;
  a.eastBridge=b.westBridge=true;
  return {a,b,levels:[1,2,3],start,end,x:(start+end)/2,z:a[1],w:end-start,d:3*BAY};
});
export const stairs=['教学楼 M','图书馆'].map(name=>{
  const b=byName(name),site=sites.find(s=>s.name===name),fan=name==='图书馆';
  const x=b[0]-(fan?4*BAY:0),z=b[1]+(b[3]-1)*BAY/2;
  const data={b,x,z,fan,width:(fan?5:4)*BAY,landing:fan?4.3:5.5,step:fan?.421:.48,rest:1.12};
  data.length=data.landing+24*data.step+data.rest;
  site.x=x;site.z=z+data.length+3.2;
  b.stairs=data;
  return data;
});
// The welcome guide only names a subset of the residences. Distinguish
// gameplay references from names actually read off the supplied material.
export const provisional=name=>/^(?:A[1-7] 公寓|H1[34] 公寓|东北角公寓|北区公寓 |西苑|西区公寓|H17 公寓|西区办公楼)/.test(name);
export function placeName(x,z){
  for(const s of stairs)if(Math.abs(x-s.x)<s.width*.5&&z>=s.z&&z<s.z+s.length+4)return s.b[5];
  // A long return can be nearer to the next dorm's pin than to its own.
  // Resolve the occupied footprint first, including the upper-floor camera.
  for(const b of buildings){
    if(!b.plan.name||Math.abs(x-b[0])>b.rect.w*BAY/2+.001||Math.abs(z-b[1])>b.rect.h*BAY/2+.001)continue;
    if(b[7]===8&&Math.hypot(x-b[0],z-b[1])>b[2]*BAY/2)continue;
    return b[5]||b.sectionName||b.plan.name;
  }
  let dist=Infinity,name='燕理校园';
  for(const s of sites){
    const d=Math.min(Math.hypot(x-s.pin[0],z-s.pin[1]),Math.hypot(x-s.x,z-s.z));
    if(d<dist){dist=d;name=s.name;}
  }
  if(Math.abs(x-parking.x)<parking.w/2&&Math.abs(z-parking.z)<parking.d/2)return '正南门停车场';
  if(dist<18)return name;
  if(Math.abs(x)<9&&z>Z(740))return '英才大道';
  if(Math.abs(x-X(778))<8)return '扬帆路';
  if(Math.abs(z-Z(596))<8)return '启航大道';
  if(Math.abs(z-Z(785))<8)return '海棠大道';
  return dist<45?name:x<X(845)?'西区':'燕理校园';
}
