import * as T from 'three';
import {MODEL,BAY} from './places.js';
import {finishes} from './elevations.js';
import {diningId,diningRoof} from './dining.js';
import {contactAt} from './links.js';
import {incline,rng} from './world.js';
import {canvasTexture} from './art.js';
const W=3.3,H=3.28;

// Generate the collision prism and the visible skin from the same endpoints.
// Local x points along the front, local z towards the main entrance.
function panel(a,all,source,x,z,y,w,d,sx,sz,color,metal=false,anchor=source,mat='stone'){
  const length=Math.sqrt(1+sx*sx+sz*sz),thickness=metal?.245:.19;
  const p=a.block(x,y-thickness*.5,z,w,thickness,d,'roof',color);
  p.rests(...(source===anchor?[source]:[source,anchor]));
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
  if(sx||sz)incline(p,c*sx+s*sz,c*sz-s*sx);
  const wx=w*Math.hypot(1,sx),dz=d*Math.hypot(1,sz);
  a.box(p,color,x,y-thickness*.5,z,wx+.003,thickness/length,dz+.003,
    metal?'zinc':mat,-Math.atan(sz),0,Math.atan(sx));
  all.push(p);
  return p;
}
function vault(a,all,wall,x,far,width,base,s){
  const curve=u=>.39+4.65*(1-(2*u/width)**2);
  const left=curve(x-W*.5),right=curve(x+W*.5),sx=(right-left)/W;
  const rise=(left+right)/2,y=base+rise,theta=Math.atan(sx);
  const strips=Math.ceil(far/3.9),depth=far/strips;
  let support=wall;
  for(let j=0;j<strips;j++){
    const z=s*(far-(j+.5)*depth);
    const p=panel(a,all,support,x,z,y,W,depth,sx,0,0xb6b7ba,true,wall);
    support=p;
    // Standing seams, end fascia and exposed curved ribs below the cover.
    for(let k=-2;k<=2;k++){
      const dx=k*W/5;
      a.box(p,0xbfc1c4,x+dx,y+dx*sx+.032,z,.044,.083,depth,'zinc',0,0,theta);
    }
    const w=W*Math.hypot(1,sx);
    const edge=z+s*(depth*.5-.1);
    a.box(p,0xb6b4ac,x,y-.36,edge,w+.035,.34,.21,'solid',0,0,theta);
    a.box(p,0x827e75,x,y-.63,edge,w+.055,.12,.16,'solid',0,0,theta);
    a.box(p,0xbdb7ad,x,y-.472,z,.12,.13,depth,'solid');
    if(!j){
      a.box(p,0xe1ded4,x,y-.166,s*(far+.39),w+.035,.462,.89,'zinc',0,0,theta);
      // A real end enclosure fills the space above the straight curtain wall.
      const height=rise-.19;
      const end=a.block(x,base+height*.5,s*far,W,height,.32,'pier',0xb49661).rests(wall);
      all.push(end);
      const cells=10;
      for(let k=0;k<cells;k++){
        const u=W*((k+.5)/cells-.5),h=height+sx*u;
        a.box(end,0xb19765,x+u,base+h*.5,s*far,W/cells+.005,h,.31,'solid');
      }
      a.box(end,0xe3dfd4,x,base+height*.5,s*(far+.2),.115,height,.12);
    }
  }
}
// At a given height the art school has one set of eaves around all of its
// wings. Distance to the nearest exposed edge gives a continuous hip field.
// Shared edges are cancelled before measuring, so no artificial valley runs
// through a corner where two roofs of the same height meet.
function hipSurface(wing,base){
  const {plan}=wing,edges=new Map();
  const line=(i,j,dx,dz)=>{
    const key=[i,j,dx,dz].join(',');
    if(edges.has(key)){edges.delete(key);return;}
    const x=plan.x+i*BAY,z=plan.z+j*BAY;
    edges.set(key,[x,z,x+dx*BAY,z+dz*BAY]);
  };
  for(const b of plan.wings){
    if(b[4]!==wing[4]||b[7]!==wing[7])continue;
    const {u,v,w,h}=b.rect;
    for(let j=v;j<v+h;j++){line(u,j,0,1);line(u+w,j,0,1);}
    for(let i=u;i<u+w;i++){line(i,v,1,0);line(i,v+h,1,0);}
  }
  const perimeter=[...edges.values()];
  return (x,z)=>{
    let clearance=Infinity;
    for(const [x0,z0,x1,z1] of perimeter)
      clearance=Math.min(clearance,Math.max(x0-x,x-x1,z0-z,z-z1,0));
    return (base+.24)*MODEL+.305*clearance;
  };
}
function slate(){
  const rand=rng(832);
  const map=canvasTexture(512,512,c=>{
    c.fillStyle='#66645e';c.fillRect(0,0,512,512);
    for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
      const x=i*64+(j%2)*32,y=j*32,v=143+Math.floor(rand()*14);
      c.fillStyle='rgb('+v+','+(v-3)+','+(v-6)+')';c.fillRect(x+1,y,63,30);
      c.fillStyle='rgba(235,228,215,.42)';c.fillRect(x+1,y+28,63,2);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}
function pitched(a,all,wall,x,far,base,s,top,wing){
  const p=a.block(x,base+.18,s*far*.5,W,.195,far,'roof',0x746d67).rests(wall);
  const {min,max}=p.bounds;
  // On an integer bay grid, a ridge can cut a half-bay only on its
  // diagonal. Evaluate all four corners once for both rendering and rays.
  const nx=Math.round(2*p.w/BAY),nz=Math.round(2*p.d/BAY);
  const nodes=Array.from({length:nx+1},(_,i)=>Array.from({length:nz+1},(_,j)=>{
    const x=min.x+p.w*i/nx,z=min.z+p.d*j/nz;
    return new T.Vector3(x,top(x,z),z);
  }));
  const tris=[],vertices=[],uv=[];
  const tri=(a,b,c)=>{
    tris.push([a,b,c]);
    for(const q of [a,b,c]){vertices.push(q.x,q.y,q.z);uv.push(q.x*.34,q.z*.34);}
  };
  let high=-Infinity,low=Infinity;
  const below=nodes.map(row=>row.map(q=>{
    high=Math.max(high,q.y);low=Math.min(low,q.y-p.h);
    return q.clone().setY(q.y-p.h);
  }));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=nodes[i][j],b=nodes[i][j+1],c=nodes[i+1][j+1],d=nodes[i+1][j];
    const A=below[i][j],B=below[i][j+1],C=below[i+1][j+1],D=below[i+1][j];
    const mid=top((a.x+c.x)/2,(a.z+c.z)/2);
    if(Math.abs((a.y+c.y)/2-mid)<1e-6){
      tri(a,b,c);tri(a,c,d);tri(A,C,B);tri(A,D,C);
    }else{
      tri(a,b,d);tri(b,c,d);tri(A,D,B);tri(B,D,C);
    }
    if(i===0){tri(a,A,b);tri(A,B,b);}
    if(j===0){tri(d,D,a);tri(D,A,a);}
    if(i===nx-1){tri(c,C,d);tri(C,D,d);}
    if(j===nz-1){tri(b,B,c);tri(B,C,c);}
  }
  min.y=low;max.y=high;p.y=(low+high)*.5;p.grade={top,tris};
  all.push(p);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  a.hipMat??=slate();
  const m=new T.Mesh(g,a.hipMat);
  m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;a.scene.add(m);p.grade.mesh=m;
  p.visuals.push((on,delta)=>{
    m.visible=on;if(p.cut?.mesh)p.cut.mesh.visible=on;
    if(on){if(delta)m.matrix.copy(delta);else m.matrix.identity();m.matrixWorldNeedsUpdate=true;}
  });
  if(!wall.joint)a.box(p,0xe2d7c7,x,base+.141,s*(far+.13),W,.268,.622);
  // A raised cap follows the ridge only where both ends are level.
  const ridge=u=>{
    const q=new T.Vector3(u,0,0).applyMatrix4(a.offset);
    return top(q.x,q.z)/MODEL;
  };
  const y=ridge(x);
  if(s>0&&Math.abs(y-ridge(x-W*.5))<.001&&Math.abs(y-ridge(x+W*.5))<.001){
    a.box(p,0x99938b,x,y,0,W,.118,.124);
    // Narrow mechanical strips on the west and south ridges.
    if(wing[7]===3&&iCore(x,wing[2])){
      const core=a.block(x,y+.61,0,W,2.574,3.41,'pier',0xe1ddd5).rests(p);
      all.push(core);
      a.box(core,0xe1ddd5,x,y+.61,0,W,2.574,3.41,'render');
      a.box(core,0x858179,x,y+1.92,0,W,.183,3.63);
    }
    if((wing[5]==='综合区'||wing[2]>22)&&Math.abs(x)<wing[2]*W*.174){
      a.box(p,0x706e68,x,y-.126,0,W,.323,2.28);
      for(const side of [-1,1]){
        a.box(p,0xb3aea3,x,y+.092,side*1.09,W,.23,.133);
        a.box(p,0xc5c0b6,x+side*.819,y+.27,0,1.427,.548,1.12);
        a.post(p,0x494744,x+side*.819,y+.56,0,.378,.071);
      }
    }
  }
}
// Roof equipment follows the long axis in the photographs. Split a long
// stair enclosure across its real underlying roof panels for local damage.
function equipment(a,all,p,style,i,x,y,z,n,step,s){
  const tower=style===15,academic=style===2;
  const start=Math.floor(n*.54);
  if(tower&&n===4&&s<0&&(i===1||i===2)){
    const h=2.29,depth=step-.74;
    const room=a.block(x,y+h/2,z,W,h,depth,'pier',0x57585a).rests(p);
    all.push(room);
    a.box(room,0x58595a,x,y+h/2,z,W,h,depth);
    a.box(room,0xb7b6b3,x,y+h,z,W,.157,depth+.13);
    for(const sign of [-1,1]){
      const u=x+(i===1?-1:1)*1.53,v=z+sign*(depth/2+.21);
      a.box(room,0xe7e5dc,u,y+1.8,v,.257,3.6,.31);
      a.box(room,0xe7e5dc,x,y+3.52,v,W,.359,.339);
      if(sign===1)a.box(room,0xe7e5dc,u,y+3.52,z,.26,.36,depth+.68);
    }
    return true;
  }
  if(n<10||step<2.4)return false;
  if(s<0&&i>=start&&i<start+Math.min(5,n-1-start)){
    const depth=step-.53,h=academic?2.28:2.73;
    const room=a.block(x,y+h/2,z,W,h,depth,'pier',0xb25d46).rests(p);
    all.push(room);
    a.box(room,academic?0xc3bdb6:0xb65844,x,y+h/2,z,W,h,depth);
    a.box(room,0xe5ded3,x,y+h,z,W,.164,depth+.32);
    for(const sign of [-1,1]){
      const door=sign===1&&i===start;
      a.box(room,0x444547,x,y+1.18,z+sign*depth/2,door?1.04:1.64,door?2.19:1.43,.09);
      if(!door)a.box(room,0x91a3ae,x,y+1.17,z+sign*(depth/2+.062),1.53,1.32,.056,'window');
    }
    return true;
  }
  if(s>0&&i>0&&i<n-1&&(academic||i%3===1)){
    a.box(p,0x716e67,x,y+.091,z,W,.183,.49);
    a.box(p,0xa6a6a0,x,y+.159,z-1.067,W,.144,.187,'zinc');
    a.box(p,0x737979,x+.41,y+.197,z-.846,.137,.13,.441,'zinc');
    a.box(p,0xb3b1a9,x,y+.62,z,2.16,.95,1.42);
    for(const sign of [-1,1]){
      a.post(p,0x434447,x+sign*.55,y+1.1,z,.44,.05);
      a.post(p,0x8b8a85,x+sign*.55,y+1.13,z,.149,.055);
      a.box(p,0x626a6e,x+sign*.55,y+1.146,z,.046,.034,.84);
      a.box(p,0x626a6e,x+sign*.55,y+1.146,z,.84,.034,.046);
    }
    for(let j=0;j<5;j++)a.box(p,0x5b5c5f,x,y+.34+j*.133,z+.721,1.87,.067,.048);
    return true;
  }
  return false;
}
const iCore=(x,n)=>Math.abs(Math.abs(x)-n*W*.245)<W*1.16;
function northernRim(a,p,s,x,y,z,i,n,step){
  // Sloping apron, small projecting gables and a ventilated ridge facing
  // the court. The horizontal roof is still accessible behind the apron.
  const v=z+s*(step/2-1.21),gable=s>0&&(i===2||i===Math.floor(n/2)||i===n-3);
  a.box(p,0x646564,x,y+.497,v,W, .146,2.97,'zinc',s*.405);
  a.box(p,0xcfcfc5,x,y-.059,v+s*1.398,W,.17,.21);
  a.box(p,0x666666,x,y+.546,v-s*1.365,W,.997,.22);
  if(gable){
    for(let k=-6;k<=6;k++){
      const h=1.258-.148*Math.abs(k);
      a.box(p,0xebe7df,x+k*.238,y+h*.5,v+1.381,.24,h,.132,'render');
    }
    for(const q of [-1,1])
      a.box(p,0x696969,x+q*.84,y+.883,v,.019+1.89,.14,3.14,'zinc',0,0,-q*.458);
  }
  if(s<0){
    a.box(p,0xccc9bd,x,y+.537,v+1.85,.327,1.076,.327);
    a.box(p,0xd4d1c8,x,y+1.135,v+1.85,W,.27,.42);
  }
}
function flatRoof(a,all,wall,i,x,n,far,base,s,style,wing,profile){
  const chunks=Math.ceil(far/4.9),step=far/chunks;
  const hall=wing[8]==='餐厅'?diningId(wing[5]):0;
  const pale=style===2||style===5||style===14;
  const tint=style===15?0xc1beba:style===10?0x5598bd:style===4?0xb8b5b1:hall===4?0xd2cdc1:hall===5?0xaba9a5:hall?0x76716c:pale?0xb6b4af:style===6?0x82807f:style===3?0x72706e:0x918e88;
  let support=wall;
  for(let k=0;k<chunks;k++){
    const z=s*(far-(k+.5)*step),y=base+.08;
    const p=panel(a,all,support,x,z,y,W,step,0,0,tint,false,wall,style===10?'zinc':'roofing');
    support=p;
    const joint=(pale||style===15) ? .071 : .031;
    a.box(p,pale?0x565558:0x665f5b,x-W*.5+joint/2,y+.009,z,joint,.018,step);
    if(pale||style===15)a.box(p,0x615f5d,x,y+.009,z+s*(step*.5-.026),W,.018,.052);
    if(k===0&&!wall.joint&&step>2.25&&style!==10&&!hall){
      // Coping flashing with a narrow strip of sealant and periodic drains.
      a.box(p,0x565559,x,y+.036,s*(far-.313),W,.075,.342);
      if(i%5===2){
        const drain=s*(far-.64);
        a.post(p,0x504f51,x,y+.055,drain,.178,.11);
        a.post(p,0x96968d,x,y+.157,drain,.104,.19);
        a.post(p,0x5b6063,x,y+.268,drain,.157,.058);
      }
    }
    if(k===0&&!wall.joint){
      a.box(p,0xafa69c,x,y+.21,s*(far-.056),W,.46,.255);
      a.box(p,0x575858,x,y+.45,s*(far-.056),W,.066,.338);
      if(!pale)a.box(p,0x635e57,x,y+.014,z-s*(step*.5-.03),W,.025,.049);
    }
    if(i===0||i===n-1){
      // Only exposed edges get a parapet. The roof panels can be a different
      // pitch than the facade grid, so clip their trim bay by bay.
      const dir=i===0?-1:1,x0=x+dir*(W/2-.13);
      for(let j=0;j<wing[3]-1;j++){
        const v=j*W-far,lo=Math.max(v,z-step/2),hi=Math.min(v+W,z+step/2);
        if(hi-lo<.0001)continue;
        const edge=contactAt(wing,dir*n*W/2,v+W/2,W);
        if(edge&&edge.levels===wing[4])continue;
        a.box(p,0xb4aaa0,x0,y+.21,(lo+hi)/2,.24,.46,hi-lo);
        a.box(p,0x5c5c5e,x0,y+.45,(lo+hi)/2,.35,.066,hi-lo);
      }
    }
    if(hall){
      diningRoof(a,p,hall,i,n,k,chunks,s,x,y,z,step);
      continue;
    }
    if(style===13){
      if(!k)northernRim(a,p,s,x,y,z,i,n,step);
      else if((i+profile.index)%5===2&&s<0)a.post(p,0x666763,x,y+.28,z,.132,.56);
      continue;
    }
    if(style===10){
      for(let j=-3;j<=3;j++)a.box(p,0x6da4bb,x+j*.469,y+.045,z,.051,.087,step,'zinc');
      continue;
    }
    if(style===3){
      if(!k&&s<0&&i%6===2){
        const mast=profile.name==='橘苑公寓'||profile.name==='松苑公寓';
        a.box(p,0xaeaca3,x,y+.123,z,1.332,.246,.846);
        a.post(p,0x7c7a72,x,y+.654,z,.083,mast?2.55:1.24);
        if(mast)for(const dx of [-.365,.365]){
          a.box(p,0xd8d5c7,x+dx,y+1.748,z,.21,1.616,.232);
          a.bar(p,0x777773,[x,y+1.327,z],[x+dx,y+1.617,z],.048);
        }
      }
      if(i%4===0&&k&&s>0)a.post(p,0x797b79,x,y+.173,z,.16,.346);
      continue;
    }
    if(!k&&(pale||style===15)&&equipment(a,all,p,style,i,x,y,z,n,step,s))continue;
    if(profile.solar&&i>=1+(profile.index%3)&&i<n-1-(profile.index%2)&&step>2.1){
      for(let j=0;j<3;j++){
        const u=x+(j-1)*1.03;
        a.box(p,0xaaaeb2,u,y+.24,z,1.03,.075,step-.48,'solid',.084);
        a.box(p,0xcdd7e9,u,y+.287,z,.966,.038,step-.56,'solar',.084);
      }
    }else if(wing[5]==='E'){
      if(!k&&s<0&&i>=3&&i<n-3){
        const house=a.block(x,y+.76,z,W,1.52,step-.35,'pier',0xa75640).rests(p);
        all.push(house);
        a.box(house,0xa75640,x,y+.76,z,W,1.52,step-.35,'brick');
        a.box(house,0x6a6762,x,y+1.59,z,W,.145,step-.17);
        for(const sign of [-1,1])a.box(house,0xaea89f,x,y+1.71,z+sign*(step*.5-.14),W,.26,.18);
      }
    }else if(profile.clerestory&&k===chunks-1&&i>=2&&i<n-2){
      if(profile.name==='教学楼 B'&&Math.abs(i-n*.46)>1.8)continue;
      a.box(p,0x696e70,x,y+.18,s*.81,W,.32,1.6);
      if(profile.name!=='教学楼 B'&&s<0){
        a.box(p,0x995045,x,y+.639,-2.41,W,1.297,1.49,'brick');
        a.box(p,0xc5bfb8,x,y+1.323,-2.41,W,.176,1.769);
        a.box(p,0x96a9ad,x,y+.901,-1.649,2.91,.591,.056,'window');
        for(const dx of [-.94,0,.94])a.box(p,0xccceca,x+dx,y+.894,-1.61,.047,.58,.052);
      }
      a.box(p,0x8ea6b3,x,y+.42,s*.81,W, .09,1.69,'window',s*.122);
      a.box(p,0xddddda,x-1.62,y+.48,s*.81,.065,.067,1.7,'solid',s*.122);
    }else if(!wall.joint&&!pale&&k===0&&s<0&&i===Math.floor(n*.6)&&step>=2.66&&n>6){
      const unit=a.block(x,y+.92,z,3.2,1.84,2.39,'pier',0xa69986).rests(p);
      all.push(unit);
      a.box(unit,pale?0xab5844:0x9e9a91,x,y+.92,z,3.2,1.84,2.39);
      a.box(unit,0xe2ded5,x,y+1.9,z,3.41,.12,2.56);
      a.box(unit,0x525558,x-.75,y+.81,z+1.22,.811,1.61,.079);
    }else if(!wall.joint&&!pale&&style!==15&&k===0&&s<0&&i%5===1&&step>=2.21){
      a.box(p,0x959899,x,y+.43,z,2.06,.86,1.53);
      for(let j=0;j<5;j++)a.box(p,0x50585b,x,y+.22+j*.122,z+.78,1.83,.064,.056);
      for(const dx of [-.51,.51])a.post(p,0x535659,x+dx,y+.88,z,.385,.068);
    }
  }
}
export function cover(a,all,row,n,far,levels,style,wing){
  const base=levels*H,width=n*W,profile=finishes(wing);
  const hip=style===11||profile.hipped?hipSurface(wing,base):null;
  for(let i=0;i<n;i++)for(const s of [-1,1]){
    const wall=row[2*(s>0?i:n-i-1)+(s>0?0:1)],x=(i-(n-1)*.5)*W;
    if(style===9)vault(a,all,wall,x,far,width,base,s);
    else if(hip)pitched(a,all,wall,x,far,base,s,hip,wing);
    else flatRoof(a,all,wall,i,x,n,far,base,s,style,wing,profile);
  }
}
