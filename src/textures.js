// Offline materials for the public build. All textures are made in memory.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasTexture,surfaces} from './art.js';
import {rng} from './world.js';

const byte=x=>Math.max(0,Math.min(255,x));
const smooth=x=>x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;
function noise(random,n,m=n){
  const grid=Float32Array.from({length:n*m},()=>random()-.5);
  return (x,y)=>{
    const i=Math.floor(x*=n),j=Math.floor(y*=m),k=(i+1)%n,v=((j+1)%m)*n;
    const u=j*n,a=smooth(x-i),b=smooth(y-j);
    return mix(mix(grid[u+i],grid[u+k],a),mix(grid[v+i],grid[v+k],a),b);
  };
}
function texture(data,w,h,srgb=false){
  const t=new T.DataTexture(data,w,h);
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}
function sky(){
  const w=1024,h=512,data=new Uint8Array(w*h*4),random=rng(713);
  const fields=[9,18,36,72,144,288].map(n=>noise(random,n,n));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,k=Math.max(0,Math.sin((v-.5)*Math.PI));
    let f=0;
    for(let j=0;j<fields.length;j++)f+=fields[j](u,v)*(.55**j);
    const cloud=smooth(Math.min(1,Math.max(0,(f-.02)*2.7)))*(1-k**3)*.84;
    const i=4*(y*w+x),t=k**.61;
    data[i]=mix(156-135*t,225,cloud);data[i+1]=mix(188-128*t,234,cloud);
    data[i+2]=mix(222-106*t,242,cloud);data[i+3]=255;
  }
  surfaces.sky=texture(data,w,h);
  surfaces.sky.wrapT=T.ClampToEdgeWrapping;
}

// Use one continuous height field for both the colour and the relief. Wrap
// the differences across the edges so the normals tile without a border.
function material(name,rgb,random){
  const n=512,pixels=new Uint8Array(4*n*n),h=new Float32Array(n*n);
  const rough=noise(random,72),fine=noise(random,196),stain=noise(random,8);
  const bark=name==='bark',grass=name==='grass',tile=name==='tile';
  const masonry=tile||name.startsWith('brick');
  const lines=noise(random,96,7),warp=noise(random,9,8);
  const cols=tile?8:6,rows=16;
  const shades=Float32Array.from({length:cols*rows},()=>random()-.5);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=x+n*y;
    const grain=random()-.5,wear=rough(u,v)+.62*fine(u,v),cloud=stain(u,v);
    let delta=13*cloud+14*wear+25*grain,depth=grain*.13+wear*.21;
    let seam=0,tone=0;
    if(masonry){
      const row=Math.floor(v*rows),a=u*cols+.5*(row%2),b=v*rows;
      const dx=(.5-Math.abs(a%1-.5))*n/cols,dy=(.5-Math.abs(b%1-.5))*n/rows;
      const edge=Math.min(dx,dy)+wear*.94;
      seam=1-smooth(Math.min(1,Math.max(0,(edge-.46)/1.44)));
      tone=shades[row*cols+Math.floor(a)%cols];
      delta+=tone*(tile?60:32)-Math.max(0,3-edge)*5;
      depth+=tone*.19-seam*.7;
    }else if(bark){
      const ridge=lines((u+warp(u,v)*.044+1)%1,v);
      delta+=ridge*69;depth+=ridge*.77;
    }else if(grass){
      delta+=wear*39+grain*35+cloud*15;depth+=wear*.45+grain*.66;
    }else if(name==='asphalt'){
      delta+=grain*24;depth+=grain*.27;
    }
    const joint=(tile?85:151)+delta*.57;
    pixels[i*4]=byte(mix(rgb[0]+delta+tone*16,joint,seam));
    pixels[i*4+1]=byte(mix(rgb[1]+delta,joint-5,seam));
    pixels[i*4+2]=byte(mix(rgb[2]+delta-tone*24,joint-12,seam));
    pixels[i*4+3]=255;h[i]=depth;
  }
  const normal=new Uint8Array(pixels.length);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n;
    const a=h[(x+n-1)%n+y*n]-h[(x+1)%n+y*n];
    const b=h[x+(y+n-1)%n*n]-h[x+(y+1)%n*n];
    const inv=127/Math.sqrt(1+a*a+b*b);
    normal[4*i]=128+inv*a;normal[4*i+1]=128+inv*b;
    normal[4*i+2]=128+inv;normal[4*i+3]=255;
  }
  surfaces[name]=texture(pixels,n,n,true);
  surfaces[name+'N']=texture(normal,n,n);
}

