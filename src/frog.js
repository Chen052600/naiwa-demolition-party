import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {velvet,eye as makeEye} from './frog-skin.js';
import {surfaces} from './art.js';
import {clamp} from './world.js';
const v=(...a)=>new T.Vector3(...a), PI=Math.PI;
const paint=new Map(), sphere=new T.SphereGeometry(1,32,22);
const honey=0xffb620, hand=0x725735, skin=velvet();
function material(c){
  if(typeof c!=='number')return c;
  if(!paint.has(c))paint.set(c,new T.MeshStandardMaterial({color:c,roughness:.55}));
  return paint.get(c);
}
function add(parent,g,m,x=0,y=0,z=0){
  const o=g?new T.Mesh(g,material(m)):new T.Group();
  o.position.set(x,y,z);parent.add(o);
  if(g){o.castShadow=true;o.receiveShadow=true;}
  return o;
}
function oval(parent,x,y,z,a,b,d,m){
  const mesh=add(parent,sphere,m,x,y,z);mesh.scale.set(a,b,d);return mesh;
}
function cube(parent,x,y,z,a,b,d,c,r=.02){
  return add(parent,new RoundedBoxGeometry(a,b,d,2,r),c,x,y,z);
}
// Taper the smile at its corners and wrap it around the muzzle.
function smile(head){
  const shape=new T.BufferGeometry(),pos=[],idx=[],n=40;
  for(let i=0;i<=n;i++){
    const a=i*2/n-1, x=a*.105,y=2.089+.015*a*a;
    const z=.319-.0226*a*a,thick=.0069*(1-a**4)+.0004;
    for(let j=0;j<8;j++){
      const theta=j*PI/4;
      pos.push(x,y+thick*Math.cos(theta),z+thick*.69*Math.sin(theta));
      const k=i*8+j,m=i*8+(j+1)%8;
      if(i<n)idx.push(k,m,k+8,m,m+8,k+8);
    }
  }
  shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setIndex(idx);
  shape.computeVertexNormals();
  add(head,shape,0x502117);
}

