import * as T from 'three';
import {X,Z,UNIT} from './places.js';
import {surfaces} from './art.js';

// Ground-level connections traced from the open-space silhouettes in the photos.
// Ground paint and kerbs are below the character's step height.
export function plazas(a){
  function path(points,width,tint,y=.036){
    for(let j=1;j<points.length;j++){
      if(width>1.2)a.put(null,'disc','solid',tint,X(points[j][0]),y+.006,Z(points[j][1]),width*.499,width*.499,1,-Math.PI*.5);
      const [x0,z0]=points[j-1],[x1,z1]=points[j];
      const dx=X(x1)-X(x0),dz=Z(z1)-Z(z0);
      a.box(null,tint,X((x1+x0)/2),y,Z((z1+z0)/2),Math.hypot(dx,dz)+.19,.011,width,'solid',0,-Math.atan2(dz,dx));
    }
  }
  function island(pts,y=.036){
    const shape=new T.Shape(pts.map(([x,z])=>new T.Vector2(X(x),-Z(z))));
    const g=new T.ShapeGeometry(shape);
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*.29,uv.getY(j)*.29);
    const m=new T.MeshLambertMaterial({color:0xb8d79b,map:surfaces.grass||null});
    const mesh=new T.Mesh(g,m);mesh.rotation.x=-Math.PI*.5;mesh.position.y=y;
    mesh.receiveShadow=true;a.scene.add(mesh);
    path([...pts,pts[0]],.23,0x9d9485,y+.01);
  }
  function loop(x,z,w,d,tint,size=.31){
    for(let i=0;i<48;i++){
      const angle=i*Math.PI/24;
      const edge=t=>[x+w*Math.cos(t),z+d*Math.sin(t)];
      path([edge(angle),edge(angle+Math.PI/24)],size,tint,.046);
    }
  }
  // Diagonal walks between the plaza and the avenue.
  a.floor(X(1281),Z(757),153*UNIT,65*UNIT,.024,0xe9e3db,'tile');
  island([[1225,731],[1268,750],[1238,771]]);
  island([[1240,730],[1321,730],[1281,746]]);
  island([[1251,771],[1281,755],[1313,771]]);
  island([[1294,751],[1333,733],[1326,770]]);
  for(const x of [1225,1339]){
    for(let j=0;j<3;j++){
      const pos=X(x)+(j-1)*1.13,z=Z(766);
      const bed=a.block(pos,.33,z,.952,.66,2.4,'hedge',0x628347,false);
      a.box(bed,0x92897f,pos,.207,z,1.029,.414,2.49);
      a.leaf(bed,0x748c37,pos,.51,z,.635,.52,1.29,true);
    }
  }
  // Third dining hall's tree court opens directly onto the avenue.
  a.floor(X(1195),Z(556),86*UNIT,64*UNIT,.014,0xc7bba9,'tile');
  for(const u of [1171,1218])island([[u-16,545],[u+16,545],[u+16,579],[u-16,579]]);
  // The blue walk meets the stone path just inside the triple arch.
  a.floor(X(1424),Z(864),63*UNIT,47*UNIT,.014,0xa8ba8e,'grass');
  for(const branch of [[[1392,874],[1403,874],[1415,870],[1421,864],[1429,851],[1430,841]],
      [[1421,864],[1435,859],[1454,861]]]){
    path(branch,4.19,0xe5d9bd,.027);path(branch,3.84,0x48749b,.043);
  }
  for(const [u,v,w,d] of [[1389,864,5,61],[1460,864,5,61],[1424,835,70,5],[1424,893,70,5]])
    a.floor(X(u),Z(v),w*UNIT,d*UNIT,.018,0xd5c2ac,'tile');
  // Gym forecourt, running path, and oval lawn beside the foyer.
  a.floor(X(831),Z(1021),84*UNIT,127*UNIT,.024,0xede7de,'tile');
  const oval=Array.from({length:36},(_,k)=>[817+23.7*Math.cos(k*Math.PI/18),1048+30.9*Math.sin(k*Math.PI/18)]);
  island(oval);loop(817,1048,24,31,0xcac1a9,.52);
  loop(834,1015,8.2,8.2,0xe0d4bd,1.17);loop(834,1015,11.6,11.6,0xcfc3ae,.71);
  const points=new T.CatmullRomCurve3([[1001,978],[1037,985],[1084,989],[1107,1022],[1098,1056],[1052,1067],[1013,1053],[1001,1049]]
    .map(([u,v])=>new T.Vector3(u,0,v))).getPoints(76).map(p=>[p.x,p.z]);
  path(points,2.71,0xe4d5b7,.016);path(points,2.38,0xa45348,.03);
  // Exterior approach on the library side.
  a.floor(X(870),Z(934),123*UNIT,25*UNIT,.023,0xebe8e4,'tile');
  for(let k=0;k<5;k++){
    const z=Z(924)+k*.69;
    for(const s of [-1,1])a.box(null,0xada698,X(870)+s*(8.3+.33*k),.092-.013*k,z,11+.65*k,.085,.64);
  }
  // Slightly raised timber deck and rail on the shaded bank.
  for(let j=0;j<21;j++){
    const u=X(1168)+j*.456;
    const p=a.block(u,.141,Z(855),.452,.282,7.53,'wood',0x955240,false);
    a.box(p,j%2?0x894930:0x78442c,u,.14,p.z,.448,.279,7.53);
  }
}