function trunk(random){
  const pieces=[],up=new T.Vector3(0,1,0);
  function limb(from,to,r1,r2){
    const dir=to.clone().sub(from);
    const g=new T.CylinderGeometry(r2,r1,dir.length(),7,1,true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
    g.translate(...from.clone().lerp(to,.5).toArray());
    pieces.push(g);
  }
  const fork=new T.Vector3(.035,1.5,.03);
  limb(new T.Vector3(0,-.02,0),fork,.143,.1);
  limb(fork,new T.Vector3(.12,3.72,.32),.103,.029);
  for(let i=0;i<10;i++){
    const a=i*2.4,base=fork.clone().add(new T.Vector3(0,i*.112,0));
    const tip=new T.Vector3(Math.cos(a)*.84,2.48+i*.124,Math.sin(a)*1.09+.38);
    const mid=base.clone().lerp(tip,.5);mid.y-=random()*.22;
    limb(base,mid,.054,.035);limb(mid,tip,.036,.012);
  }
  return mergeGeometries(pieces);
}
function foliage(random){
  surfaces.trunkGeometry=trunk(random);
  function leaf(c,x,y,r,angle,level){
    const t=level+random()*39;
    c.fillStyle='rgb('+Math.round(43+t*.83)+','+Math.round(72+t)+','+Math.round(29+t*.43)+')';
    c.beginPath();c.ellipse(x,y,r,r*(.29+random()*.3),angle,0,Math.PI*2);c.fill();
  }
  // Three different depth slices for each of three viewing axes.
  const size=384;
  surfaces.crown=canvasTexture(size*3,size*3,c=>{
    for(let row=0;row<3;row++)for(let slice=0;slice<3;slice++){
      c.save();c.translate(size*(slice+.5),size*(row+.5));
      const scale=slice===1?1:.82;
      for(let j=0;j<88;j++){
        const a=j*2.4,r=Math.sqrt(random())*143*scale;
        const cx=Math.cos(a)*r,cy=Math.sin(a)*r,shade=23+random()*36-.18*cy;
        for(let l=0;l<86;l++){
          const phi=random()*6.283,d=random()**.64*36;
          leaf(c,cx+Math.sin(phi)*d,cy+Math.cos(phi)*d,2+random()*5,phi,shade);
        }
      }
      c.restore();
    }
  });
  for(const [key,w,h] of [['bush',1.25,1.5],['sprig',.19,.35],['blades',.054,.08],['flowers',.17,.12]]){
    surfaces[key+'Geometry']=mergeGeometries([0,1,2].map(i=>
      new T.PlaneGeometry(w,h).translate(0,h*.5,0).rotateY(Math.PI*i/3)));
    surfaces[key]=canvasTexture(256,256,c=>{
      const shrub=key==='bush',flower=key==='flowers';
      for(let i=0;i<(shrub?72:13);i++){
        const x=24+random()*208,y=14+random()*70+Math.abs(x-128)*.65;
        c.strokeStyle=shrub?'#534935':'#75843a';c.lineWidth=shrub?2:4;
        c.beginPath();c.moveTo(128+random()*40-20,256);c.quadraticCurveTo(x,149,x,y);c.stroke();
        if(key!=='blades')for(let j=0;j<(shrub?38:9);j++){
          const d=random(),side=j%2?1:-1;
          leaf(c,mix(x,128,d*d)+side*random()*18,mix(y,252,d),shrub?7:17,side*2.4,64-52*d);
        }
        if(flower && i%3===0){
          c.fillStyle='#f5cd4d';c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fill();
        }
      }
    });
  }
}
export async function loadAssets(){
  const random=rng(8261);
  const palette={grass:[147,134,94],asphalt:[72,74,76],tile:[157,139,121],
    brick:[161,138,116],brickNew:[113,74,62],plaster:[78,78,80],bark:[70,56,41]};
  for(const [key,rgb] of Object.entries(palette))material(key,rgb,random);
  sky();
  foliage(random);
}