// Smooth continuous skin. Width, depth and forward offset vary independently up the profile.
function pear(){
  const profile=[
    [.596,.001,.001,.01],[.617,.146,.14,.014],[.691,.312,.285,.04],[.829,.444,.422,.05],
    [1.025,.522,.517,.072],[1.205,.541,.535,.081],[1.374,.526,.501,.055],[1.547,.479,.43,.023],
    [1.715,.414,.348,.007],[1.863,.328,.296,.016],[1.972,.286,.263,.034],
    [2.037,.271,.254,.052],[2.083,.264,.253,.058],[2.118,.26,.251,.058],
    [2.195,.25,.241,.057],[2.278,.223,.212,.048],
    [2.35,.162,.163,.042],[2.39,.094,.097,.035],[2.407,.001,.001,.03]
  ];
  const pos=[],colors=[],bib=[],idx=[],n=144,m=176;
  const light=new T.Color(0xffdc2b),shade=new T.Color(0xff9d0a);
  const warm=new T.Color(0xff9c23),tone=new T.Color();
  const bell=(t,w)=>Math.exp(-((t/w)**2));
  function at(i,j){return profile[clamp(i,0,profile.length-1)][j];}
  function interp(u,j){
    const i=Math.floor(u),t=u-i;
    const a=at(i-1,j),b=at(i,j),c=at(i+1,j),d=at(i+2,j);
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)));
  }
  for(let j=0;j<=m;j++){
    const u=j/m*(profile.length-1),y=interp(u,0);
    for(let i=0;i<=n;i++){
      const ang=(i/n-.5)*PI*2, f=Math.cos(ang),x=interp(u,1)*Math.sin(ang);
      const front=Math.max(f,0),side=Math.abs(x);
      const cheek=bell(side-.154,.073)*bell(y-2.104,.058)*front;
      const eyeSocket=bell(side-.144,.078)*bell(y-2.209,.082)*front;
      const lips=bell(x,.147)*bell(y-2.096,.05)*front;
      const jaw=bell(y-2.03,.091)*front;
      const shoulder=bell(y-1.665,.155)*bell(Math.abs(f),.52);
      const z=interp(u,2)*f+interp(u,3)+cheek*.009-eyeSocket*.009+lips*.008+jaw*.002;
      pos.push(x*(1+shoulder*.055),y,z);
      // The cream patch is broad and round at the top and low across the flanks.
      const w=(ang/1.266)**2+((y-1.281+.016*Math.cos(ang*2))/.391)**2;
      tone.copy(shade).lerp(light,clamp((y-.61)*.76+.075,0,1));
      const spot=bell(y-1.04,.54)*bell(Math.abs(ang)-2.29,.89);
      const bloom=Math.sin(ang*7)*Math.sin(y*16)+Math.sin(ang*15+y*7);
      tone.lerp(warm,clamp(.18*jaw+.49*cheek+spot*(.14+.035*bloom),0,.68));
      tone.multiplyScalar(1-.31*eyeSocket-.094*shoulder-.08*bell(y-1.996,.048)*front);
      bib.push(w);
      colors.push(tone.r,tone.g,tone.b);
      if(i<n&&j<m){
        const a=j*(n+1)+i,b=a+n+1;
        idx.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('bib',new T.Float32BufferAttribute(bib,1));
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);
  geo.computeVertexNormals();
  const ns=geo.getAttribute('normal');
  for(let j=0;j<=m;j++){
    const a=j*(n+1); const t=v().fromBufferAttribute(ns,a).add(v().fromBufferAttribute(ns,a+n)).normalize();
    ns.setXYZ(a,...t.toArray());ns.setXYZ(a+n,...t.toArray());
  }
  return geo;
}
// Variable-radius limbs, curved along a spline, including the dark gradient at wrists and ankles.
function limb(parent,points,radii,base=0xffc324){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p))), n=36,m=24;
  const frames=path.computeFrenetFrames(n,false), pos=[],cols=[],idx=[];
  for(let j=0;j<=n;j++){
    const t=j/n, q=t*(radii.length-1), a=Math.min(radii.length-2,Math.floor(q));
    const t0=q-a,r0=radii[Math.max(0,a-1)],r1=radii[a],r2=radii[a+1],r3=radii[Math.min(a+2,radii.length-1)];
    const r=r1+.5*t0*(r2-r0+t0*(2*r0-5*r1+4*r2-r3+t0*(3*r1-3*r2+r3-r0)));
    const color=new T.Color(base).lerp(new T.Color(0xffa812),t*.73)
      .lerp(new T.Color(hand),T.MathUtils.smoothstep(t,.742,.976));
    const center=path.getPointAt(t);
    for(let i=0;i<m;i++){
      const ang=i*2*PI/m;
      const p=center.clone().addScaledVector(frames.normals[j],r*Math.cos(ang))
        .addScaledVector(frames.binormals[j],r*Math.sin(ang));
      pos.push(...p.toArray());cols.push(...color.toArray());
      if(j<n){const b=j*m+i,c=j*m+(i+1)%m;idx.push(b,c,b+m,c,c+m,b+m);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();
  return add(parent,g,skin);
}
// No moving joints on the barrel rings, bolts or scope. Batch by finish
// so the first and third person models can share these meshes.
function bakeRigidParts(group,exception){
  const buckets=new Map();
  for(const part of [...group.children]){
    if(part===exception||!part.isMesh)continue;
    const material=part.material;
    if(!buckets.has(material))buckets.set(material,[]);
    part.updateMatrix();
    const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
    buckets.get(material).push(g.applyMatrix4(part.matrix));
    group.remove(part);
  }
  for(const [material,geos] of buckets){
    add(group,mergeGeometries(geos),material);
    for(const g of geos)g.dispose();
  }
}
function launcher(parent){
  const group=add(parent,null,null,-.5,1.87,-.025);
  const gun=add(group);
  function barrel(z,h,r1,r2,c,open=false){
    const b=add(gun,new T.CylinderGeometry(r1,r2,h,48,1,open),c,0,0,z);b.rotation.x=PI/2;return b;
  }
  function alloy(color,metalness=.53,roughness=.45){
    const mat=new T.MeshStandardMaterial({color,metalness,roughness,
      normalMap:surfaces.plasterN||null,normalScale:new T.Vector2(.091,.091)});
    if(surfaces.sky)mat.onBeforeCompile=shader=>{
      shader.uniforms.environment={value:surfaces.sky};
      shader.fragmentShader='uniform sampler2D environment;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          vec2 uvEnv=vec2(atan(dir.z,dir.x)*.159154943+.37,asin(clamp(dir.y,-1.,1.))*.318309886+.5);
          vec3 daylight=min(texture2D(environment,uvEnv).rgb,vec3(1.46));
          float gloss=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          vec3 sky=mix(vec3(.18,.16,.145),daylight,smoothstep(-.22,.19,dir.y));
          outgoingLight+=sky*(.026+.27*diffuseColor.rgb+.07*gloss)*(.164+metalness)*(1.15-roughness*.75);
          #include <opaque_fragment>
        `);
    };
    return mat;
  }
  const dark=alloy(0x343a3b),edge=alloy(0x686d6c),body=alloy(0x667058,.26),rubber=alloy(0x212525,.09,.88);
  const brass=alloy(0xcc9637,.43),glass=alloy(0x26424b,.31,.16);
  const soot=new T.MeshLambertMaterial({color:0x101115,side:T.DoubleSide});
  function lip(z,inside,outside,metal,inner=false){
    const rim=add(gun,new T.RingGeometry(inside,outside,48),metal,0,0,z);
    if((z<0)!==inner)rim.rotation.y=PI;
  }
  barrel(-.04,1.54,.182,.182,dark);
  barrel(-.18,1.04,.205,.205,body);
  for(const z of [-.63,-.56,.13,.18])barrel(z,.035,.214,.214,edge);
  for(const z of [-.53,-.49,.08])barrel(z,.023,.211,.211,brass);
  barrel(-.805,.33,.175,.257,body,true);
  barrel(-.954,.105,.268,.268,rubber,true);
  lip(-.902,.221,.268,rubber,true);
  lip(-1.007,.222,.268,rubber);
  barrel(-1.011,.024,.242,.242,edge,true);
  lip(-1.023,.191,.242,edge);
  barrel(-1.024,.021,.209,.209,dark,true);
  lip(-1.034,.148,.209,dark);
  barrel(-.926,.262,.114,.157,soot,true);
  barrel(-.804,.019,.137,.137,soot);
  barrel(.39,.25,.218,.216,dark);
  for(let i=0;i<8;i++)barrel(.28+i*.026,.018,.224,.224,rubber);
  barrel(.56,.21,.232,.229,body);
  barrel(.675,.065,.246,.246,brass);
  barrel(.79,.22,.306,.246,body);
  barrel(.937,.178,.319,.319,dark,true);
  lip(.849,.286,.319,dark,true);
  barrel(.903,.036,.322,.322,edge,true);
  barrel(1.008,.065,.326,.326,rubber,true);
  lip(1.04,.255,.326,rubber);
  barrel(1.037,.028,.286,.286,edge,true);
  lip(1.051,.237,.286,edge);
  barrel(1.058,.022,.256,.256,dark,true);
  lip(1.069,.179,.256,dark);
  barrel(.994,.196,.193,.163,soot,true);
  const core=barrel(.911,.017,.166,.166,soot);
  for(let i=0;i<16;i++){
    const t=i*PI/8,s=Math.sin(t),c=Math.cos(t);
    const col=i%4===0?brass:edge;
    barrel(-1.027,.015,.012,.012,col).position.set(s*.226,c*.226,-1.027);
    barrel(1.056,.015,.014,.014,edge).position.set(s*.265,c*.265,1.056);
    cube(gun,s*.281,c*.281,.79,.028,.022,.22,dark,.006).rotation.set(-c*.236,s*.236,-t);
  }
  for(const s of [-1,1]){
    cube(gun,.215*s,0,-.27,.027,.077,.4,rubber,.007);
    for(let i=0;i<8;i++)cube(gun,.231*s,0,-.428+i*.045,.009,.041,.011,edge,.002);
    cube(gun,.186*s,-.06,.24,.035,.158,.14,body,.008);
  }
  cube(gun,0,-.275,.21,.12,.32,.127,rubber,.035).rotation.x=.26;
  cube(gun,0,.219,.04,.096,.123,.24,dark);
  barrel(.074,.362,.075,.075,dark).position.y=.326;
  for(const z of [-.09,.125,.19,.224])barrel(z,.025,.086,.086,edge).position.y=.326;
  barrel(.26,.016,.067,.067,glass).position.y=.326;
  // Rounded lips catch the daylight in the default chase camera.
  function ring(z,r,t,m){
    return add(gun,new T.TorusGeometry(r,t,8,48),m,0,0,z);
  }
  ring(-1.048,.174,.014,edge);
  ring(-1.056,.155,.009,rubber);
  ring(-1.051,.246,.016,dark);
  ring(1.088,.203,.016,dark);
  ring(1.059,.274,.011,edge);
  ring(-.107,.073,.009,rubber).position.y=.326;
  barrel(-.106,.009,.065,.065,glass).position.y=.326;
  bakeRigidParts(gun,core);
  const muzzle=add(gun,null,null,0,0,1.16);
  return {group,gun,muzzle,core};
}
// Keep the wrist on the grip at every aim angle, while the shoulder
// stays attached to the body. Refit one small sweep, reusing its buffers.
function gripArm(body,weapon){
  const palm=add(weapon.gun,null,null,0,-.321,.179);
  palm.name='grip-palm';
  palm.rotation.x=.26;
  oval(palm,-.067,-.002,0,.068,.096,.087,hand);
  for(const j of [-1,0,1]){
    const finger=add(palm,null,null,-.016,j*.049,.069);
    finger.rotation.y=-.18;
    oval(finger,0,0,0,.076,.025,.031,hand);
    oval(finger,.064,0,-.019,.027,.025,.043,0x795938).rotation.y=-.37;
  }
  oval(palm,.009,.043,-.068,.071,.029,.028,hand).rotation.z=-.25;
  const n=24,m=20,idx=[],color=[];
  for(let j=0;j<=n;j++){
    const t=j/n,c=new T.Color(0xffcd22).lerp(new T.Color(honey),t)
      .lerp(new T.Color(hand),T.MathUtils.smoothstep(t,.77,.986));
    for(let i=0;i<m;i++){
      color.push(c.r,c.g,c.b);
      const b=j*m+i,k=j*m+(i+1)%m;
      if(j<n)idx.push(b,k,b+m,k,k+m,b+m);
    }
  }
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(color.length),3);
  pos.setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(idx);
  const arm=add(body,g,skin);
  arm.name='grip-arm';
  arm.frustumCulled=false;
  const shoulder=v(-.267,1.735,0),elbow=v(),wrist=v(),last=v(),at=v(),tangent=v(),u=v(),w=v();
  const bend=new T.QuadraticBezierCurve3(shoulder,elbow,wrist);
  return armed=>{
    arm.visible=armed;
    if(!armed)return;
    wrist.copy(palm.position).add(weapon.gun.position);wrist.x-=.091;
    wrist.applyQuaternion(weapon.group.quaternion).add(weapon.group.position);
    if(wrist.distanceToSquared(last)<.000001)return;
    last.copy(wrist);
    elbow.set(Math.min(-.88,wrist.x-.32),Math.min(1.014,wrist.y-.28),wrist.z*.24-.107);
    w.set(0,0,1);
    for(let j=0;j<=n;j++){
      const t=j/n,r=.137-.07*t*t-.079*Math.max(0,1-8*t);
      bend.getPoint(t,at);bend.getTangent(t,tangent);
      u.crossVectors(w,tangent).normalize();w.crossVectors(tangent,u).normalize();
      for(let i=0;i<m;i++){
        const a=i*2*PI/m,b=r*Math.cos(a),c=r*Math.sin(a);
        pos.setXYZ(j*m+i,at.x+b*u.x+c*w.x,at.y+b*u.y+c*w.y,at.z+b*u.z+c*w.z);
      }
    }
    pos.needsUpdate=true;g.computeVertexNormals();
  };
}
export function makeFrog(scene){
  const root=add(scene), body=add(root), head=add(body);
  add(body,pear(),velvet(true));
  const eyes=[],legs=[];
  for(const s of [-1,1]){
    eyes.push(makeEye(head,s));
    const leg=add(root,null,null,s*.238,.796,0);
    limb(leg,[[-s*.058,.17,.022],[0,.053,0],[s*.026,-.20,.016],[s*.048,-.42,.02],[s*.076,-.629,-.023],[s*.082,-.733,-.033]],
      [.005,.13,.165,.158,.144,.123,.101,.078,.053,.047],honey);
    const foot=add(leg,null,null,s*.082,-.731,-.025);foot.rotation.y=s*.54;
    oval(foot,0,0,.051,.083,.059,.142,hand);
    oval(foot,0,-.021,.136,.119,.039,.124,hand);
    for(let k=-1;k<=1;k++){
      const toe=add(foot,null,null,k*.057,-.023,.134);
      toe.rotation.y=.338*k;
      const len=.187-.033*Math.abs(k);
      oval(toe,0,0,len*.45,.041,.039,len*.61,hand);
      oval(toe,0,-.009,len*.91,.041,.031,.048,0x806643);
    }
    legs.push({leg,foot});
  }
  smile(head);
  const loose=add(body,null,null,.39,1.725,0);
  limb(loose,[[-.12,.021,0],[.09,-.178,.02],[.226,-.48,.043],[.238,-.702,.088],[.204,-.846,.153]],
    [.017,.142,.134,.118,.108,.104,.089,.067,.062]);
  const palm=add(loose,null,null,.202,-.867,.159);palm.rotation.x=-.31;
  oval(palm,0,0,0,.068,.085,.057,hand);
  for(let i=-1;i<=1;i++){
    const finger=add(palm,null,null,i*.04,-.048,.018);
    finger.rotation.set(-.25+i*.086,0,i*.134);
    const length=.082-.01*Math.abs(i);
    oval(finger,0,-.024,0,.022,length*.65,.026,hand);
    oval(finger,-.007,-length*.92,.009,.021,.036,.021,0x795c36).rotation.x=-.42;
  }
  oval(palm,-.057,-.016,.039,.026,.057,.028,hand).rotation.z=-.66;
  const freeArm=loose.clone();
  freeArm.position.x=-loose.position.x;freeArm.scale.x=-1;body.add(freeArm);
  const weapon=launcher(body),hold=gripArm(body,weapon);
  const muzzle=v(),dir=v();
  function pose(t,a,menu,pitch=0,armed=true){
    weapon.group.visible=armed;
    freeArm.visible=!armed;
    root.position.copy(a.position);
    root.rotation.y=menu?-.18+Math.sin(t*.8)*.038:a.yaw+PI;
    root.scale.x=menu?-1:1;
    const stride=menu?0:a.stride, walk=menu?0:a.walk, air=!menu&&!a.onGround;
    const sway=Math.sin(stride)*walk;
    body.position.y=Math.sin(t*2.8)*.008+Math.abs(Math.sin(stride))*walk*.042;
    body.scale.y=1+Math.sin(t*2.8)*.004;
    body.rotation.z=-sway*.041+(menu?.022*Math.sin(t*1.9):0);
    body.rotation.x=walk*.052-a.kick*.042;
    const blink=T.MathUtils.smoothstep(Math.cos(t*1.76+.82),.976,.999);
    const look=.056*Math.tanh(Math.sin(t*1.74)*4);
    for(let j=0;j<2;j++){
      eyes[j](blink,look,.025*Math.sin(t*1.86)+pitch*.094);
      const {leg,foot}=legs[j],phase=j?-1:1;
      const swing=sway*phase;
      const lift=walk*Math.max(0,-Math.cos(stride)*phase);
      leg.rotation.x=air?(j?1.04:-.49):swing*.685;
      leg.position.y=.796+(air?.08:lift*.148-.124*swing*swing);
      foot.rotation.x=air?.56:-leg.rotation.x*.84+lift*.38;
      foot.rotation.z=phase*.034*walk;
    }
    loose.rotation.x=air?.76:sway*.68+(menu?-.14+.072*Math.sin(t*2):.033*Math.sin(t*2.8));
    loose.rotation.z=air?.86:menu?.095:0;
    freeArm.rotation.x=air?.76:-sway*.68+.033*Math.sin(t*2.8+.72);
    freeArm.rotation.z=-loose.rotation.z;
    weapon.group.rotation.order='YXZ';
    weapon.group.rotation.y=menu?-.92:-.055;
    weapon.group.rotation.x=menu?-.33+.034*Math.cos(t*2.8):-clamp(pitch,-1.1,1.1)-body.rotation.x-a.kick*.13;
    weapon.gun.position.z=-a.kick*.19;
    weapon.core.position.z=.911+a.kick*.074;
    hold(armed);
    weapon.muzzle.getWorldPosition(muzzle);weapon.muzzle.getWorldDirection(dir);
  }
  // Share the meshes and materials with the shoulder model. This small
  // scene uses camera space, so looking up or approaching a wall never
  // exposes the inside of the frog or slices off the barrel.
  const view=new T.Scene(),eye=new T.PerspectiveCamera(68,1,.055,500);
  const rig=weapon.gun.clone();
  const sky=new T.HemisphereLight(0xf5faff,0xffd0c3,1.8);
  const key=new T.DirectionalLight(0xfff4de,2.8);
  key.position.set(-3,6,4);
  view.add(rig,sky,key);
  rig.traverse(o=>{o.castShadow=o.receiveShadow=false;});
  function hands(camera,a,t,zoom,mood){
    const aspect=camera.aspect;
    eye.aspect=aspect;eye.updateProjectionMatrix();
    // Reserve a thin depth range for the foreground, keeping the world's
    // depth texture available for the lens pass and ambient occlusion.
    const proj=eye.projectionMatrix.elements;
    proj[10]=proj[10]*.32+.68;proj[14]*=.32;
    const sway=Math.sin(a.stride)*a.walk;
    const fit=clamp(aspect/.99,.56,1);
    rig.scale.setScalar(fit);
    rig.position.set((.458-.105*zoom+sway*.013)*fit,
      (-.436+.04*zoom+.006*Math.sin(t*2.8)+.014*Math.abs(sway))*fit,
      (-.47+.133*a.kick)*fit-.49*(1-fit));
    rig.rotation.set(-.072-a.kick*.09,PI+.076-.042*zoom,.035*sway,'YXZ');
    sky.color.set([0xf5faff,0xffc3a6,0x98b9ff][mood]);
    key.intensity=[2.8,2.35,1.02][mood];
    key.color.set([0xfff4de,0xffb36e,0x99bfff][mood]);
    return {scene:view,camera:eye};
  }
  return {root,pose,muzzle,dir,hands};
}
