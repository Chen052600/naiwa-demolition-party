import * as T from 'three';
import {sheet} from './breach.js';
import {CutSkin} from './skin.js';
import {buildingFinishes} from './masonry.js';
import {skyline,groundShade} from './skyline.js';
import {glazing} from './windows.js';
import {rng} from './world.js';

const PI=Math.PI;
export const surfaces={};
export function canvasTexture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function softShadow(scene){
  const tex=canvasTexture(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,'#1e1239dc');g.addColorStop(.47,'#24203aa0');g.addColorStop(1,'#20163a00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  scene.add(m);m.rotation.x=-PI/2;return m;
}
export function lightScene(scene,renderer){
  scene.fog=new T.FogExp2(0xc4edff,.0095);
  const hemi=new T.HemisphereLight(0xf5faff,0xffd0c3,1.7);
  scene.add(hemi);
  const sun=new T.DirectionalLight(0xfff3d8,2.17);
  const fill=new T.DirectionalLight(0xcadfff,.78);
  fill.position.set(-15,12,-27);
  const rim=new T.DirectionalLight(0xfffde9,.5);rim.position.set(-15,5,5);
  scene.add(sun,sun.target,fill,rim);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.028;sun.shadow.bias=-.00024;
  const sc=sun.shadow.camera;
  Object.assign(sc,{left:-28,right:28,bottom:-28,top:28,near:.1,far:166});sc.updateProjectionMatrix();
  const sky=new T.Mesh(new T.SphereGeometry(300,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{top:{value:new T.Color()},low:{value:new T.Color()},mid:{value:new T.Color()},
      environment:{value:surfaces.sky},lightDir:{value:new T.Vector3()},halo:{value:new T.Color()},night:{value:0}},
    vertexShader:'varying vec3 v;void main(){v=position; gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform sampler2D environment;uniform vec3 top,mid,low,lightDir,halo;uniform float night;
      void main(){vec3 dir=normalize(v);float k=max(0.,dir.y);
      vec3 color=mix(low,mid,smoothstep(.0,.255,k));
      color=mix(color,top,smoothstep(.12,.68,k));
      // Bias the horizon in angle space, fading to zero at the pole.
      // Adding to dir.y before asin collapsed a whole cap onto the top texel.
      float elevation=atan(dir.y,length(dir.xz));
      vec2 uv=vec2(atan(dir.z,dir.x)*.159154943+.37,(elevation+.01*(1.-k))*.318309886+.5);
      vec3 sky=texture2D(environment,uv).rgb;
      float lum=dot(sky,vec3(.24,.61,.15));
      float clouds=smoothstep(.31,.72,lum)*(1.-night*.83);
      color=mix(color*.8,vec3(1.,.98,.95)*mix(halo,mid,.08),clouds*.83);
      color=mix(color,sky*vec3(.87,.96,1.085),.75*(1.-night)*smoothstep(.56,.91,mid.b));
      color=mix(low,color,smoothstep(0.,.115,k));
      float f=max(0.,dot(lightDir,dir));
      float spark=fract(sin(dot(floor(dir*490.),vec3(124.43,315.7,287.19)))*13479.1738);
      color+=halo*(.13*pow(f,8.)+.4*pow(f,72.)+.48*pow(f,525.)+.86*pow(f,7800.));
      color+=vec3(night*smoothstep(.9984,1.,spark)*smoothstep(.06,.65,k));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  }));sky.renderOrder=-50;scene.add(sky);
  const themes=[
    [0x3e729c,0x8ab8de,0xf4eee2,0xced9e0,0xfff2d9,0xdeeeff,0xe3d2be,2.96,1.33,0xffffff,0xfff8ed,56,48,34],
    [0x3557b7,0xfc9377,0xffda92,0xf6b89c,0xffae66,0xa6b9ff,0xe7b6aa,2.68,1.64,0xffd1b2,0xffc25c,-72,25,-31],
    [0x060f30,0x182d70,0x755693,0x32446e,0x9fc2ff,0x809bda,0x7b77ac,1.14,1.2,0x536ba3,0xb5dbff,41,43,-68]
  ];
  let current=-1;
  return (camera,p,t,menu,mode=0)=>{
    const [top,mid,low,fog,key,hc,hg,ki,hi,clouds,halo,dx,dy,dz]=themes[mode];
    if(mode!==current){
      current=mode;
      const u=sky.material.uniforms;
      u.top.value.set(top);u.mid.value.set(mid);u.low.value.set(low);
      u.halo.value.set(halo);u.lightDir.value.set(dx,dy,dz).normalize();u.night.value=mode===2?1:0;
      scene.fog.color.set(fog);
      sun.color.set(key);sun.intensity=ki;hemi.color.set(hc);hemi.groundColor.set(hg);hemi.intensity=hi;
      rim.intensity=mode===2?.44:.44;fill.intensity=mode===2?.26:.34;
      sky.rotation.y=.1;
      scene.traverse(o=>{
        if(o.userData.water)o.material.uniforms.tint.value.set([0x29574c,0x5c5842,0x193241][mode]);
        if(o.material?.name==='district')o.material.emissive.set([0,0x311a06,0xffc07b][mode]);
        if(o.material?.name==='window'){
          o.material.emissive.set([0x030b10,0x281103,0xffac51][mode]);
          o.material.emissiveIntensity=mode===2?.85:.45;
        }
      });
    }
    scene.userData.updateSkyline?.(p,t,dx,dy,dz,mode,renderer.shadowMap.enabled);
    const altitude=Math.max(0,camera.position.y-22);
    scene.fog.density=(mode===0?.00344:.00545)*Math.max(.36,1-altitude*.0044);
    sky.position.copy(camera.position);sky.rotation.y=.00073*t;
    const x=Math.round(p.x*20)/20,z=Math.round(p.z*20)/20;
    sun.target.position.set(x,0,z);sun.position.set(x+dx,dy,z+dz);
    const edge=menu?24:39;
    if(sc.right!==edge){
      Object.assign(sc,{left:-edge,right:edge,bottom:-edge,top:edge});sc.updateProjectionMatrix();
    }
  };
}

function grain(seed,style){
  return canvasTexture(512,512,c=>{
    const random=rng(seed);
    c.fillStyle='#fff';c.fillRect(0,0,512,512);
    for(let i=0;i<19500;i++){
      c.fillStyle='rgba(33,16,22,'+(random()*.066)+')';
      c.fillRect(random()*512,random()*512,random()*3+.3,random()*2+.4);
    }
    if(style==='grass'||style==='asphalt'){
      for(let j=0;j<21500;j++){
        const u=random()*512,v=random()*512;
        c.fillStyle=style==='grass'?'rgba(0,67,15,.117)':'rgba(37,34,47,.091)';
        c.fillRect(u,v,1+random()*1.5,style==='grass'?1+random()*4:1);
      }
    }
    if(style==='brick'){
      for(let j=0;j<32;j++)for(let i=-1;i<12;i++){
        const x=(i+j%2*.5)*512/12,y=j*16;
        c.fillStyle='rgba(97,50,64,'+(random()*.12)+')';c.fillRect(x,y,42,15);
        c.strokeStyle='#5e373514';c.lineWidth=1.4;c.strokeRect(x,y,42.66,16);
      }
    }else if(style==='tile'){
      c.strokeStyle='#27374c33';c.lineWidth=1.5;
      for(let i=0;i<8;i++)for(let j=0;j<8;j++)c.strokeRect(i*64,j*64,64,64);
    }
  });
}
// Shared outdoor compressor grille, with an inset fan and a service panel.
function condenser(){
  return canvasTexture(384,192,c=>{
    c.fillStyle='#fffef8';c.fillRect(0,0,384,192);
    c.fillStyle='#aca89f';c.fillRect(233,2,3,188);
    c.fillStyle='#455258';c.fillRect(279,28,75,14);
    c.fillStyle='#db763f';c.fillRect(279,28,14,14);
    c.fillStyle='#abaeaa';
    for(let i=0;i<6;i++)c.fillRect(262,121+i*7,91,3);
    c.translate(116,96);c.fillStyle='#383d3a';
    c.beginPath();c.arc(0,0,82,0,Math.PI*2);c.fill();
    c.fillStyle='#707672';
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,41,19,38,.29,0,Math.PI*2);c.fill();
    }
    c.strokeStyle='#ccd0c8';c.lineWidth=3.3;
    for(let r=11;r<84;r+=8){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    }
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,82);c.stroke();
    }
  });
}
export class Art{
  constructor(scene,world){
    this.scene=scene;this.world=world;this.batches={};this.signs=new Map();
    this.geos={box:new T.BoxGeometry(),pole:new T.CylinderGeometry(1,1,1,8),
      leaf:new T.IcosahedronGeometry(1,1),dot:new T.IcosahedronGeometry(1,0),disc:new T.CircleGeometry(1,16),
      quad:new T.PlaneGeometry(),cone:new T.CylinderGeometry(.13,1,1,9)};
    this.geos.leaf.computeVertexNormals();
    this.mats={solid:new T.MeshLambertMaterial(),
      brick:new T.MeshLambertMaterial({map:surfaces.brick||grain(11,'brick')}),
      shadow:new T.MeshBasicMaterial({transparent:true,opacity:.15,color:0x4b3964,depthWrite:false}),
      shine:new T.MeshBasicMaterial({side:T.DoubleSide}),
      window:new T.MeshLambertMaterial()};
    if(surfaces.brickNew)buildingFinishes(this.mats,surfaces);
    else{
      for(const name of ['stone','render','roofing'])this.mats[name]=new T.MeshLambertMaterial();
    }
    this.mats.zinc=new T.MeshPhongMaterial({color:0xf5f5f5,specular:0x2a2a28,shininess:21});
    this.mats.bark=new T.MeshLambertMaterial({map:surfaces.bark||null,normalMap:surfaces.barkN||null});
    this.site=skyline(scene,world);
    glazing(this.mats.window,surfaces.sky,this.site);
    this.mats.vent=new T.MeshPhongMaterial({specular:0x424440,shininess:19,map:condenser()});
    this.mats.louvre=new T.MeshPhongMaterial({shininess:15,map:canvasTexture(96,384,c=>{
      c.fillStyle='#606060';c.fillRect(0,0,96,384);
      for(let y=0;y<384;y+=12){
        c.fillStyle='#bab9b8';c.fillRect(0,y+2,96,6);
        c.fillStyle='#eee';c.fillRect(0,y+7,96,3);
      }
    })});
    this.mats.solar=new T.MeshPhongMaterial({specular:0x62788d,shininess:39,map:canvasTexture(256,512,c=>{
      c.fillStyle='#a5afbc';c.fillRect(0,0,256,512);
      for(let y=0;y<12;y++)for(let x=0;x<6;x++){
        c.fillStyle=(x+y)%3?'#394f70':'#415878';
        c.fillRect(x*42.66+1,y*42.66+1,41,41);
      }
    })});
    this.offset=new T.Matrix4();this.groundTextures=new Map();
  }
  // Local frames allow the two gates and the flanking buildings to share one builder.
  frame(x=0,z=0,yaw=0,k=1){
    this.yaw=yaw;this.model=k;this.offset.makeRotationY(yaw).scale(new T.Vector3(k,k,k)).setPosition(x,0,z);
  }
  block(x,y,z,w,h,d,type,color,solid=true){
    const p=new T.Vector3(x,y,z).applyMatrix4(this.offset);
    const turned=Math.abs(Math.sin(this.yaw||0))>.5;
    const k=this.model||1;
    return this.world.add(p.x,p.y,p.z,(turned?d:w)*k,h*k,(turned?w:d)*k,type,color,solid);
  }
  put(owner,shape,mat,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const close=['blades','bush','sprig','flowers','trunk','crown'].includes(shape);
    const zone=close||owner&&shape!=='quad'&&shape!=='disc'?'|'+Math.floor((owner?.x??x)/52)+'/'+Math.floor((owner?.z??z)/52):'';
    const k=shape+'|'+mat+zone;
    const b=this.batches[k]??={shape,mat,entries:[]};
    const q=rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d)).premultiply(this.offset);
    b.entries.push({owner,matrix,c});
  }
  box(o,c,x,y,z,w,h,d,mat='solid',rx=0,ry=0,rz=0){
    if(mat==='solid'&&surfaces.plaster&&o&&
      (o.type==='pier'||o.type==='roof'||o.type==='slab'||o.type==='hedge'||o.type==='wall')&&Math.max(w,h,d)>1.55&&Math.min(w*h,w*d,h*d)>.09)mat='stone';
    this.put(o,'box',mat,c,x,y,z,w,h,d,rx,ry,rz);
  }
  leaf(o,c,x,y,z,w,h=w,d=w,rough=false){
    this.put(o,rough?'dot':'leaf','solid',c,x,y,z,w,h,d,0,(x+y+z)%5,0);
  }
  post(o,c,x,y,z,r,h){
    this.put(o,'pole','solid',c,x,y,z,r,h,r);
  }
  bar(o,c,a,b,r){
    const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
    u.lerp(v,.5);this.put(o,'pole','solid',c,u.x,u.y,u.z,r,d.length(),r,q);
  }
  shadow(o,x,z,w,d){
    this.put(o,'disc','shadow',0xffffff,x,.064,z,w,d,1,-PI/2);
  }
  banner(key,w,h,draw){
    this.mats[key]??=new T.MeshBasicMaterial({map:canvasTexture(w,h,draw),transparent:true,alphaTest:.18,depthWrite:false});
  }
  label(o,key,x,y,z,w,h,yaw=0){
    this.put(o,'quad',key,0xffffff,x,y,z,w,h,1,0,yaw);
  }
  floor(x,z,w,d,y,color,style){
    const mat=new T.MeshLambertMaterial({color});
    // All pavement types share the same neighborhood occlusion field.
    if(surfaces[style]){
      mat.map=surfaces[style].clone();
      const density=style==='tile'?3.96:style==='asphalt'?4.65:4.1;
      mat.map.repeat.set(w/density,d/density);
      mat.normalMap=surfaces[style+'N'].clone();mat.normalMap.repeat.copy(mat.map.repeat);
      // Project adjoining tiles in the same space, including the overlap of
      // two wings' ground aprons. No second tile pattern under an interior join.
      if(style==='tile'){
        mat.map.offset.set((x-w*.5)/density,(-z-d*.5)/density);
        mat.normalMap.offset.copy(mat.map.offset);
      }
      mat.normalScale=new T.Vector2(.96,.96);
      if(style==='grass'||style==='asphalt'){
        mat.onBeforeCompile=shader=>{
          shader.uniforms.grimeMap={value:surfaces.plaster};
          shader.fragmentShader='uniform sampler2D grimeMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
             #include <map_fragment>
             vec3 layer=texture2D(map,vMapUv.yx*.165+vec2(.31,.22)).rgb;
             float dirt=texture2D(grimeMap,vMapUv*.25).r;
             float macro=dot(vec3(.19,.72,.09),layer);
             diffuseColor.rgb*=clamp(.76+macro*1.8+dirt*.57,.77,1.34);
          `);
        };
      }
      const val=style==='asphalt'?1.44:style==='grass'?1.25:1.1;
      mat.color.set(style==='asphalt'?0xdddfe9:style==='tile'?0xf0f4fb:0xdfffbe).multiplyScalar(val);
    }else if(style){
      if(!this.groundTextures.has(style))this.groundTextures.set(style,grain(25,style));
      const tex=this.groundTextures.get(style).clone();tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(w/9,d/9);mat.map=tex;
    }
    if(style&&surfaces[style])groundShade(mat,this.site);
    const g=new T.Mesh(new T.PlaneGeometry(w,d),mat);
    g.rotation.x=-PI/2;g.position.set(x,y,z);g.receiveShadow=true;this.scene.add(g);return g;
  }
  finish(){
    this.site.collect();
    const skin=this.world.skin=new CutSkin(this.scene);
    const zero=new T.Matrix4().makeScale(0,0,0),moving=new T.Matrix4();
    for(const b of Object.values(this.batches)){
      const {shape,mat,entries}=b;
      let geo=this.geos[shape];
      if(mat==='brick'||mat==='roofing'){
        geo=geo.clone();
        const rest=new Float32Array(entries.length*16);
        entries.forEach((e,i)=>e.matrix.toArray(rest,i*16));
        geo.setAttribute('restPose',new T.InstancedBufferAttribute(rest,16));
      }
      const useMask=entries.some(e=>e.owner&&(e.owner.facade||sheet(e.owner)));
      let slots,depths;
      if(useMask){
        if(geo===this.geos[shape])geo=geo.clone();
        slots=new T.InstancedBufferAttribute(new Float32Array(entries.length*4),4);
        slots.setUsage(T.DynamicDrawUsage);
        geo.setAttribute('cutSlot',slots);
        depths=new T.InstancedBufferAttribute(new Float32Array(entries.length),1);
        depths.setUsage(T.DynamicDrawUsage);geo.setAttribute('cutDepth',depths);
      }
      const mesh=new T.InstancedMesh(geo,useMask?skin.material(this.mats[mat]):this.mats[mat],entries.length);
      if(useMask)mesh.customDepthMaterial=skin.depth;
      const mutable=entries.some(e=>e.owner);
      mesh.castShadow=shape!=='blades'&&mat!=='shadow'&&mat!=='shine'&&shape!=='dot'&&(shape!=='quad'||mat==='leaves'||mat==='blossoms');
      mesh.receiveShadow=mat!=='shadow'&&(shape!=='quad'||mat==='leaves'||mat==='blossoms');mesh.frustumCulled=true;
      if(mutable)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      entries.forEach(({owner,matrix,c},i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c));
        if(owner)owner.visuals.push((on,delta)=>{
          if(owner.facade||sheet(owner)){
            const cut=owner.cut;
            if(cut?.mesh)cut.mesh.visible=on;
            if(cut&&!owner.gate&&!cut.deck&&shape==='box'&&matrix.elements[0]**2+matrix.elements[2]**2>28)on=false;
            if(slots){
              const id=cut?.slot||0;
              if(slots.getZ(i)!==id){
                slots.setXYZW(i,cut?owner[cut.axis]:0,cut?.deck?owner.z:owner.y,id,cut?(cut.axis==='x'?owner.w:owner.d):0);
                depths.setX(i,cut?.deck?owner.d:owner.h);depths.needsUpdate=slots.needsUpdate=true;
              }
            }else if(cut)on=false;
          }
          mesh.setMatrixAt(i,!on?zero:delta?moving.multiplyMatrices(delta,matrix):matrix);
          mesh.instanceMatrix.needsUpdate=true;
        });
      });
      mesh.computeBoundingSphere();this.scene.add(mesh);
      if((mutable||shape==='blades'||shape==='flowers'||shape==='sprig')&&shape!=='disc'){ 
        const ctr=mesh.boundingSphere.center;
        mesh.userData.range={x:ctr.x,z:ctr.z,reach:Math.min(75,mesh.boundingSphere.radius),far:({bud:41,blades:26,flowers:34,sprig:43,bush:71})[shape]||Infinity};
      }
    }
    this.batches={};
  }
}
